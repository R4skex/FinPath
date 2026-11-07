(() => {
    const form = document.getElementById("tutor-form");
    if (!form) return;

    const pergunta = document.getElementById("tutor-pergunta");
    const enviar = document.getElementById("tutor-enviar");
    const status = document.getElementById("tutor-status");
    const resultado = document.getElementById("tutor-resultado");
    const resposta = document.getElementById("tutor-resposta");
    const aulaId = Number(
        document.querySelector("[data-lesson-id]")?.dataset.lessonId
    );
    let enviando = false;
    const fontes = document.createElement("details");
    fontes.className = "tutor-references";
    fontes.setAttribute("aria-label", "Consulta às referências da aula");
    resultado.append(fontes);

    async function lerJson(response) {
        return response.json().catch(() => null);
    }

    function criarFonte(titulo, endereco) {
        let url;
        try { url = new URL(endereco); } catch { url = null; }
        const elemento = document.createElement(url?.protocol === "https:" ? "a" : "span");
        elemento.textContent = titulo.replace(/\s+\.$/, "");
        if (elemento.tagName === "A") {
            elemento.href = url.href;
            elemento.target = "_blank";
            elemento.rel = "noopener noreferrer";
        }
        return elemento;
    }

    function mostrarResposta(texto) {
        resposta.replaceChildren();
        const trechos = texto.split(/\[Trecho \d+\]\s*/).slice(1);
        if (!trechos.length) {
            const mensagem = document.createElement("p");
            mensagem.className = "tutor-empty";
            mensagem.textContent = texto;
            resposta.append(mensagem);
            return;
        }
        for (const trecho of trechos) {
            const fonte = trecho.match(/^Fonte:\s*([^\n]+)\nURL:\s*(https:\/\/[^\s]+)\n([\s\S]*)$/);
            const card = document.createElement("figure");
            card.className = "tutor-excerpt";
            const citacao = document.createElement("blockquote");
            citacao.textContent = (fonte ? fonte[3] : trecho).trim();
            const legenda = document.createElement("figcaption");
            legenda.append(criarFonte(fonte ? fonte[1] : "Material desta aula", fonte?.[2]));
            if (fonte) {
                const orientacao = document.createElement("span");
                orientacao.textContent = "Abrir fonte ↗";
                orientacao.className = "tutor-source-hint";
                legenda.append(orientacao);
            }
            card.append(citacao, legenda);
            resposta.append(card);
        }
        if (texto.includes("[…]")) {
            const nota = document.createElement("p");
            nota.className = "tutor-truncation";
            nota.textContent = "Exibimos citações curtas. Abra a fonte para continuar a leitura.";
            resposta.append(nota);
        }
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (enviando || !form.reportValidity()) return;

        const texto = pergunta.value.trim();
        if (texto.length < 3 || texto.length > 1000) {
            status.textContent = "Escreva uma pergunta de 3 a 1000 caracteres.";
            return;
        }
        if (!Number.isInteger(aulaId) || aulaId <= 0) {
            status.textContent = "Não foi possível identificar esta aula.";
            return;
        }

        enviando = true;
        enviar.disabled = true;
        pergunta.disabled = true;
        form.setAttribute("aria-busy", "true");
        resultado.hidden = true;
        resposta.textContent = "";
        fontes.replaceChildren();
        fontes.open = false;
        enviar.textContent = "Consultando…";
        status.textContent = "Preparando sua pergunta...";

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 75000);

        try {
            const csrfResponse = await fetch("/api/auth/csrf", {
                credentials: "same-origin",
                cache: "no-store",
                signal: controller.signal
            });
            if (csrfResponse.status === 401) {
                throw new Error("Sua sessão expirou. Entre novamente no FinPath.");
            }
            const csrf = await lerJson(csrfResponse);
            if (!csrfResponse.ok || !csrf?.token) {
                throw new Error("Não foi possível validar sua sessão. Atualize a página.");
            }

            status.textContent = "O tutor está preparando a resposta...";
            const response = await fetch("/api/tutor/perguntar", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-TOKEN": csrf.token
                },
                body: JSON.stringify({ aulaId, pergunta: texto }),
                signal: controller.signal
            });
            if (response.status === 401) {
                throw new Error("Sua sessão expirou. Entre novamente no FinPath.");
            }
            if (response.status === 429) {
                throw new Error("Você atingiu o limite de perguntas. Aguarde um minuto.");
            }

            const dados = await lerJson(response);
            if (!response.ok) {
                throw new Error(dados?.mensagem || "Não foi possível consultar o tutor.");
            }
            if (typeof dados?.resposta !== "string" || !dados.resposta.trim()) {
                throw new Error("O tutor retornou uma resposta vazia.");
            }

            // Texto simples impede executar HTML retornado pela IA.
            mostrarResposta(dados.resposta);
            if (Array.isArray(dados.referencias) && dados.referencias.length) {
                const titulo = document.createElement("summary");
                const consultadas = dados.referencias.filter(r => r.status?.startsWith("Consultada")).length;
                titulo.textContent = `Referências consultadas (${consultadas} de ${dados.referencias.length})`;
                const lista = document.createElement("ul");
                for (const referencia of dados.referencias) {
                    const item = document.createElement("li");
                    item.append(criarFonte(referencia.titulo, referencia.url));
                    const situacao = document.createElement("span");
                    situacao.className = "tutor-reference-status";
                    situacao.textContent = referencia.status === "Não consultada: sem link público aprovado."
                        ? "Não disponível para consulta nesta versão."
                        : referencia.status;
                    item.append(situacao);
                    lista.append(item);
                }
                fontes.append(titulo, lista);
            }
            resultado.hidden = false;
            status.textContent = "Resposta recebida.";
        } catch (error) {
            status.textContent = error.name === "AbortError"
                ? "O tempo de espera acabou. Tente novamente."
                : error.message || "Não foi possível conectar ao tutor.";
        } finally {
            clearTimeout(timeout);
            enviando = false;
            enviar.disabled = false;
            enviar.textContent = "Enviar pergunta";
            pergunta.disabled = false;
            form.removeAttribute("aria-busy");
        }
    });
})();
