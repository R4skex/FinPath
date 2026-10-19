"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var _a;
var _b;
function verificarSessao() {
    return __awaiter(this, void 0, void 0, function* () {
        const paginaProtegida = document.querySelector("[data-diagnostic], [data-result-page]");
        if (!paginaProtegida)
            return;
        try {
            const response = yield fetch("/api/auth/me", {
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
        }
        catch (_a) {
            paginaProtegida.textContent =
                "Não foi possível verificar sua sessão. Atualize a página para tentar novamente.";
        }
    });
}
void verificarSessao();
function atualizarHome() {
    return __awaiter(this, void 0, void 0, function* () {
        const guestActions = document.querySelectorAll("[data-guest-action]");
        if (guestActions.length === 0)
            return;
        try {
            const response = yield fetch("/api/auth/me", {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (!response.ok)
                return;
            guestActions.forEach(element => { element.hidden = true; });
            document.querySelectorAll("[data-member-action]")
                .forEach(element => { element.hidden = false; });
            document.querySelectorAll('a[href="./registro.html"]')
                .forEach(link => { link.href = "./diagnostico.html"; });
            const diagnosticStart = document.querySelector("[data-diagnostic-start]");
            if (diagnosticStart) {
                diagnosticStart.textContent = "Realizar diagnóstico";
            }
        }
        catch (_a) {
            // Keep the public navigation available if the API cannot be reached.
        }
    });
}
void atualizarHome();
/*
 * DADOS PROVISÓRIOS DO FRONTEND
 * Estas questões existem somente para demonstrar o fluxo enquanto a API não está pronta.
 * Futuramente, o array será substituído por uma requisição à API ASP.NET Core, que buscará
 * as questões no SQL Server. O gabarito também deverá permanecer apenas no backend.
 */
const diagnostic = document.querySelector("[data-diagnostic]");
function iniciarDiagnostico() {
    return __awaiter(this, void 0, void 0, function* () {
        if (!diagnostic)
            return;
        const questionForm = diagnostic.querySelector("[data-question-form]");
        const questionText = diagnostic.querySelector("[data-question-text]");
        const answerList = diagnostic.querySelector("[data-answer-list]");
        const counter = diagnostic.querySelector("[data-question-counter]");
        const progress = diagnostic.querySelector("[data-diagnostic-progress]");
        const previousButton = diagnostic.querySelector("[data-previous-question]");
        const nextButton = diagnostic.querySelector("[data-next-question]");
        const message = diagnostic.querySelector("[data-question-message]");
        if (!questionForm || !questionText || !answerList || !counter ||
            !progress || !previousButton || !nextButton || !message) {
            return;
        }
        previousButton.disabled = true;
        nextButton.disabled = true;
        message.textContent = "Carregando perguntas...";
        try {
            const response = yield fetch("/api/diagnostico/perguntas", {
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
            const questions = yield response.json();
            if (questions.length === 0) {
                throw new Error("Ainda não há perguntas disponíveis.");
            }
            const answers = new Array(questions.length);
            let currentQuestion = 0;
            let submitting = false;
            const renderQuestion = () => {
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
            questionForm.addEventListener("submit", (event) => __awaiter(this, void 0, void 0, function* () {
                event.preventDefault();
                if (submitting)
                    return;
                const selected = questionForm.querySelector("input[name='answer']:checked");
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
                    const tokenResponse = yield fetch("/api/auth/csrf", {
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
                    const { token } = yield tokenResponse.json();
                    const resultResponse = yield fetch("/api/diagnostico/corrigir", {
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
                    });
                    if (resultResponse.status === 401) {
                        window.location.replace("./login.html");
                        return;
                    }
                    const data = yield resultResponse.json().catch(() => null);
                    if (!resultResponse.ok) {
                        throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                            (data === null || data === void 0 ? void 0 : data.title) ||
                            "Não foi possível calcular o resultado.");
                    }
                    const result = data;
                    sessionStorage.setItem("finpathDiagnosticResult", JSON.stringify(result));
                    window.location.href = "./resultado.html";
                }
                catch (error) {
                    message.textContent = error instanceof Error
                        ? error.message
                        : "Não foi possível enviar as respostas.";
                }
                finally {
                    submitting = false;
                    previousButton.disabled = currentQuestion === 0;
                    nextButton.disabled = false;
                }
            }));
            previousButton.addEventListener("click", () => {
                if (submitting || currentQuestion === 0)
                    return;
                currentQuestion--;
                renderQuestion();
            });
            renderQuestion();
        }
        catch (error) {
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar o diagnóstico.";
        }
    });
}
void iniciarDiagnostico();
const resultPage = document.querySelector("[data-result-page]");
if (resultPage) {
    const storedResult = sessionStorage.getItem("finpathDiagnosticResult");
    if (!storedResult) {
        window.location.href = "./diagnostico.html";
    }
    else {
        const diagnosticResult = JSON.parse(storedResult);
        const level = resultPage.querySelector("[data-result-level]");
        const description = resultPage.querySelector("[data-result-description]");
        const percentage = resultPage.querySelector("[data-result-percentage]");
        const score = resultPage.querySelector("[data-result-score]");
        const topicResults = resultPage.querySelector("[data-topic-results]");
        const descriptions = {
            "Iniciante": "Você está construindo sua base financeira. Começar pelos conceitos fundamentais ajudará na sua evolução.",
            "Intermediário": "Você já domina parte dos fundamentos e pode aprofundar os assuntos que ainda precisam de atenção.",
            "Avançado": "Você demonstrou uma base sólida e está preparado para conteúdos financeiros mais aprofundados."
        };
        if (level)
            level.textContent = diagnosticResult.level;
        if (description) {
            description.textContent = (_b = diagnosticResult.motivoRecomendacao) !== null && _b !== void 0 ? _b : descriptions[diagnosticResult.level];
        }
        if (percentage)
            percentage.textContent = `${diagnosticResult.percentage}%`;
        if (score)
            score.textContent = `${diagnosticResult.score} de ${diagnosticResult.total} respostas corretas`;
        const blocks = resultPage.querySelector("[data-result-blocks]");
        if (blocks) {
            blocks.replaceChildren();
            if ((_a = diagnosticResult.blocos) === null || _a === void 0 ? void 0 : _a.length) {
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
            }
            else {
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
const logoutButton = document.querySelector("[data-logout]");
logoutButton === null || logoutButton === void 0 ? void 0 : logoutButton.addEventListener("click", () => __awaiter(void 0, void 0, void 0, function* () {
    logoutButton.disabled = true;
    try {
        const tokenResponse = yield fetch("/api/auth/csrf", {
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
        const { token } = yield tokenResponse.json();
        const response = yield fetch("/api/auth/logout", {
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
    }
    catch (_a) {
        alert("Não foi possível sair. Tente novamente.");
    }
    finally {
        logoutButton.disabled = false;
    }
}));
function carregarHistorico() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-history-page]");
        if (!page)
            return;
        const message = page.querySelector("[data-history-message]");
        const list = page.querySelector("[data-history-list]");
        if (!message || !list)
            return;
        try {
            const response = yield fetch("/api/diagnostico/historico", {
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
            const historico = yield response.json();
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
                const date = dateFormatter.format(new Date(diagnostico.criadoEm));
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
        }
        catch (error) {
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar o histórico.";
        }
    });
}
void carregarHistorico();
function carregarTrilha() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-track-page]");
        if (!page)
            return;
        const title = page.querySelector("[data-track-title]");
        const level = page.querySelector("[data-track-level]");
        const description = page.querySelector("[data-track-description]");
        const message = page.querySelector("[data-track-message]");
        const modules = page.querySelector("[data-track-modules]");
        if (!title || !level || !description || !message || !modules) {
            return;
        }
        try {
            const response = yield fetch("/api/trilhas/recomendada", {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                    "Não foi possível carregar sua trilha.");
            }
            const trilha = data;
            title.textContent = trilha.titulo;
            level.textContent = `Nível ${trilha.nivel}`;
            description.textContent = trilha.descricao;
            const progressText = page.querySelector("[data-track-progress-text]");
            const progressBar = page.querySelector("[data-track-progress]");
            const preparation = page.querySelector("[data-track-preparation]");
            const totalAulas = trilha.modulos.reduce((total, modulo) => total + modulo.totalAulas, 0);
            const aulasConcluidas = trilha.modulos.reduce((total, modulo) => total + modulo.aulasConcluidas, 0);
            const percentual = totalAulas > 0
                ? Math.round((aulasConcluidas / totalAulas) * 100)
                : 0;
            const modulosEmPreparacao = trilha.modulos.filter(modulo => modulo.totalAulas === 0).length;
            if (progressText) {
                progressText.textContent = totalAulas > 0
                    ? `${aulasConcluidas} de ${totalAulas} aulas disponíveis concluídas — ${percentual}%.`
                    : "Ainda não há aulas disponíveis nesta trilha.";
            }
            if (progressBar) {
                progressBar.value = percentual;
            }
            if (preparation) {
                preparation.textContent = modulosEmPreparacao === 0
                    ? ""
                    : `${modulosEmPreparacao} ${modulosEmPreparacao === 1
                        ? "módulo ainda está em preparação."
                        : "módulos ainda estão em preparação."}`;
            }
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
                const moduleProgress = document.createElement("p");
                if (modulo.totalAulas === 0) {
                    moduleProgress.textContent = "Conteúdo em preparação.";
                    content.append(moduleTitle, moduleDescription, moduleProgress);
                    item.append(content);
                }
                else {
                    moduleProgress.textContent =
                        `${modulo.aulasConcluidas} de ${modulo.totalAulas} aulas concluídas.`;
                    link.textContent = modulo.aulasConcluidas === modulo.totalAulas
                        ? "Rever aulas"
                        : "Ver aulas";
                    content.append(moduleTitle, moduleDescription, moduleProgress);
                    item.append(content, link);
                }
                modules.append(item);
            }
            message.textContent = trilha.modulos.length === 0
                ? "Esta trilha ainda não possui módulos."
                : "";
        }
        catch (error) {
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar sua trilha.";
        }
    });
}
void carregarTrilha();
function carregarRecomendacaoResultado() {
    return __awaiter(this, void 0, void 0, function* () {
        if (!resultPage || !sessionStorage.getItem("finpathDiagnosticResult"))
            return;
        const title = resultPage.querySelector("[data-recommended-path]");
        const description = resultPage.querySelector("[data-path-description]");
        if (!title || !description)
            return;
        try {
            const response = yield fetch("/api/trilhas/recomendada", {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || "Não foi possível carregar a recomendação. Atualize a página para tentar novamente.");
            }
            const trilha = data;
            title.textContent = trilha.titulo;
            description.textContent = trilha.descricao;
        }
        catch (error) {
            title.textContent = "Recomendação indisponível";
            description.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar a recomendação. Atualize a página para tentar novamente.";
        }
    });
}
void carregarRecomendacaoResultado();
function obterIdParametro(nome) {
    const valor = new URLSearchParams(window.location.search).get(nome);
    if (!valor || !/^[1-9]\d*$/.test(valor))
        return null;
    const id = Number(valor);
    return Number.isSafeInteger(id) && id <= 2147483647
        ? id
        : null;
}
function carregarListaAulas() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-lessons-page]");
        if (!page)
            return;
        const message = page.querySelector("[data-lessons-message]");
        const list = page.querySelector("[data-lessons-list]");
        if (!message || !list)
            return;
        const moduloId = obterIdParametro("moduloId");
        if (moduloId === null) {
            message.textContent =
                "Módulo inválido. Volte à sua trilha e escolha um módulo.";
            return;
        }
        const quizLink = page.querySelector("[data-module-quiz]");
        if (quizLink) {
            quizLink.href = `./quiz.html?moduloId=${moduloId}`;
            try {
                const quizResponse = yield fetch(`/api/modulos/${moduloId}/quiz`, {
                    credentials: "same-origin",
                    cache: "no-store"
                });
                if (quizResponse.status === 401) {
                    window.location.replace("./login.html");
                    return;
                }
                quizLink.hidden = !quizResponse.ok;
            }
            catch (_a) {
                quizLink.hidden = true;
            }
        }
        try {
            const response = yield fetch(`/api/modulos/${moduloId}/aulas`, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }
            if (!response.ok) {
                throw new Error("Não foi possível carregar as aulas.");
            }
            const aulas = yield response.json();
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
                const status = document.createElement("strong");
                status.textContent = aula.concluida
                    ? "Concluída"
                    : "Pendente";
                link.textContent = aula.concluida
                    ? "Rever aula"
                    : "Abrir aula";
                const details = document.createElement("div");
                details.append(title, document.createElement("br"), status);
                item.append(details, link);
                list.append(item);
            }
            const concluidas = aulas.filter(aula => aula.concluida).length;
            message.textContent = aulas.length === 0
                ? "Conteúdo em preparação."
                : `${concluidas} de ${aulas.length} aulas concluídas.`;
        }
        catch (error) {
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar as aulas.";
        }
    });
}
function configurarProgressoAula(page, aulaId) {
    return __awaiter(this, void 0, void 0, function* () {
        const button = page.querySelector("[data-complete-lesson]");
        const message = page.querySelector("[data-lesson-progress]");
        if (!button || !message)
            return;
        const mostrarProgresso = (progresso) => {
            button.disabled = progresso.concluida;
            button.textContent = progresso.concluida
                ? "Aula concluída"
                : "Concluir aula";
            message.textContent = progresso.concluida
                ? "Sua conclusão foi salva."
                : "";
        };
        try {
            const response = yield fetch(`/api/aulas/${aulaId}/progresso`, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }
            if (!response.ok) {
                throw new Error("Não foi possível consultar seu progresso.");
            }
            const progresso = yield response.json();
            mostrarProgresso(progresso);
        }
        catch (error) {
            button.disabled = true;
            button.textContent = "Progresso indisponível";
            message.textContent = error instanceof Error
                ? `${error.message} Atualize a página para tentar novamente.`
                : "Atualize a página para consultar seu progresso.";
            return;
        }
        button.addEventListener("click", () => __awaiter(this, void 0, void 0, function* () {
            button.disabled = true;
            button.textContent = "Salvando...";
            message.textContent = "";
            try {
                const tokenResponse = yield fetch("/api/auth/csrf", {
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
                const { token } = yield tokenResponse.json();
                const response = yield fetch(`/api/aulas/${aulaId}/concluir`, {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "X-CSRF-TOKEN": token
                    }
                });
                if (response.status === 401) {
                    window.location.replace("./login.html");
                    return;
                }
                const data = yield response.json().catch(() => null);
                if (!response.ok) {
                    throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                        "Não foi possível salvar a conclusão.");
                }
                const progresso = data;
                mostrarProgresso(progresso);
            }
            catch (error) {
                button.disabled = false;
                button.textContent = "Concluir aula";
                message.textContent = error instanceof Error
                    ? error.message
                    : "Não foi possível salvar. Tente novamente.";
            }
        }));
    });
}
function carregarAula() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-lesson-page]");
        if (!page)
            return;
        const title = page.querySelector("[data-lesson-title]");
        const moduleTitle = page.querySelector("[data-lesson-module]");
        const content = page.querySelector("[data-lesson-content]");
        const message = page.querySelector("[data-lesson-message]");
        const back = page.querySelector("[data-lesson-back]");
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
            const response = yield fetch(`/api/aulas/${aulaId}`, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || "Não foi possível carregar a aula.");
            }
            const aula = data;
            title.textContent = aula.titulo;
            moduleTitle.textContent = aula.moduloTitulo;
            content.textContent = aula.conteudo;
            back.href = `./aulas.html?moduloId=${aula.moduloId}`;
            back.textContent = "Voltar às aulas do módulo";
            document.title = `${aula.titulo} | FINPATH`;
            message.textContent = "";
            yield configurarProgressoAula(page, aula.id);
        }
        catch (error) {
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar a aula.";
        }
    });
}
void carregarListaAulas();
void carregarAula();
function carregarQuiz() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-quiz-page]");
        if (!page)
            return;
        const title = page.querySelector("[data-quiz-title]");
        const description = page.querySelector("[data-quiz-description]");
        const message = page.querySelector("[data-quiz-message]");
        const form = page.querySelector("[data-quiz-form]");
        const questions = page.querySelector("[data-quiz-questions]");
        const submit = page.querySelector("[data-quiz-submit]");
        const result = page.querySelector("[data-quiz-result]");
        const score = page.querySelector("[data-quiz-score]");
        const status = page.querySelector("[data-quiz-status]");
        const feedback = page.querySelector("[data-quiz-feedback]");
        const retry = page.querySelector("[data-quiz-retry]");
        const back = page.querySelector("[data-quiz-back]");
        if (!title || !description || !message || !form || !questions ||
            !submit || !result || !score || !status || !feedback ||
            !retry || !back) {
            return;
        }
        const moduloId = obterIdParametro("moduloId");
        if (moduloId === null) {
            message.textContent = "Módulo inválido.";
            return;
        }
        back.href = `./aulas.html?moduloId=${moduloId}`;
        back.textContent = "Voltar às aulas do módulo";
        try {
            const response = yield fetch(`/api/modulos/${moduloId}/quiz`, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("./login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                    (data === null || data === void 0 ? void 0 : data.title) ||
                    "Não foi possível carregar o quiz.");
            }
            const quiz = data;
            title.textContent = quiz.titulo;
            description.textContent =
                `Responda às ${quiz.questoes.length} questões. ` +
                    `A aprovação exige ${quiz.percentualAprovacao}% de acertos.`;
            questions.replaceChildren();
            for (const questao of quiz.questoes) {
                const fieldset = document.createElement("fieldset");
                fieldset.className = "question-form";
                const legend = document.createElement("legend");
                legend.textContent =
                    `${questao.ordem}. ${questao.enunciado}`;
                const alternatives = document.createElement("div");
                alternatives.className = "answer-list";
                for (const alternativa of questao.alternativas) {
                    const label = document.createElement("label");
                    label.className = "answer-option";
                    const input = document.createElement("input");
                    input.type = "radio";
                    input.name = `questao-${questao.id}`;
                    input.value = String(alternativa.id);
                    input.required = true;
                    const text = document.createElement("span");
                    text.textContent = alternativa.texto;
                    label.append(input, text);
                    alternatives.append(label);
                }
                fieldset.append(legend, alternatives);
                questions.append(fieldset);
            }
            message.textContent = "";
            form.hidden = false;
            let sending = false;
            form.addEventListener("submit", (event) => __awaiter(this, void 0, void 0, function* () {
                event.preventDefault();
                if (sending || !form.reportValidity())
                    return;
                const formData = new FormData(form);
                const respostas = quiz.questoes.map(questao => ({
                    questaoId: questao.id,
                    alternativaId: Number(formData.get(`questao-${questao.id}`))
                }));
                sending = true;
                submit.disabled = true;
                message.textContent = "Enviando respostas...";
                try {
                    const tokenResponse = yield fetch("/api/auth/csrf", {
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
                    const { token } = yield tokenResponse.json();
                    const correctionResponse = yield fetch(`/api/quizzes/${quiz.id}/respostas`, {
                        method: "POST",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRF-TOKEN": token
                        },
                        body: JSON.stringify({ respostas })
                    });
                    if (correctionResponse.status === 401) {
                        window.location.replace("./login.html");
                        return;
                    }
                    const correction = yield correctionResponse.json().catch(() => null);
                    if (!correctionResponse.ok) {
                        throw new Error((correction === null || correction === void 0 ? void 0 : correction.mensagem) ||
                            (correction === null || correction === void 0 ? void 0 : correction.title) ||
                            "Não foi possível corrigir o quiz.");
                    }
                    const resultado = correction;
                    score.textContent =
                        `${resultado.acertos} de ` +
                            `${resultado.totalQuestoes} acertos — ` +
                            `${resultado.percentual.toLocaleString("pt-BR")}%.`;
                    status.textContent = resultado.aprovado
                        ? "Você atingiu o percentual de aprovação!"
                        : `Você ainda não atingiu os ` +
                            `${resultado.percentualAprovacao}% necessários. ` +
                            "Revise as explicações e tente novamente.";
                    feedback.replaceChildren();
                    for (const questao of quiz.questoes) {
                        const correcao = resultado.questoes.find(item => item.questaoId === questao.id);
                        if (!correcao)
                            continue;
                        const item = document.createElement("article");
                        item.className = "topic-result";
                        const content = document.createElement("div");
                        const heading = document.createElement("h3");
                        heading.textContent =
                            `${questao.ordem}. ` +
                                `${correcao.correta ? "Acertou" : "Revisar"}`;
                        const statement = document.createElement("p");
                        statement.textContent = questao.enunciado;
                        const explanation = document.createElement("p");
                        explanation.textContent = correcao.explicacao;
                        content.append(heading, statement, explanation);
                        item.append(content);
                        feedback.append(item);
                    }
                    form.hidden = true;
                    result.hidden = false;
                    message.textContent =
                        `Tentativa ${resultado.tentativaId} salva.`;
                    result.scrollIntoView({ block: "start" });
                }
                catch (error) {
                    message.textContent = error instanceof Error
                        ? error.message
                        : "Não foi possível enviar as respostas.";
                }
                finally {
                    sending = false;
                    submit.disabled = false;
                }
            }));
            retry.addEventListener("click", () => {
                form.reset();
                result.hidden = true;
                form.hidden = false;
                message.textContent = "";
                form.scrollIntoView({ block: "start" });
            });
        }
        catch (error) {
            message.textContent = error instanceof Error
                ? error.message
                : "Não foi possível carregar o quiz.";
        }
    });
}
void carregarQuiz();
//# sourceMappingURL=main.js.map