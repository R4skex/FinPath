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
var _a, _b;
var _c, _d;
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
                window.location.replace("/login.html");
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
        const links = document.querySelectorAll(".home-navbar .nav-links a");
        const atualizarNavegacao = () => {
            links.forEach(link => {
                const ativa = link.getAttribute("href") === (window.location.hash || "#inicio");
                link.classList.toggle("is-active", ativa);
                if (ativa)
                    link.setAttribute("aria-current", "location");
                else
                    link.removeAttribute("aria-current");
            });
        };
        atualizarNavegacao();
        window.addEventListener("hashchange", atualizarNavegacao);
        try {
            const response = yield fetch("/api/auth/me", {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (!response.ok)
                return;
            const usuario = yield response.json();
            const nome = typeof usuario.nome === "string" ? usuario.nome.trim().split(/\s+/) : [];
            const welcomeName = document.querySelector("[data-home-welcome-name]");
            if (welcomeName)
                welcomeName.textContent = nome[0] ? `, ${nome[0]}` : "";
            const avatar = document.querySelector("[data-home-initials]");
            if (avatar && nome[0]) {
                avatar.textContent = (nome[0][0] + (nome.length > 1 ? nome[nome.length - 1][0] : ""))
                    .toLocaleUpperCase("pt-BR");
            }
            guestActions.forEach(element => { element.hidden = true; });
            document.querySelectorAll("[data-member-action]")
                .forEach(element => { element.hidden = false; });
            document.querySelectorAll('a[href="./registro.html"]')
                .forEach(link => { link.href = "./diagnostico.html"; });
            const diagnosticStart = document.querySelector("[data-diagnostic-start]");
            if (diagnosticStart) {
                diagnosticStart.textContent = "Realizar diagnóstico";
            }
            const recommendation = document.querySelector("[data-recommended-track]");
            if (recommendation)
                void carregarTrilhaDoUsuario(recommendation);
        }
        catch (_a) {
            // Keep the public navigation available if the API cannot be reached.
        }
    });
}
void atualizarHome();
const accountToggle = document.querySelector("[data-account-toggle]");
const accountOptions = document.querySelector("#account-options");
if (accountToggle && accountOptions) {
    const closeAccountOptions = () => {
        accountOptions.hidden = true;
        accountToggle.setAttribute("aria-expanded", "false");
    };
    accountToggle.addEventListener("click", () => {
        accountOptions.hidden = !accountOptions.hidden;
        accountToggle.setAttribute("aria-expanded", String(!accountOptions.hidden));
    });
    document.addEventListener("click", event => {
        var _a;
        if (event.target instanceof Node &&
            !((_a = accountToggle.parentElement) === null || _a === void 0 ? void 0 : _a.contains(event.target)))
            closeAccountOptions();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !accountOptions.hidden) {
            closeAccountOptions();
            accountToggle.focus();
        }
    });
    (_a = accountToggle.parentElement) === null || _a === void 0 ? void 0 : _a.addEventListener("focusout", event => {
        var _a;
        if (!(event.relatedTarget instanceof Node) ||
            !((_a = accountToggle.parentElement) === null || _a === void 0 ? void 0 : _a.contains(event.relatedTarget)))
            closeAccountOptions();
    });
}
function carregarConta() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-account-page]");
        const message = page === null || page === void 0 ? void 0 : page.querySelector("[data-account-message]");
        const details = page === null || page === void 0 ? void 0 : page.querySelector("[data-account-details]");
        const name = page === null || page === void 0 ? void 0 : page.querySelector("[data-account-name]");
        const email = page === null || page === void 0 ? void 0 : page.querySelector("[data-account-email]");
        if (!page || !message || !details || !name || !email)
            return;
        try {
            const response = yield fetch("/api/auth/me", {
                credentials: "same-origin", cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            if (!response.ok)
                throw new Error("Não foi possível carregar sua conta. Atualize a página para tentar novamente.");
            const usuario = yield response.json();
            if (typeof usuario.nome !== "string" || typeof usuario.email !== "string") {
                throw new Error("Não foi possível carregar os dados da sua conta.");
            }
            name.textContent = usuario.nome;
            email.textContent = usuario.email;
            details.hidden = false;
            message.textContent = "";
            const recommendation = page.querySelector("[data-recommended-track]");
            if (recommendation)
                void carregarTrilhaDoUsuario(recommendation);
            const form = page.querySelector("[data-account-form]");
            const edit = page.querySelector("[data-account-edit]");
            const cancel = page.querySelector("[data-account-cancel]");
            const feedback = page.querySelector("[data-account-feedback]");
            const nameInput = form === null || form === void 0 ? void 0 : form.querySelector("[name='nome']");
            const emailInput = form === null || form === void 0 ? void 0 : form.querySelector("[name='email']");
            const save = form === null || form === void 0 ? void 0 : form.querySelector("[type='submit']");
            if (!form || !edit || !cancel || !feedback || !nameInput || !emailInput || !save)
                return;
            let saving = false;
            const closeEditor = () => {
                form.hidden = true;
                edit.hidden = false;
                edit.setAttribute("aria-expanded", "false");
                edit.focus();
            };
            edit.addEventListener("click", () => {
                var _a, _b;
                nameInput.value = (_a = name.textContent) !== null && _a !== void 0 ? _a : "";
                emailInput.value = (_b = email.textContent) !== null && _b !== void 0 ? _b : "";
                feedback.textContent = "";
                feedback.classList.remove("error");
                form.hidden = false;
                edit.hidden = true;
                edit.setAttribute("aria-expanded", "true");
                nameInput.focus();
            });
            cancel.addEventListener("click", () => {
                if (saving)
                    return;
                feedback.textContent = "";
                closeEditor();
            });
            form.addEventListener("submit", (event) => __awaiter(this, void 0, void 0, function* () {
                event.preventDefault();
                if (saving)
                    return;
                nameInput.value = nameInput.value.trim();
                emailInput.value = emailInput.value.trim();
                if (!form.reportValidity())
                    return;
                saving = true;
                save.disabled = cancel.disabled = true;
                nameInput.readOnly = emailInput.readOnly = true;
                feedback.classList.remove("error");
                feedback.textContent = "Salvando alterações...";
                try {
                    const tokenResponse = yield fetch("/api/auth/csrf", {
                        credentials: "same-origin", cache: "no-store"
                    });
                    if (tokenResponse.status === 401) {
                        window.location.replace("/login.html");
                        return;
                    }
                    if (!tokenResponse.ok)
                        throw new Error("Não foi possível preparar o salvamento. Tente novamente.");
                    const { token } = yield tokenResponse.json();
                    const response = yield fetch("/api/auth/me", {
                        method: "PUT",
                        credentials: "same-origin",
                        headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token },
                        body: JSON.stringify({ nome: nameInput.value, email: emailInput.value })
                    });
                    if (response.status === 401) {
                        window.location.replace("/login.html");
                        return;
                    }
                    const data = yield response.json().catch(() => null);
                    if (!response.ok)
                        throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || (data === null || data === void 0 ? void 0 : data.title) || "Não foi possível salvar seus dados.");
                    name.textContent = data.nome;
                    email.textContent = data.email;
                    closeEditor();
                    feedback.textContent = "Informações atualizadas com sucesso.";
                }
                catch (error) {
                    feedback.classList.add("error");
                    feedback.textContent = error instanceof Error ? error.message : "Não foi possível salvar seus dados. Tente novamente.";
                }
                finally {
                    saving = false;
                    save.disabled = cancel.disabled = false;
                    nameInput.readOnly = emailInput.readOnly = false;
                }
            }));
        }
        catch (error) {
            message.textContent = error instanceof Error ? error.message : "Não foi possível carregar sua conta.";
        }
    });
}
void carregarConta();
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
                window.location.replace("/login.html");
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
                        window.location.replace("/login.html");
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
                        window.location.replace("/login.html");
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
            description.textContent = (_c = diagnosticResult.motivoRecomendacao) !== null && _c !== void 0 ? _c : descriptions[diagnosticResult.level];
        }
        if (percentage)
            percentage.textContent = `${diagnosticResult.percentage.toLocaleString("pt-BR")}%`;
        if (score)
            score.textContent = `${diagnosticResult.score} de ${diagnosticResult.total}`;
        const ring = resultPage.querySelector("[data-result-ring]");
        ring === null || ring === void 0 ? void 0 : ring.style.setProperty("--quiz-percentage", `${Math.max(0, Math.min(100, diagnosticResult.percentage))}%`);
        const incorrect = resultPage.querySelector("[data-result-incorrect]");
        if (incorrect)
            incorrect.textContent = String(Math.max(0, diagnosticResult.total - diagnosticResult.score));
        const total = resultPage.querySelector("[data-result-total]");
        if (total)
            total.textContent = String(diagnosticResult.total);
        const blocks = resultPage.querySelector("[data-result-blocks]");
        if (blocks) {
            blocks.replaceChildren();
            if ((_b = diagnosticResult.blocos) === null || _b === void 0 ? void 0 : _b.length) {
                for (const bloco of diagnosticResult.blocos) {
                    const item = document.createElement("div");
                    item.className = "diagnostic-block";
                    const header = document.createElement("div");
                    header.className = "diagnostic-block-heading";
                    const name = document.createElement("h3");
                    name.textContent = bloco.nome;
                    const percent = document.createElement("span");
                    percent.textContent = `${bloco.total > 0 ? Math.round(bloco.acertos / bloco.total * 100) : 0}%`;
                    header.append(name, percent);
                    const bar = document.createElement("progress");
                    bar.max = Math.max(1, bloco.total);
                    bar.value = bloco.acertos;
                    bar.setAttribute("aria-label", `Desempenho em ${bloco.nome}`);
                    const points = document.createElement("p");
                    points.textContent = `${bloco.acertos} de ${bloco.total} acertos`;
                    item.append(header, bar, points);
                    blocks.append(item);
                }
            }
            else {
                blocks.textContent = "Realize um novo diagnóstico para ver os acertos por bloco.";
            }
        }
        if (topicResults) {
            const topics = (_d = diagnosticResult.topics) !== null && _d !== void 0 ? _d : [];
            topicResults.replaceChildren();
            topics.forEach((topic, index) => {
                const item = document.createElement("article");
                item.className = `quiz-feedback-card diagnostic-topic ${topic.correct ? "is-correct" : "is-incorrect"}`;
                item.dataset.diagnosticCorrect = String(topic.correct);
                const number = document.createElement("span");
                number.className = "quiz-question-number";
                number.textContent = String(index + 1);
                number.setAttribute("aria-hidden", "true");
                const name = document.createElement("h3");
                name.textContent = topic.name;
                const state = document.createElement("span");
                state.className = "quiz-question-status";
                state.textContent = topic.correct ? "Acertou" : "Revisar";
                state.prepend(criarIconeTrilha(topic.correct ? "concluir" : "reiniciar"));
                item.append(number, name, state);
                topicResults.append(item);
            });
            const allCount = resultPage.querySelector("[data-diagnostic-all-count]");
            if (allCount)
                allCount.textContent = String(topics.length);
            const reviewCount = resultPage.querySelector("[data-diagnostic-review-count]");
            if (reviewCount)
                reviewCount.textContent = String(topics.filter(topic => !topic.correct).length);
            const filters = resultPage.querySelectorAll("[data-diagnostic-filter]");
            const emptyReview = resultPage.querySelector("[data-diagnostic-review-empty]");
            filters.forEach(button => button.addEventListener("click", () => {
                const reviewOnly = button.dataset.diagnosticFilter === "review";
                let visible = 0;
                topicResults.querySelectorAll("[data-diagnostic-correct]").forEach(item => {
                    item.hidden = reviewOnly && item.dataset.diagnosticCorrect === "true";
                    if (!item.hidden)
                        visible++;
                });
                filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
                if (emptyReview)
                    emptyReview.hidden = visible > 0;
            }));
            if (topics.length === 0) {
                topicResults.textContent = "Refaça o diagnóstico para visualizar seu desempenho por assunto.";
                const toolbar = resultPage.querySelector("[data-diagnostic-filters]");
                if (toolbar)
                    toolbar.hidden = true;
            }
        }
    }
}
document.querySelectorAll("[data-logout]").forEach(logoutButton => {
    logoutButton.addEventListener("click", () => __awaiter(void 0, void 0, void 0, function* () {
        logoutButton.disabled = true;
        try {
            const tokenResponse = yield fetch("/api/auth/csrf", {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (tokenResponse.status === 401) {
                window.location.replace("/login.html");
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
            window.location.replace("/login.html");
        }
        catch (_a) {
            alert("Não foi possível sair. Tente novamente.");
        }
        finally {
            logoutButton.disabled = false;
        }
    }));
});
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
                window.location.replace("/login.html");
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
function carregarTrilhaDoUsuario(card) {
    return __awaiter(this, void 0, void 0, function* () {
        const title = card.querySelector("[data-recommendation-title]");
        const description = card.querySelector("[data-recommendation-description]");
        const level = card.querySelector("[data-recommendation-level]");
        const link = card.querySelector("[data-recommendation-link]");
        if (!title || !description || !level || !link)
            return;
        card.hidden = false;
        card.setAttribute("aria-busy", "true");
        title.textContent = "Carregando sua trilha...";
        description.textContent = "";
        level.hidden = true;
        link.hidden = true;
        const study = card.querySelector("[data-recommendation-study]");
        if (study)
            study.hidden = true;
        try {
            const response = yield fetch("/api/trilhas/recomendada", {
                credentials: "same-origin", cache: "no-store"
            });
            if (response.status === 401) {
                card.hidden = true;
                if (document.querySelector("[data-account-page]"))
                    window.location.replace("/login.html");
                return;
            }
            if (response.status === 404) {
                title.textContent = "Descubra sua trilha";
                description.textContent = "Realize o diagnóstico para conhecer seu nível e receber uma trilha recomendada.";
                link.textContent = "Realizar diagnóstico";
                link.href = "./diagnostico.html";
                link.hidden = false;
                return;
            }
            if (!response.ok)
                throw new Error("Não foi possível consultar sua recomendação agora.");
            const trilha = yield response.json();
            if (!Number.isInteger(trilha.id) || trilha.id <= 0 ||
                typeof trilha.titulo !== "string" || typeof trilha.nivel !== "string") {
                throw new Error("Não foi possível consultar sua recomendação agora.");
            }
            title.textContent = trilha.titulo;
            level.textContent = `Nível ${trilha.nivel}`;
            level.hidden = false;
            const eyebrow = card.querySelector(".recommendation-eyebrow");
            if (eyebrow)
                eyebrow.textContent = trilha.percursoConcluido
                    ? "TRÊS ETAPAS CONCLUÍDAS" : "SUA TRILHA RECOMENDADA";
            description.textContent = trilha.percursoConcluido
                ? "Parabéns! Sua aprovação na avaliação final da trilha avançada concluiu o percurso de três etapas. Você pode continuar revisando os conteúdos."
                : trilha.origemRecomendacao === "aprovacao"
                    ? "Você avançou de etapa com sua aprovação na avaliação final. Esta é sua próxima trilha de estudos."
                    : study
                        ? "Recomendada a partir do seu último diagnóstico."
                        : "Conforme seu último diagnóstico. Sua recomendação também considera as etapas alcançadas por aprovação.";
            link.textContent = "Continuar estudando →";
            link.href = `./trilha.html?trilhaId=${trilha.id}`;
            link.hidden = false;
            if (study)
                yield carregarResumoEstudo(card, trilha, link);
            if (trilha.percursoConcluido) {
                link.textContent = "Revisar trilha avançada →";
                link.href = `./trilha.html?trilhaId=${trilha.id}`;
            }
        }
        catch (_a) {
            title.textContent = "Sua trilha recomendada";
            description.textContent = "Não foi possível consultar sua recomendação agora. Tente novamente ao abrir sua trilha.";
            link.textContent = "Consultar minha trilha";
            link.href = "./trilha.html";
            link.hidden = false;
        }
        finally {
            card.setAttribute("aria-busy", "false");
        }
    });
}
function carregarResumoEstudo(card, trilha, link) {
    return __awaiter(this, void 0, void 0, function* () {
        const study = card.querySelector("[data-recommendation-study]");
        const percent = card.querySelector("[data-recommendation-percent]");
        const progress = card.querySelector("[data-recommendation-progress]");
        const count = card.querySelector("[data-recommendation-count]");
        const module = card.querySelector("[data-recommendation-module]");
        const lesson = card.querySelector("[data-recommendation-lesson]");
        const status = card.querySelector("[data-recommendation-study-status]");
        if (!study || !percent || !progress || !count || !module || !lesson || !status)
            return;
        study.hidden = false;
        progress.hidden = false;
        count.textContent = "";
        percent.textContent = "";
        status.textContent = "";
        module.textContent = "Carregando...";
        lesson.textContent = "Carregando...";
        try {
            if (!Array.isArray(trilha.modulos) || trilha.modulos.some(m => !Number.isInteger(m.totalAulas) || !Number.isInteger(m.aulasConcluidas) ||
                m.totalAulas < 0 || m.aulasConcluidas < 0 || m.aulasConcluidas > m.totalAulas)) {
                throw new Error("Progresso indisponível.");
            }
            const modules = [...trilha.modulos].sort((a, b) => a.ordem - b.ordem || a.id - b.id);
            const total = modules.reduce((sum, m) => sum + m.totalAulas, 0);
            const completed = modules.reduce((sum, m) => sum + m.aulasConcluidas, 0);
            const percentage = total === 0 ? 0 : completed === total ? 100 : Math.min(99, Math.round(completed * 100 / total));
            percent.textContent = `${percentage}%`;
            progress.value = percentage;
            count.textContent = `${completed} de ${total} aulas concluídas`;
            if (total === 0) {
                module.textContent = "Conteúdo em preparação";
                lesson.textContent = "As aulas desta trilha ainda não estão disponíveis.";
                link.textContent = "Ver trilha →";
                return;
            }
            if (completed === total) {
                module.textContent = "Todas as aulas concluídas";
                lesson.textContent = "Você pode revisar as aulas ou realizar a avaliação geral da trilha.";
                status.textContent = "Parabéns por concluir as aulas da sua trilha!";
                link.textContent = "Ver minha trilha →";
                return;
            }
            for (const current of modules.filter(m => m.aulasConcluidas < m.totalAulas)) {
                const response = yield fetch(`/api/modulos/${current.id}/aulas`, {
                    credentials: "same-origin", cache: "no-store"
                });
                if (response.status === 401) {
                    card.hidden = true;
                    return;
                }
                if (!response.ok)
                    throw new Error("Não foi possível consultar a próxima aula.");
                const lessons = yield response.json();
                if (!Array.isArray(lessons) || lessons.some(a => !Number.isInteger(a.id) || a.id <= 0 || typeof a.titulo !== "string" ||
                    typeof a.concluida !== "boolean" || !Number.isInteger(a.ordem))) {
                    throw new Error("Lista de aulas inválida.");
                }
                const next = [...lessons].sort((a, b) => a.ordem - b.ordem || a.id - b.id)
                    .find(a => !a.concluida);
                if (!next)
                    continue;
                module.textContent = `Módulo ${current.ordem} · ${current.titulo}`;
                lesson.textContent = `Aula ${next.ordem} · ${next.titulo}`;
                // A página de aula resolve o endereço do HTML pelo catálogo existente.
                link.href = `./aula.html?id=${next.id}`;
                link.textContent = completed === 0 ? "Começar a estudar →" : "Continuar estudando →";
                status.textContent = "Continue pela primeira aula que você ainda não concluiu.";
                return;
            }
            throw new Error("O progresso mudou durante a consulta.");
        }
        catch (_a) {
            // Uma falha na lista de aulas não apaga a recomendação nem inventa um próximo passo.
            if (!count.textContent) {
                percent.textContent = "—";
                progress.hidden = true;
            }
            module.textContent = "Consulte os módulos na sua trilha";
            lesson.textContent = "Não foi possível identificar a próxima aula agora.";
            status.textContent = "Abra sua trilha ou atualize a página para tentar novamente.";
            link.href = `./trilha.html?trilhaId=${trilha.id}`;
            link.textContent = "Ver minha trilha →";
        }
    });
}
// Atualiza a recomendação e a sessão ao voltar de outra página pelo navegador.
window.addEventListener("pageshow", event => {
    if (event.persisted && document.querySelector("[data-recommended-track], [data-study-progress-page]"))
        window.location.reload();
});
const progressTrackId = obterIdParametro("trilhaId");
if (progressTrackId !== null) {
    document.querySelectorAll("[data-track-progress-link]")
        .forEach(link => { link.href = `./progresso.html?trilhaId=${progressTrackId}`; });
}
function carregarMeuProgresso() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-study-progress-page]");
        if (!page)
            return;
        const message = page.querySelector("[data-study-progress-message]");
        const content = page.querySelector("[data-study-progress-content]");
        const title = page.querySelector("[data-study-progress-title]");
        const level = page.querySelector("[data-study-progress-level]");
        const percent = page.querySelector("[data-study-progress-percent]");
        const bar = page.querySelector("[data-study-progress-bar]");
        const count = page.querySelector("[data-study-progress-count]");
        const modulesCount = page.querySelector("[data-study-progress-modules-count]");
        const list = page.querySelector("[data-study-progress-modules]");
        if (!message || !content || !title || !level || !percent || !bar || !count || !modulesCount || !list)
            return;
        try {
            const parameter = new URLSearchParams(window.location.search).get("trilhaId");
            const id = obterIdParametro("trilhaId");
            if (parameter !== null && id === null)
                throw new Error("Informe uma trilha válida.");
            const response = yield fetch(id === null ? "/api/trilhas/recomendada" : `/api/trilhas/${id}`, {
                credentials: "same-origin", cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            if (response.status === 404 && id === null) {
                message.textContent = "Realize um diagnóstico para receber sua trilha e começar a acompanhar seu progresso.";
                const diagnostic = page.querySelector("[data-progress-diagnostic]");
                if (diagnostic)
                    diagnostic.hidden = false;
                return;
            }
            if (!response.ok)
                throw new Error(response.status === 404
                    ? "Esta trilha não foi encontrada."
                    : "Não foi possível carregar seu progresso. Atualize a página para tentar novamente.");
            const trilha = yield response.json();
            if (!Number.isInteger(trilha.id) || trilha.id <= 0 || typeof trilha.titulo !== "string" ||
                typeof trilha.nivel !== "string" || !Array.isArray(trilha.modulos) || trilha.modulos.some(m => !Number.isInteger(m.id) || m.id <= 0 || typeof m.titulo !== "string" ||
                !Number.isInteger(m.ordem) || !Number.isInteger(m.totalAulas) ||
                !Number.isInteger(m.aulasConcluidas) || m.totalAulas < 0 ||
                m.aulasConcluidas < 0 || m.aulasConcluidas > m.totalAulas)) {
                throw new Error("Os dados de progresso estão indisponíveis. Tente novamente.");
            }
            document.querySelectorAll("[data-progress-back]")
                .forEach(link => { link.href = `./trilha.html?trilhaId=${trilha.id}`; });
            document.querySelectorAll("[data-track-progress-link]")
                .forEach(link => { link.href = `./progresso.html?trilhaId=${trilha.id}`; });
            title.textContent = trilha.titulo;
            level.textContent = `Nível ${trilha.nivel}`;
            const modules = [...trilha.modulos].sort((a, b) => a.ordem - b.ordem || a.id - b.id);
            const total = modules.reduce((sum, m) => sum + m.totalAulas, 0);
            const completed = modules.reduce((sum, m) => sum + m.aulasConcluidas, 0);
            const percentage = (done, available) => available === 0 ? 0
                : done === available ? 100 : Math.min(99, Math.round(done * 100 / available));
            const value = percentage(completed, total);
            percent.textContent = `${value}%`;
            bar.value = value;
            count.textContent = `${completed} de ${total} aulas concluídas`;
            const finishedModules = modules.filter(m => m.totalAulas > 0 && m.aulasConcluidas === m.totalAulas).length;
            modulesCount.textContent = `${finishedModules} de ${modules.length} módulos com todas as aulas concluídas`;
            list.replaceChildren();
            for (const m of modules) {
                const item = document.createElement("article");
                item.className = "study-progress-module";
                const heading = document.createElement("h3");
                heading.id = `progress-module-${m.id}`;
                heading.textContent = `${m.ordem}. ${m.titulo}`;
                item.setAttribute("aria-labelledby", heading.id);
                const status = document.createElement("span");
                status.className = "study-progress-status";
                status.textContent = m.totalAulas === 0 ? "Em preparação"
                    : m.aulasConcluidas === m.totalAulas ? "Aulas concluídas"
                        : m.aulasConcluidas > 0 ? "Em andamento" : "Não iniciado";
                const moduleBar = document.createElement("progress");
                moduleBar.max = 100;
                moduleBar.value = percentage(m.aulasConcluidas, m.totalAulas);
                moduleBar.setAttribute("aria-label", `Conclusão das aulas: ${m.titulo}`);
                const summary = document.createElement("p");
                summary.textContent = `${m.aulasConcluidas} de ${m.totalAulas} aulas concluídas — ${moduleBar.value}%`;
                item.append(heading, status, moduleBar, summary);
                if (m.totalAulas > 0) {
                    const link = document.createElement("a");
                    link.href = `./aulas.html?moduloId=${m.id}`;
                    link.className = "login-link";
                    link.textContent = m.aulasConcluidas === m.totalAulas ? "Revisar aulas →" : "Ver aulas →";
                    link.setAttribute("aria-label", `${m.aulasConcluidas === m.totalAulas ? "Revisar" : "Ver"} aulas de ${m.titulo}`);
                    item.append(link);
                }
                list.append(item);
            }
            content.hidden = false;
            message.textContent = total === 0 ? "As aulas desta trilha ainda estão em preparação."
                : completed === total ? "Parabéns! Você concluiu todas as aulas disponíveis desta trilha." : "";
        }
        catch (error) {
            content.hidden = true;
            message.textContent = error instanceof Error ? error.message : "Não foi possível carregar seu progresso.";
        }
    });
}
void carregarMeuProgresso();
function criarIconeTrilha(tipo) {
    const desenhos = {
        banco: '<path d="m3 9 9-6 9 6H3Zm2 3v7m5-7v7m4-7v7m5-7v7M3 21h18"/>',
        calculadora: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 10h1m3 0h1m3 0h.01M8 14h1m3 0h1m3 0h.01M8 18h1m3 0h1m3 0h.01"/>',
        documento: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8M8 11h8M8 15h5M8 19h3"/>',
        grafico: '<path d="M3 17v4h3v-4H3Zm7-5v9h3v-9h-3Zm7-5v14h3V7h-3ZM3 11l7-4 4 1 7-6m-5 0h5v5"/>',
        camadas: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
        carteira: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M7 5V3h10v2m-7 8h4m-4 4h4"/>',
        escudo: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z"/>',
        pessoas: '<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3H6Z"/><circle cx="3.5" cy="10" r="2"/><circle cx="20.5" cy="10" r="2"/><path d="M2 21v-5m20 5v-5"/>',
        seguranca: '<path d="M13 2H4v20h10M13 2v6h6l-6-6ZM8 7h2m-2 5h5m-5 4h3m7-4 5 2v3c0 3-5 5-5 5s-5-2-5-5v-3l5-2Z"/>',
        trofeu: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 1v5m-4 3h8m-10 0h12"/>',
        reiniciar: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
        casa: '<path d="m3 10 9-8 9 8v11h-6v-7H9v7H3V10Z"/>',
        seta: '<path d="m9 5 7 7-7 7"/>',
        voltar: '<path d="m10 5-7 7 7 7M3 12h18"/>',
        concluir: '<path d="m5 12 4 4L19 6"/>',
        reproduzir: '<path d="m8 4 12 8-12 8V4Z"/>'
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    // Os desenhos são constantes locais; nenhum conteúdo da API é interpretado como HTML.
    svg.innerHTML = desenhos[tipo] || desenhos.documento;
    return svg;
}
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
            const parametros = new URLSearchParams(window.location.search);
            const trilhaId = parametros.get("trilhaId");
            if (trilhaId !== null && !/^[1-9]\d*$/.test(trilhaId)) {
                throw new Error("Informe uma trilha válida.");
            }
            const endpoint = trilhaId === null
                ? "/api/trilhas/recomendada"
                : `/api/trilhas/${trilhaId}`;
            const response = yield fetch(endpoint, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                    "Não foi possível carregar sua trilha.");
            }
            const trilha = data;
            document.querySelectorAll("[data-track-progress-link]")
                .forEach(link => { link.href = `./progresso.html?trilhaId=${trilha.id}`; });
            const usarCardsModulos = trilha.id === 1 || trilha.id === 2 || trilha.id === 3;
            document.body.classList.toggle("track-modules-page", usarCardsModulos);
            if (usarCardsModulos) {
                const iconesAcoes = ["documento", "trofeu", "reiniciar", "casa"];
                page.querySelectorAll(".result-actions a")
                    .forEach((link, index) => {
                    if (!link.querySelector("svg"))
                        link.prepend(criarIconeTrilha(iconesAcoes[index]));
                });
            }
            title.textContent = trilha.titulo;
            level.textContent = `Nível ${trilha.nivel}`;
            description.textContent = trilha.descricao;
            const assessmentContainer = page.querySelector("[data-track-assessment-link]");
            const assessmentLink = assessmentContainer === null || assessmentContainer === void 0 ? void 0 : assessmentContainer.querySelector("a");
            if (assessmentContainer && assessmentLink) {
                assessmentLink.href = `./avaliacao-trilha.html?trilhaId=${trilha.id}`;
                assessmentContainer.hidden = false;
            }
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
                if (usarCardsModulos) {
                    item.classList.add("track-module");
                    content.className = "track-module-content";
                    const icon = document.createElement("span");
                    icon.className = "track-module-icon";
                    const tipos = trilha.id === 1
                        ? ["carteira", "calculadora", "grafico", "banco", "camadas", "seguranca"]
                        : trilha.id === 3
                            ? ["documento", "grafico", "escudo", "camadas", "calculadora", "carteira"]
                            : ["banco", "calculadora", "documento", "grafico",
                                "camadas", "carteira", "escudo", "pessoas", "seguranca"];
                    icon.append(criarIconeTrilha(tipos[modulo.ordem - 1] || "documento"));
                    item.append(icon);
                }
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
                if (usarCardsModulos) {
                    moduleProgress.className = "track-module-status";
                    moduleTitle.id = `module-title-${modulo.id}`;
                    item.setAttribute("aria-labelledby", moduleTitle.id);
                    if (modulo.totalAulas > 0) {
                        const progress = document.createElement("progress");
                        progress.className = "track-module-progress";
                        progress.max = modulo.totalAulas;
                        progress.value = modulo.aulasConcluidas;
                        progress.setAttribute("aria-label", `Progresso: ${modulo.titulo}`);
                        content.append(moduleTitle, moduleDescription, progress);
                    }
                    link.className = "track-module-link";
                }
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
                    if (usarCardsModulos) {
                        content.append(moduleProgress);
                        link.append(criarIconeTrilha("seta"));
                    }
                    else {
                        content.append(moduleTitle, moduleDescription, moduleProgress);
                    }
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
                window.location.replace("/login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || "Não foi possível carregar a recomendação. Atualize a página para tentar novamente.");
            }
            const trilha = data;
            title.textContent = trilha.titulo;
            description.textContent = trilha.descricao;
            const link = resultPage.querySelector("[data-recommended-link]");
            if (link)
                link.href = `./trilha.html?trilhaId=${trilha.id}`;
            document.querySelectorAll("[data-track-progress-link]")
                .forEach(link => { link.href = `./progresso.html?trilhaId=${trilha.id}`; });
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
function configurarNavegacaoEstudo(contexto) {
    document.querySelectorAll("[data-track-progress-link]")
        .forEach(link => { link.href = `/progresso.html?trilhaId=${contexto.trilhaId}`; });
    const breadcrumb = document.querySelector("[data-study-breadcrumb]");
    if (!breadcrumb)
        return;
    const list = document.createElement("ol");
    list.setAttribute("role", "list");
    const steps = [
        { titulo: "Trilhas de estudo", href: "/index.html#trilhas" },
        { titulo: contexto.trilhaTitulo, href: `/trilha.html?trilhaId=${contexto.trilhaId}` },
        { titulo: contexto.moduloTitulo, href: `/aulas.html?moduloId=${contexto.moduloId}` },
        { titulo: contexto.tituloAtual, href: null }
    ];
    steps.forEach((step, index) => {
        const item = document.createElement("li");
        if (index > 0) {
            const separator = document.createElement("span");
            separator.textContent = "›";
            separator.setAttribute("aria-hidden", "true");
            item.append(separator);
        }
        const label = document.createElement(step.href ? "a" : "span");
        label.textContent = step.titulo;
        if (step.href)
            label.setAttribute("href", step.href);
        else
            label.setAttribute("aria-current", "page");
        item.append(label);
        list.append(item);
    });
    breadcrumb.replaceChildren(list);
    breadcrumb.hidden = false;
}
function obterIdParametro(nome) {
    const valor = new URLSearchParams(window.location.search).get(nome);
    if (!valor || !/^[1-9]\d*$/.test(valor))
        return null;
    const id = Number(valor);
    return Number.isSafeInteger(id) && id <= 2147483647
        ? id
        : null;
}
function obterTrilhaDoModulo(moduloId) {
    // A ordem dos módulos é diferente dos IDs cadastrados no banco.
    const trilhasComCards = [
        {
            id: 1,
            titulo: "Fundamentos financeiros",
            modulos: [
                { id: 1, titulo: "Organização financeira pessoal" },
                { id: 2, titulo: "Matemática financeira básica" },
                { id: 3, titulo: "Economia para o cotidiano" },
                { id: 1002, titulo: "Sistema Financeiro Nacional" },
                { id: 1003, titulo: "Primeiros investimentos" },
                { id: 1004, titulo: "Crédito e consumo consciente" }
            ]
        },
        {
            id: 2,
            titulo: "Mercado financeiro e base CPA",
            modulos: [
                { id: 4, titulo: "Estrutura e dinâmica do mercado financeiro" },
                { id: 5, titulo: "Matemática financeira aplicada" },
                { id: 6, titulo: "Mercado de crédito e renda fixa" },
                { id: 1006, titulo: "Mercado de capitais e ações" },
                { id: 1005, titulo: "Fundos de investimento" },
                { id: 1010, titulo: "Risco e retorno" },
                { id: 1007, titulo: "Previdência complementar" },
                { id: 1008, titulo: "Perfil do investidor e suitability" },
                { id: 1009, titulo: "Ética, regulamentação e segurança" }
            ]
        },
        {
            id: 3,
            titulo: "Análise de investimentos",
            modulos: [
                { id: 7, titulo: "Avaliação de renda fixa" },
                { id: 8, titulo: "Avaliação de ações" },
                { id: 9, titulo: "Risco e retorno avançado" },
                { id: 1011, titulo: "Teoria de carteiras" },
                { id: 1012, titulo: "CAPM e precificação de ativos" },
                { id: 1013, titulo: "Derivativos" }
            ]
        }
    ];
    return trilhasComCards.find(item => item.modulos.some(modulo => modulo.id === moduloId));
}
function carregarListaAulas() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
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
        const trilha = obterTrilhaDoModulo(moduloId);
        const listaEstilizada = trilha !== undefined;
        document.body.classList.toggle("module-lessons-page", listaEstilizada);
        const breadcrumb = document.querySelector("[data-lessons-breadcrumb]");
        if (breadcrumb)
            breadcrumb.hidden = !listaEstilizada;
        if (trilha) {
            const moduloIndex = trilha.modulos.findIndex(modulo => modulo.id === moduloId);
            document.querySelectorAll("[data-track-progress-link]")
                .forEach(link => { link.href = `./progresso.html?trilhaId=${trilha.id}`; });
            const modulo = trilha.modulos[moduloIndex];
            const moduleTitle = page.querySelector("#lessons-title");
            if (moduleTitle)
                moduleTitle.textContent = modulo.titulo;
            const moduleLabel = document.querySelector("[data-lessons-module]");
            if (moduleLabel)
                moduleLabel.textContent = `${moduloIndex + 1}. ${modulo.titulo}`;
            const trackLink = document.querySelector("[data-lessons-track]");
            if (trackLink) {
                trackLink.href = `./trilha.html?trilhaId=${trilha.id}`;
                trackLink.textContent = trilha.titulo;
            }
            document.title = `${modulo.titulo} | FINPATH`;
            const back = page.querySelector("[data-module-back]");
            if (back) {
                back.href = `./trilha.html?trilhaId=${trilha.id}`;
                back.prepend(criarIconeTrilha("voltar"));
            }
        }
        const quizLink = page.querySelector("[data-module-quiz]");
        if (quizLink) {
            quizLink.href = `./quiz.html?moduloId=${moduloId}`;
            if (listaEstilizada)
                quizLink.prepend(criarIconeTrilha("documento"));
            try {
                const quizResponse = yield fetch(`/api/modulos/${moduloId}/quiz`, {
                    credentials: "same-origin",
                    cache: "no-store"
                });
                if (quizResponse.status === 401) {
                    window.location.replace("/login.html");
                    return;
                }
                quizLink.hidden = !quizResponse.ok;
            }
            catch (_b) {
                quizLink.hidden = true;
            }
        }
        try {
            const response = yield fetch(`/api/modulos/${moduloId}/aulas`, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            if (!response.ok) {
                throw new Error("Não foi possível carregar as aulas.");
            }
            const aulas = yield response.json();
            list.replaceChildren();
            for (const aula of aulas) {
                const item = document.createElement(listaEstilizada ? "article" : "div");
                item.className = "topic-result";
                const title = document.createElement(listaEstilizada ? "h2" : "span");
                title.textContent = `${aula.ordem}. ${aula.titulo}`;
                const link = document.createElement("a");
                link.className = "login-link";
                link.href = (_a = aula.paginaUrl) !== null && _a !== void 0 ? _a : `/aula.html?id=${aula.id}`;
                link.textContent = "Abrir aula";
                const status = document.createElement("strong");
                status.textContent = aula.concluida
                    ? "Concluída"
                    : "Pendente";
                link.textContent = aula.concluida
                    ? "Rever aula"
                    : "Abrir aula";
                const details = document.createElement("div");
                if (listaEstilizada) {
                    item.classList.add("lesson-list-card");
                    if (aula.concluida)
                        item.classList.add("is-complete");
                    title.id = `lesson-list-title-${aula.id}`;
                    item.setAttribute("aria-labelledby", title.id);
                    const marker = document.createElement("span");
                    marker.className = "lesson-list-marker";
                    marker.setAttribute("aria-hidden", "true");
                    if (aula.concluida)
                        marker.append(criarIconeTrilha("concluir"));
                    else
                        marker.textContent = String(aula.ordem);
                    details.className = "lesson-list-details";
                    status.className = "lesson-list-status";
                    details.append(title, status);
                    link.className = "lesson-list-open";
                    link.setAttribute("aria-label", `${link.textContent}: ${aula.titulo}`);
                    link.prepend(criarIconeTrilha(aula.concluida ? "reiniciar" : "reproduzir"));
                    item.append(marker);
                }
                else {
                    details.append(title, document.createElement("br"), status);
                }
                item.append(details, link);
                list.append(item);
            }
            const concluidas = aulas.filter(aula => aula.concluida).length;
            if (listaEstilizada) {
                const summary = page.querySelector("[data-lessons-progress-summary]");
                const bar = page.querySelector("[data-lessons-progress]");
                const percentage = page.querySelector("[data-lessons-percentage]");
                const value = aulas.length > 0 ? Math.round(concluidas / aulas.length * 100) : 0;
                if (summary)
                    summary.hidden = aulas.length === 0;
                if (bar)
                    bar.value = value;
                if (percentage)
                    percentage.textContent = `${value}%`;
            }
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
                window.location.replace("/login.html");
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
                    window.location.replace("/login.html");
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
                    window.location.replace("/login.html");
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
// Renderiza os elementos editoriais da aula sem interpretar HTML do servidor.
function carregarTutorAula(aulaId) {
    const pagina = document.querySelector("[data-lesson-page][data-lesson-id]");
    if (!Number.isSafeInteger(aulaId) || aulaId <= 0 || Number(pagina === null || pagina === void 0 ? void 0 : pagina.dataset.lessonId) !== aulaId ||
        document.getElementById("tutor-painel") ||
        document.querySelector('script[src^="/scripts/tutor.js"]')) {
        return;
    }
    const script = document.createElement("script");
    script.src = "/scripts/tutor.js?v=10";
    script.addEventListener("error", () => {
        script.remove();
        console.warn("Não foi possível carregar o painel do tutor.");
    });
    document.body.append(script);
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
        const paginaEstatica = page.hasAttribute("data-lesson-static");
        const idPagina = page.dataset.lessonId;
        const aulaId = idPagina && /^[1-9]\d*$/.test(idPagina)
            ? Number(idPagina)
            : obterIdParametro("id");
        if (aulaId === null || !Number.isSafeInteger(aulaId) || aulaId > 2147483647) {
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
                window.location.replace("/login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || "Não foi possível carregar a aula.");
            }
            const aula = data;
            if (!paginaEstatica) {
                if (!aula.paginaUrl) {
                    throw new Error("O conteúdo desta aula ainda não está disponível.");
                }
                window.location.replace(aula.paginaUrl);
                return;
            }
            title.textContent = aula.titulo;
            moduleTitle.textContent = aula.moduloTitulo;
            configurarNavegacaoEstudo({
                trilhaId: aula.trilhaId,
                trilhaTitulo: aula.trilhaTitulo,
                moduloId: aula.moduloId,
                moduloTitulo: aula.moduloTitulo,
                tituloAtual: aula.titulo
            });
            content.hidden = false;
            back.href = `/aulas.html?moduloId=${aula.moduloId}`;
            back.textContent = "Voltar às aulas do módulo";
            document.title = `${aula.titulo} | FINPATH`;
            message.textContent = "";
            carregarTutorAula(aula.id);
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
        const counter = page.querySelector("[data-quiz-counter]");
        const progressTrack = page.querySelector("[data-quiz-progress-track]");
        const progress = page.querySelector("[data-quiz-progress]");
        const previous = page.querySelector("[data-quiz-previous]");
        if (!counter || !progressTrack || !progress || !previous)
            return;
        const filters = page.querySelectorAll("[data-quiz-filter]");
        const expand = page.querySelector("[data-quiz-expand]");
        const emptyReview = page.querySelector("[data-quiz-review-empty]");
        function atualizarBotaoExpansao() {
            const visible = Array.from(feedback.querySelectorAll("details:not([hidden])"));
            if (expand) {
                expand.hidden = visible.length === 0;
                const expanded = visible.length > 0 && visible.every(item => item.open);
                expand.setAttribute("aria-expanded", String(expanded));
                expand.textContent = expanded
                    ? "Recolher explicações" : "Expandir explicações";
            }
        }
        function filtrarQuestoes(filter) {
            const cards = feedback.querySelectorAll("details");
            let visible = 0;
            cards.forEach(card => {
                card.hidden = filter === "review" && card.dataset.correct === "true";
                if (!card.hidden)
                    visible++;
            });
            filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.quizFilter === filter)));
            if (emptyReview)
                emptyReview.hidden = visible > 0;
            atualizarBotaoExpansao();
        }
        filters.forEach(button => button.addEventListener("click", () => filtrarQuestoes(button.dataset.quizFilter || "all")));
        expand === null || expand === void 0 ? void 0 : expand.addEventListener("click", () => {
            const visible = Array.from(feedback.querySelectorAll("details:not([hidden])"));
            const open = !visible.every(item => item.open);
            visible.forEach(item => { item.open = open; });
            atualizarBotaoExpansao();
        });
        feedback.addEventListener("toggle", atualizarBotaoExpansao, true);
        const moduloId = obterIdParametro("moduloId");
        if (moduloId === null) {
            message.textContent = "Módulo inválido.";
            return;
        }
        back.href = `./aulas.html?moduloId=${moduloId}`;
        back.textContent = "Voltar às aulas do módulo";
        back.prepend(criarIconeTrilha("voltar"));
        retry.prepend(criarIconeTrilha("reiniciar"));
        const trilhaDoQuiz = obterTrilhaDoModulo(moduloId);
        const moduloDoQuiz = trilhaDoQuiz === null || trilhaDoQuiz === void 0 ? void 0 : trilhaDoQuiz.modulos.find(modulo => modulo.id === moduloId);
        if (trilhaDoQuiz && moduloDoQuiz) {
            configurarNavegacaoEstudo({
                trilhaId: trilhaDoQuiz.id,
                trilhaTitulo: trilhaDoQuiz.titulo,
                moduloId,
                moduloTitulo: moduloDoQuiz.titulo,
                tituloAtual: "Quiz do módulo"
            });
        }
        try {
            const response = yield fetch(`/api/modulos/${moduloId}/quiz`, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (response.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok) {
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                    (data === null || data === void 0 ? void 0 : data.title) ||
                    "Não foi possível carregar o quiz.");
            }
            const quiz = data;
            if (quiz.questoes.length === 0) {
                throw new Error("Este quiz ainda não possui perguntas.");
            }
            title.textContent = quiz.titulo;
            description.textContent =
                `Responda às ${quiz.questoes.length} questões. ` +
                    `A aprovação exige ${quiz.percentualAprovacao}% de acertos.`;
            questions.replaceChildren();
            for (const questao of quiz.questoes) {
                const fieldset = document.createElement("fieldset");
                fieldset.tabIndex = -1;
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
            let currentQuestion = 0;
            const fieldsets = Array.from(questions.querySelectorAll("fieldset"));
            function showQuestion(focus = false) {
                fieldsets.forEach((fieldset, index) => {
                    fieldset.hidden = index !== currentQuestion;
                    fieldset.querySelectorAll("input").forEach(input => {
                        input.required = index === currentQuestion;
                    });
                });
                counter.textContent = `Pergunta ${currentQuestion + 1} de ${quiz.questoes.length}`;
                progress.style.width = `${((currentQuestion + 1) / quiz.questoes.length) * 100}%`;
                previous.disabled = currentQuestion === 0;
                submit.textContent = currentQuestion === quiz.questoes.length - 1
                    ? "Enviar respostas" : "Próxima pergunta";
                if (focus)
                    fieldsets[currentQuestion].focus();
            }
            previous.addEventListener("click", () => {
                if (sending || currentQuestion === 0)
                    return;
                currentQuestion--;
                message.textContent = "";
                showQuestion(true);
            });
            counter.hidden = false;
            progressTrack.hidden = false;
            showQuestion();
            message.textContent = "";
            form.hidden = false;
            let sending = false;
            form.addEventListener("submit", (event) => __awaiter(this, void 0, void 0, function* () {
                event.preventDefault();
                if (sending || !form.reportValidity())
                    return;
                if (currentQuestion < quiz.questoes.length - 1) {
                    currentQuestion++;
                    showQuestion(true);
                    return;
                }
                const formData = new FormData(form);
                const respostas = quiz.questoes.map(questao => ({
                    questaoId: questao.id,
                    alternativaId: Number(formData.get(`questao-${questao.id}`))
                }));
                sending = true;
                submit.disabled = true;
                previous.disabled = true;
                message.textContent = "Enviando respostas...";
                try {
                    const tokenResponse = yield fetch("/api/auth/csrf", {
                        credentials: "same-origin",
                        cache: "no-store"
                    });
                    if (tokenResponse.status === 401) {
                        window.location.replace("/login.html");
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
                        window.location.replace("/login.html");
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
                        `${resultado.percentual.toLocaleString("pt-BR")}%`;
                    result.classList.toggle("is-approved", resultado.aprovado);
                    result.classList.toggle("needs-review", !resultado.aprovado);
                    const ring = page.querySelector("[data-quiz-score-ring]");
                    ring === null || ring === void 0 ? void 0 : ring.style.setProperty("--quiz-percentage", `${Math.max(0, Math.min(100, resultado.percentual))}%`);
                    const badge = page.querySelector("[data-quiz-result-badge]");
                    if (badge) {
                        badge.textContent = resultado.aprovado ? "Aprovado" : "Revisão recomendada";
                        badge.prepend(criarIconeTrilha(resultado.aprovado ? "concluir" : "documento"));
                    }
                    const metrics = {
                        "[data-quiz-correct]": `${resultado.acertos} de ${resultado.totalQuestoes}`,
                        "[data-quiz-incorrect]": String(Math.max(0, resultado.totalQuestoes - resultado.acertos)),
                        "[data-quiz-target]": `${resultado.percentualAprovacao}%`,
                        "[data-quiz-all-count]": String(resultado.totalQuestoes),
                        "[data-quiz-review-count]": String(Math.max(0, resultado.totalQuestoes - resultado.acertos))
                    };
                    for (const [selector, text] of Object.entries(metrics)) {
                        const element = page.querySelector(selector);
                        if (element)
                            element.textContent = text;
                    }
                    status.textContent = resultado.aprovado
                        ? "Você atingiu a meta de aprovação deste módulo. Confira a revisão e continue sua jornada de estudos."
                        : `Você ainda não atingiu os ` +
                            `${resultado.percentualAprovacao}% necessários. ` +
                            "Revise as explicações e tente novamente.";
                    feedback.replaceChildren();
                    for (const questao of quiz.questoes) {
                        const correcao = resultado.questoes.find(item => item.questaoId === questao.id);
                        if (!correcao)
                            continue;
                        const item = document.createElement("details");
                        item.className = "quiz-feedback-card";
                        item.classList.add(correcao.correta ? "is-correct" : "is-incorrect");
                        item.dataset.correct = String(correcao.correta);
                        item.open = !correcao.correta;
                        const summary = document.createElement("summary");
                        const number = document.createElement("span");
                        number.className = "quiz-question-number";
                        number.textContent = String(questao.ordem);
                        number.setAttribute("aria-hidden", "true");
                        const content = document.createElement("div");
                        content.className = "quiz-feedback-question";
                        const heading = document.createElement("h3");
                        heading.textContent = `Questão ${questao.ordem}`;
                        const statement = document.createElement("p");
                        statement.textContent = questao.enunciado;
                        content.append(heading, statement);
                        const answerStatus = document.createElement("span");
                        answerStatus.className = "quiz-question-status";
                        answerStatus.textContent = correcao.correta ? "Acertou" : "Revisar";
                        answerStatus.prepend(criarIconeTrilha(correcao.correta ? "concluir" : "reiniciar"));
                        const chevron = criarIconeTrilha("seta");
                        chevron.classList.add("quiz-feedback-chevron");
                        summary.append(number, content, answerStatus, chevron);
                        const body = document.createElement("div");
                        body.className = "quiz-feedback-body";
                        const answer = document.createElement("div");
                        answer.className = "quiz-selected-answer";
                        const answerLabel = document.createElement("h4");
                        answerLabel.textContent = "Sua resposta";
                        const selected = respostas.find(item => item.questaoId === questao.id);
                        const alternative = questao.alternativas.find(item => item.id === (selected === null || selected === void 0 ? void 0 : selected.alternativaId));
                        const answerText = document.createElement("p");
                        answerText.textContent = (alternative === null || alternative === void 0 ? void 0 : alternative.texto) || "Resposta não identificada.";
                        answer.append(answerLabel, answerText);
                        const explanationBox = document.createElement("div");
                        explanationBox.className = "quiz-explanation";
                        const explanationLabel = document.createElement("h4");
                        explanationLabel.textContent = "Explicação";
                        const explanation = document.createElement("p");
                        explanation.textContent = correcao.explicacao;
                        explanationBox.append(explanationLabel, explanation);
                        body.append(answer, explanationBox);
                        item.append(summary, body);
                        feedback.append(item);
                    }
                    filtrarQuestoes("all");
                    counter.hidden = true;
                    progressTrack.hidden = true;
                    form.hidden = true;
                    result.hidden = false;
                    retry.hidden = false;
                    description.hidden = true;
                    page.classList.add("has-quiz-result");
                    message.textContent = "";
                    result.focus({ preventScroll: true });
                    page.scrollIntoView({ block: "start" });
                }
                catch (error) {
                    message.textContent = error instanceof Error
                        ? error.message
                        : "Não foi possível enviar as respostas.";
                }
                finally {
                    sending = false;
                    submit.disabled = false;
                    previous.disabled = currentQuestion === 0;
                }
            }));
            retry.addEventListener("click", () => {
                page.classList.remove("has-quiz-result");
                retry.hidden = true;
                description.hidden = false;
                form.reset();
                currentQuestion = 0;
                counter.hidden = false;
                progressTrack.hidden = false;
                showQuestion(true);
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
const revisoesDeAvaliacao = new WeakMap();
function renderizarRevisaoAvaliacaoTrilha(root, feedback, questoes, prefix) {
    var _a;
    (_a = revisoesDeAvaliacao.get(feedback)) === null || _a === void 0 ? void 0 : _a.abort();
    const controller = new AbortController();
    revisoesDeAvaliacao.set(feedback, controller);
    const setText = (selector, text) => {
        const element = root.querySelector(selector);
        if (element)
            element.textContent = text;
    };
    feedback.replaceChildren();
    for (const correcao of questoes) {
        const article = document.createElement("details");
        article.className = `quiz-feedback-card ${correcao.correta ? "is-correct" : "is-incorrect"}`;
        article.dataset.correct = String(correcao.correta);
        article.open = !correcao.correta;
        const questionSummary = document.createElement("summary");
        const number = document.createElement("span");
        number.className = "quiz-question-number";
        number.textContent = String(correcao.ordem);
        number.setAttribute("aria-hidden", "true");
        const content = document.createElement("div");
        content.className = "quiz-feedback-question";
        const heading = document.createElement("h3");
        heading.textContent = `Questão ${correcao.ordem} · ${correcao.moduloTitulo}`;
        const statement = document.createElement("p");
        statement.textContent = correcao.enunciado;
        content.append(heading, statement);
        const questionStatus = document.createElement("span");
        questionStatus.className = "quiz-question-status";
        questionStatus.textContent = correcao.correta ? "Acertou" : "Revisar";
        questionStatus.prepend(criarIconeTrilha(correcao.correta ? "concluir" : "reiniciar"));
        const chevron = criarIconeTrilha("seta");
        chevron.classList.add("quiz-feedback-chevron");
        questionSummary.append(number, content, questionStatus, chevron);
        const body = document.createElement("div");
        body.className = "quiz-feedback-body";
        const sections = [
            { label: "Sua resposta", text: correcao.respostaEscolhida, className: "quiz-selected-answer" },
            ...(!correcao.correta ? [{ label: "Resposta correta", text: correcao.respostaCorreta, className: "history-correct-answer" }] : []),
            { label: "Explicação", text: correcao.explicacao, className: "quiz-explanation" }
        ];
        for (const section of sections) {
            const box = document.createElement("div");
            box.className = section.className;
            const label = document.createElement("h4");
            label.textContent = section.label;
            const paragraph = document.createElement("p");
            paragraph.textContent = section.text;
            box.append(label, paragraph);
            body.append(box);
        }
        article.append(questionSummary, body);
        feedback.append(article);
    }
    const expand = root.querySelector(`[data-${prefix}-expand]`);
    const updateExpand = () => {
        const cards = Array.from(feedback.querySelectorAll("details:not([hidden])"));
        if (expand) {
            expand.hidden = cards.length === 0;
            const expanded = cards.length > 0 && cards.every(card => card.open);
            expand.setAttribute("aria-expanded", String(expanded));
            expand.textContent = expanded ? "Recolher explicações" : "Expandir explicações";
        }
    };
    setText(`[data-${prefix}-question-all-count]`, String(questoes.length));
    setText(`[data-${prefix}-question-review-count]`, String(questoes.filter(item => !item.correta).length));
    const questionFilters = root.querySelectorAll(`[data-${prefix}-question-filter]`);
    const noQuestions = root.querySelector(`[data-${prefix}-question-empty]`);
    const filterQuestions = (filter) => {
        let visible = 0;
        feedback.querySelectorAll("details").forEach(card => {
            card.hidden = filter === "review" && card.dataset.correct === "true";
            if (!card.hidden)
                visible++;
        });
        questionFilters.forEach(button => button.setAttribute("aria-pressed", String(button.getAttribute(`data-${prefix}-question-filter`) === filter)));
        if (noQuestions) {
            noQuestions.hidden = visible > 0;
            noQuestions.textContent = questoes.length > 0
                ? "Você acertou todas as questões. Nenhuma questão para revisar!"
                : "Não há questões disponíveis para revisão nesta tentativa.";
        }
        updateExpand();
    };
    questionFilters.forEach(button => button.addEventListener("click", () => filterQuestions(button.getAttribute(`data-${prefix}-question-filter`) || "all"), { signal: controller.signal }));
    expand === null || expand === void 0 ? void 0 : expand.addEventListener("click", () => {
        const cards = Array.from(feedback.querySelectorAll("details:not([hidden])"));
        const open = !cards.every(card => card.open);
        cards.forEach(card => { card.open = open; });
        updateExpand();
    }, { signal: controller.signal });
    feedback.addEventListener("toggle", updateExpand, { capture: true, signal: controller.signal });
    filterQuestions("all");
}
function prepararAvaliacaoTrilha() {
    return __awaiter(this, void 0, void 0, function* () {
        const page = document.querySelector("[data-final-assessment-page]");
        if (!page)
            return;
        const button = page.querySelector("[data-final-start]");
        const title = page.querySelector("[data-final-title]");
        const message = page.querySelector("[data-final-message]");
        const summary = page.querySelector("[data-final-summary]");
        const questions = page.querySelector("[data-final-questions]");
        const form = page.querySelector("[data-final-form]");
        const submit = page.querySelector("[data-final-submit]");
        const result = page.querySelector("[data-final-result]");
        const score = page.querySelector("[data-final-score]");
        const status = page.querySelector("[data-final-status]");
        const feedback = page.querySelector("[data-final-feedback]");
        const previous = page.querySelector("[data-final-previous]");
        const counter = page.querySelector("[data-final-counter]");
        const progressTrack = page.querySelector("[data-final-progress-track]");
        const progress = page.querySelector("[data-final-progress]");
        if (!button || !title || !message || !summary || !questions ||
            !form || !submit || !result || !score || !status || !feedback ||
            !previous || !counter || !progressTrack || !progress)
            return;
        const intro = page.querySelector("[data-final-intro]");
        const retry = page.querySelector("[data-final-retry]");
        const back = page.querySelector("[data-final-back]");
        retry === null || retry === void 0 ? void 0 : retry.prepend(criarIconeTrilha("reiniciar"));
        back === null || back === void 0 ? void 0 : back.prepend(criarIconeTrilha("voltar"));
        retry === null || retry === void 0 ? void 0 : retry.addEventListener("click", () => { button.click(); });
        let tentativaAtual = null;
        let sending = false;
        let currentQuestion = 0;
        // A validação é feita explicitamente para a pergunta visível.
        form.noValidate = true;
        const mostrarQuestao = (scroll = false) => {
            var _a;
            if (!tentativaAtual)
                return;
            const total = tentativaAtual.questoes.length;
            Array.from(questions.children).forEach((element, index) => {
                const fieldset = element;
                fieldset.hidden = index !== currentQuestion;
                fieldset.querySelectorAll("input").forEach(input => {
                    input.required = index === currentQuestion;
                });
            });
            counter.hidden = false;
            progressTrack.hidden = false;
            counter.textContent = `Pergunta ${currentQuestion + 1} de ${total}`;
            progress.style.width = `${((currentQuestion + 1) / total) * 100}%`;
            previous.disabled = sending || currentQuestion === 0;
            submit.textContent = currentQuestion === total - 1 ? "Enviar avaliação" : "Próxima pergunta";
            if (scroll) {
                form.scrollIntoView({ block: "start" });
                const heading = (_a = questions.children[currentQuestion]) === null || _a === void 0 ? void 0 : _a.querySelector("legend");
                if (heading) {
                    heading.tabIndex = -1;
                    heading.focus({ preventScroll: true });
                }
            }
        };
        previous.addEventListener("click", () => {
            if (sending || currentQuestion === 0)
                return;
            currentQuestion--;
            message.textContent = "";
            mostrarQuestao(true);
        });
        const chaveRascunho = (id) => `finpathAvaliacaoRascunho:${id}`;
        form.addEventListener("change", () => {
            if (!tentativaAtual)
                return;
            const valores = {};
            const dados = new FormData(form);
            for (const questao of tentativaAtual.questoes) {
                const valor = dados.get(`final-${questao.id}`);
                if (typeof valor === "string")
                    valores[String(questao.id)] = valor;
            }
            try {
                sessionStorage.setItem(chaveRascunho(tentativaAtual.tentativaId), JSON.stringify(valores));
            }
            catch (_a) { /* A indisponibilidade do rascunho não impede o envio. */ }
        });
        const trilhaId = obterIdParametro("trilhaId");
        button.disabled = true;
        if (trilhaId === null) {
            message.textContent = "Escolha a avaliação pela página Minha trilha.";
            return;
        }
        document.querySelectorAll("[data-track-progress-link]")
            .forEach(link => { link.href = `./progresso.html?trilhaId=${trilhaId}`; });
        if (back)
            back.href = `./trilha.html?trilhaId=${trilhaId}`;
        try {
            const session = yield fetch("/api/auth/me", {
                credentials: "same-origin", cache: "no-store"
            });
            if (session.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            if (!session.ok)
                throw new Error("Não foi possível verificar sua sessão. Atualize a página.");
        }
        catch (error) {
            message.textContent = error instanceof Error ? error.message : "Não foi possível conectar à API.";
            return;
        }
        button.disabled = false;
        button.addEventListener("click", () => __awaiter(this, void 0, void 0, function* () {
            if (sending)
                return;
            button.disabled = true;
            if (retry)
                retry.disabled = true;
            message.textContent = "Preparando sua avaliação...";
            try {
                const tokenResponse = yield fetch("/api/auth/csrf", {
                    credentials: "same-origin", cache: "no-store"
                });
                if (tokenResponse.status === 401) {
                    window.location.replace("/login.html");
                    return;
                }
                if (!tokenResponse.ok)
                    throw new Error("Não foi possível preparar a avaliação. Tente novamente.");
                const { token } = yield tokenResponse.json();
                const response = yield fetch(`/api/trilhas/${trilhaId}/avaliacao/tentativas`, {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "X-CSRF-TOKEN": token }
                });
                if (response.status === 401) {
                    window.location.replace("/login.html");
                    return;
                }
                const data = yield response.json().catch(() => null);
                if (!response.ok) {
                    throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || (data === null || data === void 0 ? void 0 : data.title) || "Não foi possível iniciar a avaliação.");
                }
                const tentativa = data;
                if (tentativa.questoes.length !== 25 ||
                    tentativa.questoes.some(questao => questao.alternativas.length !== 4)) {
                    throw new Error("A avaliação recebida está incompleta. Tente novamente.");
                }
                tentativaAtual = tentativa;
                let rascunho = {};
                try {
                    const salvo = JSON.parse(sessionStorage.getItem(chaveRascunho(tentativa.tentativaId)) || "{}");
                    if (salvo && typeof salvo === "object" && !Array.isArray(salvo))
                        rascunho = salvo;
                }
                catch (_a) { /* Um rascunho inválido não deve impedir a avaliação. */ }
                title.textContent = tentativa.titulo;
                summary.textContent = `25 questões · Meta de aprovação: ${tentativa.percentualAprovacao}% de acertos.`;
                questions.replaceChildren();
                for (const questao of tentativa.questoes) {
                    const article = document.createElement("fieldset");
                    const moduleTitle = document.createElement("p");
                    moduleTitle.className = "auth-eyebrow";
                    moduleTitle.textContent = questao.moduloTitulo;
                    const heading = document.createElement("legend");
                    heading.textContent = `${questao.ordem}. ${questao.enunciado}`;
                    const alternatives = document.createElement("div");
                    alternatives.className = "answer-list";
                    for (const alternativa of questao.alternativas) {
                        const option = document.createElement("label");
                        option.className = "answer-option";
                        const input = document.createElement("input");
                        input.type = "radio";
                        input.name = `final-${questao.id}`;
                        input.value = String(alternativa.id);
                        input.required = true;
                        input.checked = rascunho[String(questao.id)] === input.value;
                        const text = document.createElement("span");
                        text.textContent = alternativa.texto;
                        option.append(input, text);
                        alternatives.append(option);
                    }
                    article.append(heading, moduleTitle, alternatives);
                    questions.append(article);
                }
                form.hidden = false;
                result.hidden = true;
                page.classList.remove("has-quiz-result");
                button.hidden = false;
                summary.hidden = false;
                if (intro)
                    intro.hidden = false;
                if (retry)
                    retry.hidden = true;
                const escolhas = new FormData(form);
                const primeiraPendente = tentativa.questoes.findIndex(questao => !escolhas.get(`final-${questao.id}`));
                currentQuestion = primeiraPendente < 0 ? 0 : primeiraPendente;
                mostrarQuestao();
                message.textContent = "Escolha uma alternativa para avançar. Suas escolhas ficam como rascunho nesta aba.";
                button.textContent = "Retomar esta avaliação";
            }
            catch (error) {
                message.textContent = error instanceof Error ? error.message : "Não foi possível carregar a avaliação.";
            }
            finally {
                button.disabled = false;
                if (retry)
                    retry.disabled = false;
            }
        }));
        form.addEventListener("submit", (event) => __awaiter(this, void 0, void 0, function* () {
            event.preventDefault();
            if (sending || !tentativaAtual || !form.reportValidity())
                return;
            if (currentQuestion < tentativaAtual.questoes.length - 1) {
                currentQuestion++;
                message.textContent = "";
                mostrarQuestao(true);
                return;
            }
            const tentativa = tentativaAtual;
            const dados = new FormData(form);
            const primeiraPendente = tentativa.questoes.findIndex(questao => !dados.get(`final-${questao.id}`));
            if (primeiraPendente >= 0) {
                currentQuestion = primeiraPendente;
                mostrarQuestao(true);
                form.reportValidity();
                return;
            }
            const respostas = tentativa.questoes.map(questao => ({
                questaoTentativaId: questao.id,
                alternativaTentativaId: Number(dados.get(`final-${questao.id}`))
            }));
            sending = true;
            submit.disabled = true;
            previous.disabled = true;
            button.disabled = true;
            questions.querySelectorAll("input").forEach(input => { input.disabled = true; });
            message.textContent = "Corrigindo e salvando sua avaliação...";
            try {
                const tokenResponse = yield fetch("/api/auth/csrf", {
                    credentials: "same-origin", cache: "no-store"
                });
                if (tokenResponse.status === 401) {
                    window.location.replace("/login.html");
                    return;
                }
                if (!tokenResponse.ok)
                    throw new Error("Não foi possível preparar o envio. Tente novamente.");
                const { token } = yield tokenResponse.json();
                const response = yield fetch(`/api/avaliacao-trilha/tentativas/${tentativa.tentativaId}/respostas`, {
                    method: "POST", credentials: "same-origin",
                    headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token },
                    body: JSON.stringify({ respostas })
                });
                if (response.status === 401) {
                    window.location.replace("/login.html");
                    return;
                }
                const data = yield response.json().catch(() => null);
                if (!response.ok)
                    throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || (data === null || data === void 0 ? void 0 : data.title) || "Não foi possível concluir a avaliação.");
                const resultado = data;
                score.textContent = `${resultado.percentual.toLocaleString("pt-BR")}%`;
                result.classList.toggle("needs-review", !resultado.aprovado);
                const ring = page.querySelector("[data-final-score-ring]");
                ring === null || ring === void 0 ? void 0 : ring.style.setProperty("--quiz-percentage", `${Math.max(0, Math.min(100, resultado.percentual))}%`);
                const badge = page.querySelector("[data-final-result-badge]");
                if (badge) {
                    badge.textContent = resultado.aprovado ? "Aprovado" : "Abaixo da meta";
                    badge.prepend(criarIconeTrilha(resultado.aprovado ? "concluir" : "documento"));
                }
                const values = {
                    "[data-final-correct]": `${resultado.acertos} de ${resultado.totalQuestoes}`,
                    "[data-final-incorrect]": String(Math.max(0, resultado.totalQuestoes - resultado.acertos)),
                    "[data-final-target]": `${resultado.percentualAprovacao}%`,
                    "[data-final-result-date]": `Concluída em ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(resultado.concluidoEm))}`
                };
                for (const [selector, text] of Object.entries(values)) {
                    const element = page.querySelector(selector);
                    if (element)
                        element.textContent = text;
                }
                status.textContent = resultado.aprovado
                    ? "Você atingiu a meta de aprovação desta trilha. Confira sua próxima etapa e a revisão das respostas."
                    : `Você ainda não atingiu os ${resultado.percentualAprovacao}% necessários. Revise os assuntos abaixo.`;
                const recommendation = result.querySelector("[data-recommended-track]");
                if (recommendation) {
                    recommendation.hidden = true;
                    if (resultado.aprovado)
                        void carregarTrilhaDoUsuario(recommendation);
                }
                renderizarRevisaoAvaliacaoTrilha(page, feedback, resultado.questoes, "final");
                form.hidden = true;
                result.hidden = false;
                page.classList.add("has-quiz-result");
                button.hidden = true;
                summary.hidden = true;
                if (intro)
                    intro.hidden = true;
                if (retry)
                    retry.hidden = false;
                counter.hidden = true;
                progressTrack.hidden = true;
                tentativaAtual = null;
                try {
                    sessionStorage.removeItem(chaveRascunho(tentativa.tentativaId));
                }
                catch (_a) { /* Sem efeito na gravação do servidor. */ }
                message.textContent = "";
                button.textContent = "Iniciar nova avaliação";
                result.focus({ preventScroll: true });
                page.scrollIntoView({ block: "start" });
            }
            catch (error) {
                message.textContent = error instanceof Error ? error.message : "Não foi possível enviar. Tente novamente.";
            }
            finally {
                sending = false;
                submit.disabled = false;
                button.disabled = false;
                questions.querySelectorAll("input").forEach(input => { input.disabled = false; });
                previous.disabled = currentQuestion === 0;
            }
        }));
    });
}
void prepararAvaliacaoTrilha();
function carregarHistoricoAvaliacoes() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        const page = document.querySelector("[data-final-history-page]");
        if (!page)
            return;
        const title = page.querySelector("[data-final-history-title]");
        const message = page.querySelector("[data-final-history-message]");
        const list = page.querySelector("[data-final-history-list]");
        const review = page.querySelector("[data-final-history-review]");
        const score = page.querySelector("[data-final-history-score]");
        const status = page.querySelector("[data-final-history-status]");
        const feedback = page.querySelector("[data-final-history-feedback]");
        if (!title || !message || !list || !review || !score || !status || !feedback)
            return;
        const setText = (selector, text) => {
            const element = page.querySelector(selector);
            if (element)
                element.textContent = text;
        };
        const summary = page.querySelector("[data-history-summary]");
        const filterPanel = page.querySelector("[data-history-filters]");
        const trackFilter = page.querySelector("[data-history-track]");
        const statusFilter = page.querySelector("[data-history-status]");
        const empty = page.querySelector("[data-history-empty]");
        const clear = page.querySelector("[data-history-clear]");
        (_a = page.querySelector("[data-history-empty-icon]")) === null || _a === void 0 ? void 0 : _a.append(criarIconeTrilha("documento"));
        const reviewing = new URLSearchParams(window.location.search).has("tentativaId");
        const all = page.querySelector("[data-history-all]");
        if (all)
            all.hidden = !reviewing;
        const tentativaId = obterIdParametro("tentativaId");
        if (reviewing && tentativaId === null) {
            message.textContent = "Tentativa inválida. Escolha uma avaliação pelo histórico.";
            return;
        }
        const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "short", timeStyle: "short"
        });
        try {
            const url = reviewing
                ? `/api/avaliacao-trilha/tentativas/${tentativaId}`
                : "/api/avaliacao-trilha/historico";
            const response = yield fetch(url, { credentials: "same-origin", cache: "no-store" });
            if (response.status === 401) {
                window.location.replace("/login.html");
                return;
            }
            const data = yield response.json().catch(() => null);
            if (!response.ok)
                throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) || (data === null || data === void 0 ? void 0 : data.title) || "Não foi possível carregar suas avaliações.");
            if (reviewing) {
                const resultado = data;
                title.textContent = resultado.titulo;
                document.title = `Revisão: ${resultado.titulo} | FINPATH`;
                setText("[data-final-history-intro]", "Confira o resultado salvo e revise as respostas desta avaliação.");
                setText("[data-final-history-date]", `Concluída em ${dateFormatter.format(new Date(resultado.concluidoEm))}`);
                score.textContent = `${resultado.percentual.toLocaleString("pt-BR")}%`;
                status.textContent = resultado.aprovado
                    ? "Você atingiu a meta de aprovação desta avaliação. Confira abaixo a revisão das respostas."
                    : "A meta desta avaliação não foi atingida. Aproveite as explicações para reforçar seus estudos.";
                review.classList.toggle("needs-review", !resultado.aprovado);
                const ring = page.querySelector("[data-history-score-ring]");
                ring === null || ring === void 0 ? void 0 : ring.style.setProperty("--quiz-percentage", `${Math.max(0, Math.min(100, resultado.percentual))}%`);
                const badge = page.querySelector("[data-history-review-badge]");
                if (badge) {
                    badge.textContent = resultado.aprovado ? "Aprovado" : "Abaixo da meta";
                    badge.prepend(criarIconeTrilha(resultado.aprovado ? "concluir" : "documento"));
                }
                setText("[data-history-review-correct]", `${resultado.acertos} de ${resultado.totalQuestoes}`);
                setText("[data-history-review-incorrect]", String(Math.max(0, resultado.totalQuestoes - resultado.acertos)));
                setText("[data-history-review-target]", `${resultado.percentualAprovacao}%`);
                renderizarRevisaoAvaliacaoTrilha(page, feedback, resultado.questoes, "history");
                review.hidden = false;
                message.textContent = "";
                return;
            }
            const historico = data;
            setText("[data-history-total]", String(historico.length));
            setText("[data-history-approved]", String(historico.filter(item => item.aprovado).length));
            setText("[data-history-best]", historico.length > 0 ? `${Math.max(...historico.map(item => item.percentual)).toLocaleString("pt-BR")}%` : "—");
            if (summary)
                summary.hidden = historico.length === 0;
            if (filterPanel)
                filterPanel.hidden = historico.length < 2;
            const tracks = new Map(historico.map(item => [item.trilhaId, item.trilhaTitulo]));
            tracks.forEach((name, id) => {
                const option = document.createElement("option");
                option.value = String(id);
                option.textContent = name;
                trackFilter === null || trackFilter === void 0 ? void 0 : trackFilter.append(option);
            });
            list.replaceChildren();
            for (const tentativa of historico) {
                const article = document.createElement("article");
                article.className = `history-attempt ${tentativa.aprovado ? "is-approved" : "needs-review"}`;
                article.dataset.track = String(tentativa.trilhaId);
                article.dataset.approved = String(tentativa.aprovado);
                const icon = document.createElement("span");
                icon.className = "history-attempt-icon";
                icon.append(criarIconeTrilha(tentativa.aprovado ? "trofeu" : "documento"));
                const details = document.createElement("div");
                details.className = "history-attempt-info";
                const heading = document.createElement("h2");
                heading.textContent = tentativa.trilhaTitulo;
                const date = document.createElement("time");
                date.dateTime = tentativa.concluidoEm;
                date.textContent = dateFormatter.format(new Date(tentativa.concluidoEm));
                const approval = document.createElement("span");
                approval.className = "history-approval";
                approval.textContent = tentativa.aprovado ? "Aprovado" : "Abaixo da meta";
                approval.prepend(criarIconeTrilha(tentativa.aprovado ? "concluir" : "reiniciar"));
                details.append(heading, date, approval);
                const grade = document.createElement("div");
                grade.className = "history-attempt-grade";
                const percent = document.createElement("strong");
                percent.textContent = `${tentativa.percentual.toLocaleString("pt-BR")}%`;
                const points = document.createElement("p");
                points.textContent = `${tentativa.acertos} de ${tentativa.totalQuestoes} acertos`;
                const target = document.createElement("span");
                target.textContent = `Meta: ${tentativa.percentualAprovacao}%`;
                grade.append(percent, points, target);
                const actions = document.createElement("div");
                actions.className = "history-attempt-actions";
                if (tentativa.revisaoDisponivel) {
                    const link = document.createElement("a");
                    link.className = "history-review-link";
                    link.href = `./historico-avaliacoes.html?tentativaId=${tentativa.tentativaId}`;
                    link.textContent = "Revisar respostas";
                    link.setAttribute("aria-label", `Revisar respostas de ${tentativa.trilhaTitulo}, avaliação de ${dateFormatter.format(new Date(tentativa.concluidoEm))}`);
                    link.append(criarIconeTrilha("seta"));
                    actions.append(link);
                }
                else {
                    const note = document.createElement("p");
                    note.className = "history-summary-only";
                    note.textContent = "Somente resumo disponível";
                    actions.append(note);
                }
                article.append(icon, details, grade, actions);
                list.append(article);
            }
            const applyFilters = () => {
                let visible = 0;
                list.querySelectorAll(".history-attempt").forEach(card => {
                    const trackMatches = !trackFilter || trackFilter.value === "all" || trackFilter.value === card.dataset.track;
                    const statusMatches = !statusFilter || statusFilter.value === "all" || (statusFilter.value === "approved") === (card.dataset.approved === "true");
                    card.hidden = !trackMatches || !statusMatches;
                    if (!card.hidden)
                        visible++;
                });
                const filtered = (trackFilter === null || trackFilter === void 0 ? void 0 : trackFilter.value) !== "all" || (statusFilter === null || statusFilter === void 0 ? void 0 : statusFilter.value) !== "all";
                message.textContent = historico.length === 0 ? "" : filtered
                    ? `${visible} de ${historico.length} avaliações encontradas. Datas no horário local.`
                    : `${historico.length} ${historico.length === 1 ? "avaliação concluída" : "avaliações concluídas"}. Datas no horário local.`;
                if (empty)
                    empty.hidden = visible > 0;
                if (clear)
                    clear.hidden = historico.length === 0;
                setText("[data-history-empty-title]", historico.length ? "Nenhuma avaliação com estes filtros" : "Nenhuma avaliação concluída");
                setText("[data-history-empty-description]", historico.length ? "Experimente outra trilha ou situação para encontrar seus resultados." : "Ao finalizar uma avaliação de trilha, o resultado aparecerá aqui.");
            };
            trackFilter === null || trackFilter === void 0 ? void 0 : trackFilter.addEventListener("change", applyFilters);
            statusFilter === null || statusFilter === void 0 ? void 0 : statusFilter.addEventListener("change", applyFilters);
            clear === null || clear === void 0 ? void 0 : clear.addEventListener("click", () => { if (trackFilter)
                trackFilter.value = "all"; if (statusFilter)
                statusFilter.value = "all"; applyFilters(); });
            applyFilters();
        }
        catch (error) {
            message.textContent = error instanceof Error ? error.message : "Não foi possível carregar o histórico. Tente novamente.";
        }
    });
}
void carregarHistoricoAvaliacoes();
//# sourceMappingURL=main.js.map