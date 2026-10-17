async function verificarSessao(): Promise<void> {
    const paginaProtegida = document.querySelector(
        "[data-diagnostic], [data-result-page]"
    );

    if (!paginaProtegida) return;

    try {
        const response = await fetch("/api/auth/me", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Não foi possível verificar a sessão.");
        }
    } catch {
        paginaProtegida.textContent =
            "Não foi possível verificar sua sessão. Atualize a página para tentar novamente.";
    }
}

void verificarSessao();

async function atualizarHome(): Promise<void> {
    const guestActions = document.querySelectorAll<HTMLElement>("[data-guest-action]");
    if (guestActions.length === 0) return;

    try {
        const response = await fetch("/api/auth/me", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) return;

        guestActions.forEach(element => { element.hidden = true; });
        document.querySelectorAll<HTMLElement>("[data-member-action]")
            .forEach(element => { element.hidden = false; });

        document.querySelectorAll<HTMLAnchorElement>('a[href="./registro.html"]')
            .forEach(link => { link.href = "./diagnostico.html"; });

        const diagnosticStart = document.querySelector<HTMLAnchorElement>("[data-diagnostic-start]");
        if (diagnosticStart) {
            diagnosticStart.textContent = "Realizar diagnóstico";
        }
    } catch {
        // Keep the public navigation available if the API cannot be reached.
    }
}

void atualizarHome();


interface DiagnosticQuestion {
    id: number;
    tema: string;
    enunciado: string;
    alternativas: Array<{
        id: number;
        texto: string;
    }>;
}

interface DiagnosticResult {
    score: number;
    total: number;
    percentage: number;
    level: string;
    blocos?: Array<{
        nome: string;
        acertos: number;
        total: number;
    }>;
    motivoRecomendacao?: string;
    topics: Array<{
        name: string;
        correct: boolean;
    }>;
}

/*
 * DADOS PROVISÓRIOS DO FRONTEND
 * Estas questões existem somente para demonstrar o fluxo enquanto a API não está pronta.
 * Futuramente, o array será substituído por uma requisição à API ASP.NET Core, que buscará
 * as questões no SQL Server. O gabarito também deverá permanecer apenas no backend.
 */

const diagnostic =
    document.querySelector<HTMLElement>("[data-diagnostic]");

async function iniciarDiagnostico(): Promise<void> {
    if (!diagnostic) return;

    const questionForm =
        diagnostic.querySelector<HTMLFormElement>("[data-question-form]");
    const questionText =
        diagnostic.querySelector<HTMLElement>("[data-question-text]");
    const answerList =
        diagnostic.querySelector<HTMLElement>("[data-answer-list]");
    const counter =
        diagnostic.querySelector<HTMLElement>("[data-question-counter]");
    const progress =
        diagnostic.querySelector<HTMLElement>("[data-diagnostic-progress]");
    const previousButton =
        diagnostic.querySelector<HTMLButtonElement>("[data-previous-question]");
    const nextButton =
        diagnostic.querySelector<HTMLButtonElement>("[data-next-question]");
    const message =
        diagnostic.querySelector<HTMLElement>("[data-question-message]");

    if (!questionForm || !questionText || !answerList || !counter ||
        !progress || !previousButton || !nextButton || !message) {
        return;
    }

    previousButton.disabled = true;
    nextButton.disabled = true;
    message.textContent = "Carregando perguntas...";

    try {
        const response = await fetch("/api/diagnostico/perguntas", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Não foi possível carregar as perguntas.");
        }

        const questions: DiagnosticQuestion[] = await response.json();

        if (questions.length === 0) {
            throw new Error("Ainda não há perguntas disponíveis.");
        }

        const answers: Array<number | undefined> =
            new Array(questions.length);

        let currentQuestion = 0;
        let submitting = false;

        const renderQuestion = (): void => {
            const question = questions[currentQuestion];

            questionText.textContent = question.enunciado;
            counter.textContent =
                `Pergunta ${currentQuestion + 1} de ${questions.length}`;

            progress.style.width =
                `${((currentQuestion + 1) / questions.length) * 100}%`;

            previousButton.disabled = currentQuestion === 0;
            nextButton.disabled = false;
            nextButton.textContent =
                currentQuestion === questions.length - 1
                    ? "Ver resultado"
                    : "Próxima pergunta";

            message.textContent = "";
            answerList.replaceChildren();

            for (const alternative of question.alternativas) {
                const label = document.createElement("label");
                label.className = "answer-option";

                const input = document.createElement("input");
                input.type = "radio";
                input.name = "answer";
                input.value = String(alternative.id);
                input.checked =
                    answers[currentQuestion] === alternative.id;

                const text = document.createElement("span");
                text.textContent = alternative.texto;

                label.append(input, text);
                answerList.append(label);
            }
        };

        questionForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (submitting) return;

            const selected =
                questionForm.querySelector<HTMLInputElement>(
                    "input[name='answer']:checked"
                );

            if (!selected) {
                message.textContent =
                    "Selecione uma alternativa para continuar.";
                return;
            }

            answers[currentQuestion] = Number(selected.value);

            if (currentQuestion < questions.length - 1) {
                currentQuestion++;
                renderQuestion();
                return;
            }

            submitting = true;
            previousButton.disabled = true;
            nextButton.disabled = true;
            message.textContent = "Calculando resultado...";

            try {
                const tokenResponse = await fetch("/api/auth/csrf", {
                    credentials: "same-origin",
                    cache: "no-store"
                });

                if (tokenResponse.status === 401) {
                    window.location.replace("./login.html");
                    return;
                }

                if (!tokenResponse.ok) {
                    throw new Error("Não foi possível preparar o envio.");
                }

                const { token } = await tokenResponse.json();

                const resultResponse = await fetch(
                    "/api/diagnostico/corrigir",
                    {
                        method: "POST",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRF-TOKEN": token
                        },
                        body: JSON.stringify({
                            respostas: questions.map((question, index) => ({
                                perguntaId: question.id,
                                alternativaId: answers[index]
                            }))
                        })
                    }
                );

                if (resultResponse.status === 401) {
                    window.location.replace("./login.html");
                    return;
                }

                const data = await resultResponse.json().catch(() => null);

                if (!resultResponse.ok) {
                    throw new Error(
                        data?.mensagem ||
                        data?.title ||
                        "Não foi possível calcular o resultado."
                    );
                }

                const result: DiagnosticResult = data;

                sessionStorage.setItem(
                    "finpathDiagnosticResult",
                    JSON.stringify(result)
                );

                window.location.href = "./resultado.html";
            } catch (error) {
                message.textContent = error instanceof Error
                    ? error.message
                    : "Não foi possível enviar as respostas.";
            } finally {
                submitting = false;
                previousButton.disabled = currentQuestion === 0;
                nextButton.disabled = false;
            }
        });

        previousButton.addEventListener("click", () => {
            if (submitting || currentQuestion === 0) return;

            currentQuestion--;
            renderQuestion();
        });

        renderQuestion();
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível carregar o diagnóstico.";
    }
}

void iniciarDiagnostico();

const resultPage = document.querySelector<HTMLElement>("[data-result-page]");

if (resultPage) {
    const storedResult = sessionStorage.getItem("finpathDiagnosticResult");

    if (!storedResult) {
        window.location.href = "./diagnostico.html";
    } else {
        const diagnosticResult = JSON.parse(storedResult) as DiagnosticResult;
        const level = resultPage.querySelector<HTMLElement>("[data-result-level]");
        const description = resultPage.querySelector<HTMLElement>("[data-result-description]");
        const percentage = resultPage.querySelector<HTMLElement>("[data-result-percentage]");
        const score = resultPage.querySelector<HTMLElement>("[data-result-score]");
        const topicResults = resultPage.querySelector<HTMLElement>("[data-topic-results]");

        const descriptions: Record<string, string> = {
            "Iniciante": "Você está construindo sua base financeira. Começar pelos conceitos fundamentais ajudará na sua evolução.",
            "Intermediário": "Você já domina parte dos fundamentos e pode aprofundar os assuntos que ainda precisam de atenção.",
            "Avançado": "Você demonstrou uma base sólida e está preparado para conteúdos financeiros mais aprofundados."
        };

        if (level) level.textContent = diagnosticResult.level;
        if (description) {
            description.textContent = diagnosticResult.motivoRecomendacao
                ?? descriptions[diagnosticResult.level];
        }
        if (percentage) percentage.textContent = `${diagnosticResult.percentage}%`;
        if (score) score.textContent = `${diagnosticResult.score} de ${diagnosticResult.total} respostas corretas`;

        const blocks = resultPage.querySelector<HTMLElement>("[data-result-blocks]");
        if (blocks) {
            blocks.replaceChildren();

            if (diagnosticResult.blocos?.length) {
                for (const bloco of diagnosticResult.blocos) {
                    const item = document.createElement("div");
                    item.className = "topic-result";

                    const name = document.createElement("span");
                    name.textContent = bloco.nome;

                    const points = document.createElement("strong");
                    points.textContent = `${bloco.acertos} de ${bloco.total} acertos`;

                    item.append(name, points);
                    blocks.append(item);
                }
            } else {
                blocks.textContent = "Realize um novo diagnóstico para ver os acertos por bloco.";
            }
        }

        if (topicResults) {
            topicResults.innerHTML = diagnosticResult.topics.map((topic) => `
                <div class="topic-result ${topic.correct ? "correct" : "review"}">
                    <span>${topic.name}</span>
                    <strong>${topic.correct ? "Acertou" : "Revisar"}</strong>
                </div>
            `).join("");
        }
    }
}

const logoutButton =
    document.querySelector<HTMLButtonElement>("[data-logout]");

logoutButton?.addEventListener("click", async () => {
    logoutButton.disabled = true;

    try {
        const tokenResponse = await fetch("/api/auth/csrf", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (tokenResponse.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        if (!tokenResponse.ok) {
            throw new Error("Não foi possível preparar a saída.");
        }

        const { token } = await tokenResponse.json();

        const response = await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "X-CSRF-TOKEN": token
            }
        });

        if (!response.ok && response.status !== 401) {
            throw new Error("Não foi possível encerrar a sessão.");
        }

        sessionStorage.removeItem("finpathDiagnosticResult");
        window.location.replace("./login.html");
    } catch {
        alert("Não foi possível sair. Tente novamente.");
    } finally {
        logoutButton.disabled = false;
    }
});

interface HistoricoDiagnostico {
    id: number;
    acertos: number;
    totalPerguntas: number;
    percentual: number;
    nivel: string;
    criadoEm: string;
}

async function carregarHistorico(): Promise<void> {
    const page =
        document.querySelector<HTMLElement>("[data-history-page]");

    if (!page) return;

    const message =
        page.querySelector<HTMLElement>("[data-history-message]");
    const list =
        page.querySelector<HTMLElement>("[data-history-list]");

    if (!message || !list) return;

    try {
        const response = await fetch("/api/diagnostico/historico", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Não foi possível carregar o histórico.");
        }

        const historico: HistoricoDiagnostico[] = await response.json();

        list.replaceChildren();

        if (historico.length === 0) {
            message.textContent =
                "Você ainda não realizou nenhum diagnóstico.";
            return;
        }

        const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short",
            timeStyle: "short"
        });

        for (const diagnostico of historico) {
            const item = document.createElement("div");
            item.className = "topic-result";

            const details = document.createElement("span");
            const date = dateFormatter.format(
                new Date(diagnostico.criadoEm)
            );

            details.textContent =
                `${date} — ${diagnostico.acertos} de ` +
                `${diagnostico.totalPerguntas} respostas corretas`;

            const result = document.createElement("strong");
            result.textContent =
                `${diagnostico.percentual}% · ${diagnostico.nivel}`;

            item.append(details, result);
            list.append(item);
        }

        message.textContent = "";
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível carregar o histórico.";
    }
}

void carregarHistorico();

interface TrilhaRecomendada {
    id: number;
    nivel: string;
    titulo: string;
    descricao: string;
    modulos: Array<{
        id: number;
        titulo: string;
        descricao: string;
        ordem: number;
    }>;
}

async function carregarTrilha(): Promise<void> {
    const page =
        document.querySelector<HTMLElement>("[data-track-page]");

    if (!page) return;

    const title =
        page.querySelector<HTMLElement>("[data-track-title]");
    const level =
        page.querySelector<HTMLElement>("[data-track-level]");
    const description =
        page.querySelector<HTMLElement>("[data-track-description]");
    const message =
        page.querySelector<HTMLElement>("[data-track-message]");
    const modules =
        page.querySelector<HTMLElement>("[data-track-modules]");

    if (!title || !level || !description || !message || !modules) {
        return;
    }

    try {
        const response = await fetch("/api/trilhas/recomendada", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(
                data?.mensagem ||
                "Não foi possível carregar sua trilha."
            );
        }

        const trilha: TrilhaRecomendada = data;

        title.textContent = trilha.titulo;
        level.textContent = `Nível ${trilha.nivel}`;
        description.textContent = trilha.descricao;

        modules.replaceChildren();

        for (const modulo of trilha.modulos) {
            const item = document.createElement("article");
            item.className = "topic-result";

            const content = document.createElement("div");

            const moduleTitle = document.createElement("h2");
            moduleTitle.textContent =
                `${modulo.ordem}. ${modulo.titulo}`;

            const moduleDescription = document.createElement("p");
            moduleDescription.textContent = modulo.descricao;

            const link = document.createElement("a");
            link.className = "login-link";
            link.href = `./aulas.html?moduloId=${modulo.id}`;
            link.textContent = "Ver aulas";

            content.append(moduleTitle, moduleDescription);
            item.append(content, link);
            modules.append(item);
        }

        message.textContent = trilha.modulos.length === 0
            ? "Esta trilha ainda não possui módulos."
            : "";
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível carregar sua trilha.";
    }
}

void carregarTrilha();

async function carregarRecomendacaoResultado(): Promise<void> {
    if (!resultPage || !sessionStorage.getItem("finpathDiagnosticResult")) return;

    const title = resultPage.querySelector<HTMLElement>("[data-recommended-path]");
    const description = resultPage.querySelector<HTMLElement>("[data-path-description]");
    if (!title || !description) return;

    try {
        const response = await fetch("/api/trilhas/recomendada", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        const data = await response.json().catch(() => null);
        if (!response.ok) {
            throw new Error(data?.mensagem || "Não foi possível carregar a recomendação. Atualize a página para tentar novamente.");
        }

        const trilha: TrilhaRecomendada = data;
        title.textContent = trilha.titulo;
        description.textContent = trilha.descricao;
    } catch (error) {
        title.textContent = "Recomendação indisponível";
        description.textContent = error instanceof Error
            ? error.message
            : "Não foi possível carregar a recomendação. Atualize a página para tentar novamente.";
    }
}

void carregarRecomendacaoResultado();


interface AulaResumo {
    id: number;
    moduloId: number;
    titulo: string;
    ordem: number;
}

interface AulaDetalhe extends AulaResumo {
    moduloTitulo: string;
    conteudo: string;
}

function obterIdParametro(nome: string): number | null {
    const valor = new URLSearchParams(window.location.search).get(nome);

    if (!valor || !/^[1-9]\d*$/.test(valor)) return null;

    const id = Number(valor);

    return Number.isSafeInteger(id) && id <= 2147483647
        ? id
        : null;
}

async function carregarListaAulas(): Promise<void> {
    const page =
        document.querySelector<HTMLElement>("[data-lessons-page]");

    if (!page) return;

    const message =
        page.querySelector<HTMLElement>("[data-lessons-message]");
    const list =
        page.querySelector<HTMLElement>("[data-lessons-list]");

    if (!message || !list) return;

    const moduloId = obterIdParametro("moduloId");

    if (moduloId === null) {
        message.textContent =
            "Módulo inválido. Volte à sua trilha e escolha um módulo.";
        return;
    }

    try {
        const response = await fetch(
            `/api/modulos/${moduloId}/aulas`,
            {
                credentials: "same-origin",
                cache: "no-store"
            }
        );

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Não foi possível carregar as aulas.");
        }

        const aulas: AulaResumo[] = await response.json();

        list.replaceChildren();

        for (const aula of aulas) {
            const item = document.createElement("div");
            item.className = "topic-result";

            const title = document.createElement("span");
            title.textContent = `${aula.ordem}. ${aula.titulo}`;

            const link = document.createElement("a");
            link.className = "login-link";
            link.href = `./aula.html?id=${aula.id}`;
            link.textContent = "Abrir aula";

            item.append(title, link);
            list.append(item);
        }

        message.textContent = aulas.length === 0
            ? "Este módulo ainda não possui aulas cadastradas."
            : "";
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível carregar as aulas.";
    }
}

interface ProgressoAula {
    aulaId: number;
    concluida: boolean;
    concluidoEm: string | null;
}

async function configurarProgressoAula(
    page: HTMLElement,
    aulaId: number
): Promise<void> {
    const button =
        page.querySelector<HTMLButtonElement>("[data-complete-lesson]");
    const message =
        page.querySelector<HTMLElement>("[data-lesson-progress]");

    if (!button || !message) return;

    const mostrarProgresso = (progresso: ProgressoAula): void => {
        button.disabled = progresso.concluida;
        button.textContent = progresso.concluida
            ? "Aula concluída"
            : "Concluir aula";

        message.textContent = progresso.concluida
            ? "Sua conclusão foi salva."
            : "";
    };

    try {
        const response = await fetch(
            `/api/aulas/${aulaId}/progresso`,
            {
                credentials: "same-origin",
                cache: "no-store"
            }
        );

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        if (!response.ok) {
            throw new Error("Não foi possível consultar seu progresso.");
        }

        const progresso: ProgressoAula = await response.json();
        mostrarProgresso(progresso);
    } catch (error) {
        button.disabled = true;
        button.textContent = "Progresso indisponível";
        message.textContent = error instanceof Error
            ? `${error.message} Atualize a página para tentar novamente.`
            : "Atualize a página para consultar seu progresso.";
        return;
    }

    button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "Salvando...";
        message.textContent = "";

        try {
            const tokenResponse = await fetch("/api/auth/csrf", {
                credentials: "same-origin",
                cache: "no-store"
            });

            if (tokenResponse.status === 401) {
                window.location.replace("./login.html");
                return;
            }

            if (!tokenResponse.ok) {
                throw new Error("Não foi possível preparar a conclusão.");
            }

            const { token } = await tokenResponse.json();

            const response = await fetch(
                `/api/aulas/${aulaId}/concluir`,
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "X-CSRF-TOKEN": token
                    }
                }
            );

            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    data?.mensagem ||
                    "Não foi possível salvar a conclusão."
                );
            }

            const progresso: ProgressoAula = data;
            mostrarProgresso(progresso);
        } catch (error) {
            button.disabled = false;
            button.textContent = "Concluir aula";
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível salvar. Tente novamente.";
        }
    });
}

async function carregarAula(): Promise<void> {
    const page =
        document.querySelector<HTMLElement>("[data-lesson-page]");

    if (!page) return;

    const title =
        page.querySelector<HTMLElement>("[data-lesson-title]");
    const moduleTitle =
        page.querySelector<HTMLElement>("[data-lesson-module]");
    const content =
        page.querySelector<HTMLElement>("[data-lesson-content]");
    const message =
        page.querySelector<HTMLElement>("[data-lesson-message]");
    const back =
        page.querySelector<HTMLAnchorElement>("[data-lesson-back]");

    if (!title || !moduleTitle || !content || !message || !back) {
        return;
    }

    const aulaId = obterIdParametro("id");

    if (aulaId === null) {
        message.textContent =
            "Aula inválida. Escolha uma aula pela página do módulo.";
        return;
    }

    try {
        const response = await fetch(`/api/aulas/${aulaId}`, {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.replace("./login.html");
            return;
        }

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(
                data?.mensagem || "Não foi possível carregar a aula."
            );
        }

        const aula: AulaDetalhe = data;

        title.textContent = aula.titulo;
        moduleTitle.textContent = aula.moduloTitulo;
        content.textContent = aula.conteudo;
        back.href = `./aulas.html?moduloId=${aula.moduloId}`;
        back.textContent = "Voltar às aulas do módulo";

        document.title = `${aula.titulo} | FINPATH`;
        message.textContent = "";
        await configurarProgressoAula(page, aula.id);
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível carregar a aula.";
    }
}

void carregarListaAulas();
void carregarAula();
