"use strict";
const authForm = document.querySelector("[data-auth-form]");
authForm === null || authForm === void 0 ? void 0 : authForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = authForm.querySelector(".form-message");
    if (!message)
        return;
    message.classList.remove("error");
    if (authForm.dataset.authForm === "register") {
        const password = authForm.querySelector("[name='password']");
        const confirmation = authForm.querySelector("[name='confirm-password']");
        if ((password === null || password === void 0 ? void 0 : password.value) !== (confirmation === null || confirmation === void 0 ? void 0 : confirmation.value)) {
            message.textContent = "As senhas não coincidem.";
            message.classList.add("error");
            confirmation === null || confirmation === void 0 ? void 0 : confirmation.focus();
            return;
        }
    }
    window.location.href = "./diagnostico.html";
});
/*
 * DADOS PROVISÓRIOS DO FRONTEND
 * Estas questões existem somente para demonstrar o fluxo enquanto a API não está pronta.
 
 */
const diagnosticQuestions = [
    {
        id: 1,
        topic: "Orçamento pessoal",
        statement: "Qual é a principal finalidade de um orçamento pessoal?",
        alternatives: [
            "Registrar receitas e despesas para planejar o uso do dinheiro",
            "Aumentar automaticamente a renda mensal",
            "Eliminar qualquer tipo de gasto variável",
            "Substituir a necessidade de uma reserva financeira"
        ],
        correctAlternative: 0
    },
    {
        id: 2,
        topic: "Reserva de emergência",
        statement: "Para qual situação a reserva de emergência deve ser utilizada?",
        alternatives: [
            "Compra de um produto em promoção",
            "Despesa inesperada, como perda de renda ou problema de saúde",
            "Investimento especulativo de curto prazo",
            "Pagamento habitual da fatura do cartão"
        ],
        correctAlternative: 1
    },
    {
        id: 3,
        topic: "Juros",
        statement: "O que acontece em uma dívida sujeita a juros compostos quando ela não é paga?",
        alternatives: [
            "Os juros deixam de existir após o primeiro mês",
            "O valor permanece sempre igual",
            "Os juros passam a incidir também sobre os juros acumulados",
            "A dívida é automaticamente parcelada sem custo"
        ],
        correctAlternative: 2
    },
    {
        id: 4,
        topic: "Inflação",
        statement: "Qual é um efeito comum da inflação sobre o dinheiro ao longo do tempo?",
        alternatives: [
            "Aumento garantido dos salários",
            "Redução do poder de compra",
            "Eliminação dos riscos de investimento",
            "Queda obrigatória de todos os preços"
        ],
        correctAlternative: 1
    },
    {
        id: 5,
        topic: "Investimentos",
        statement: "Por que é importante conhecer seu perfil de investidor?",
        alternatives: [
            "Para garantir lucro em qualquer investimento",
            "Para evitar estudar os produtos financeiros",
            "Para escolher investimentos compatíveis com objetivos e tolerância a riscos",
            "Para investir todo o dinheiro em um único produto"
        ],
        correctAlternative: 2
    }
];
const diagnostic = document.querySelector("[data-diagnostic]");
if (diagnostic) {
    const questionForm = diagnostic.querySelector("[data-question-form]");
    const questionText = diagnostic.querySelector("[data-question-text]");
    const answerList = diagnostic.querySelector("[data-answer-list]");
    const counter = diagnostic.querySelector("[data-question-counter]");
    const progress = diagnostic.querySelector("[data-diagnostic-progress]");
    const previousButton = diagnostic.querySelector("[data-previous-question]");
    const nextButton = diagnostic.querySelector("[data-next-question]");
    const message = diagnostic.querySelector("[data-question-message]");
    const answers = new Array(diagnosticQuestions.length);
    let currentQuestion = 0;
    const renderQuestion = () => {
        const question = diagnosticQuestions[currentQuestion];
        if (!questionText || !answerList || !counter || !progress || !previousButton || !nextButton || !message)
            return;
        questionText.textContent = question.statement;
        counter.textContent = `Pergunta ${currentQuestion + 1} de ${diagnosticQuestions.length}`;
        progress.style.width = `${((currentQuestion + 1) / diagnosticQuestions.length) * 100}%`;
        previousButton.disabled = currentQuestion === 0;
        nextButton.textContent = currentQuestion === diagnosticQuestions.length - 1 ? "Ver resultado" : "Próxima pergunta";
        message.textContent = "";
        answerList.innerHTML = question.alternatives.map((alternative, index) => `
            <label class="answer-option">
                <input type="radio" name="answer" value="${index}" ${answers[currentQuestion] === index ? "checked" : ""}>
                <span>${alternative}</span>
            </label>
        `).join("");
    };
    const showResult = () => {
        const score = answers.reduce((total, answer, index) => total + (answer === diagnosticQuestions[index].correctAlternative ? 1 : 0), 0);
        const percentage = Math.round((score / diagnosticQuestions.length) * 100);
        const level = score <= 2 ? "Iniciante" : score <= 4 ? "Intermediário" : "Avançado";
        const diagnosticResult = {
            score,
            total: diagnosticQuestions.length,
            percentage,
            level,
            topics: diagnosticQuestions.map((question, index) => ({
                name: question.topic,
                correct: answers[index] === question.correctAlternative
            }))
        };
        /*
         * ARMAZENAMENTO PROVISÓRIO
         * O sessionStorage é usado somente para enviar o resultado à página seguinte.
         * Futuramente, as respostas serão corrigidas e salvas pela API no SQL Server.
         */
        sessionStorage.setItem("finpathDiagnosticResult", JSON.stringify(diagnosticResult));
        window.location.href = "./resultado.html";
    };
    questionForm === null || questionForm === void 0 ? void 0 : questionForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const selectedAnswer = questionForm.querySelector("input[name='answer']:checked");
        if (!selectedAnswer) {
            if (message)
                message.textContent = "Selecione uma alternativa para continuar.";
            return;
        }
        answers[currentQuestion] = Number(selectedAnswer.value);
        if (currentQuestion === diagnosticQuestions.length - 1) {
            showResult();
            return;
        }
        currentQuestion++;
        renderQuestion();
    });
    previousButton === null || previousButton === void 0 ? void 0 : previousButton.addEventListener("click", () => {
        if (currentQuestion > 0) {
            currentQuestion--;
            renderQuestion();
        }
    });
    renderQuestion();
}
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
//# sourceMappingURL=main.js.map