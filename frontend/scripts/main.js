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
const authForm = document.querySelector("[data-auth-form]");
authForm === null || authForm === void 0 ? void 0 : authForm.addEventListener("submit", (event) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d;
    event.preventDefault();
    const message = authForm.querySelector(".form-message");
    const button = authForm.querySelector("button[type='submit']");
    if (!message || !button)
        return;
    message.textContent = "";
    message.classList.remove("error");
    const formData = new FormData(authForm);
    const isRegister = authForm.dataset.authForm === "register";
    const email = String((_a = formData.get("email")) !== null && _a !== void 0 ? _a : "");
    const senha = String((_b = formData.get("password")) !== null && _b !== void 0 ? _b : "");
    if (isRegister) {
        const confirmation = String((_c = formData.get("confirm-password")) !== null && _c !== void 0 ? _c : "");
        if (senha !== confirmation) {
            message.textContent = "As senhas não coincidem.";
            message.classList.add("error");
            return;
        }
    }
    const endpoint = isRegister
        ? "/api/auth/cadastro"
        : "/api/auth/login";
    const body = isRegister
        ? {
            nome: String((_d = formData.get("name")) !== null && _d !== void 0 ? _d : ""),
            email,
            senha
        }
        : { email, senha };
    button.disabled = true;
    message.textContent = "Aguarde...";
    try {
        const response = yield fetch(endpoint, {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });
        const data = yield response.json().catch(() => null);
        if (!response.ok) {
            const validationErrors = (data === null || data === void 0 ? void 0 : data.errors)
                ? Object.values(data.errors).flat().join(" ")
                : "";
            throw new Error((data === null || data === void 0 ? void 0 : data.mensagem) ||
                validationErrors ||
                "Não foi possível concluir. Tente novamente.");
        }
        if (isRegister) {
            // O cadastro cria a conta; o login cria a sessão.
            window.location.href = "./login.html";
        }
        else {
            window.location.href = "./diagnostico.html";
        }
    }
    catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível conectar à API.";
        message.classList.add("error");
    }
    finally {
        button.disabled = false;
    }
}));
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
        const pathDescription = resultPage.querySelector("[data-path-description]");
        const descriptions = {
            "Iniciante": "Você está construindo sua base financeira. Começar pelos conceitos fundamentais ajudará na sua evolução.",
            "Intermediário": "Você já domina parte dos fundamentos e pode aprofundar os assuntos que ainda precisam de atenção.",
            "Avançado": "Você demonstrou uma base sólida e está preparado para conteúdos financeiros mais aprofundados."
        };
        if (level)
            level.textContent = diagnosticResult.level;
        if (description)
            description.textContent = descriptions[diagnosticResult.level];
        if (percentage)
            percentage.textContent = `${diagnosticResult.percentage}%`;
        if (score)
            score.textContent = `${diagnosticResult.score} de ${diagnosticResult.total} respostas corretas`;
        if (pathDescription) {
            pathDescription.textContent = diagnosticResult.level === "Avançado"
                ? "Revise os fundamentos e prepare-se para avançar aos conteúdos de certificação."
                : "Fortaleça sua organização, planejamento, reserva de emergência e primeiros investimentos.";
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
//# sourceMappingURL=main.js.map