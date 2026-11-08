(() => {
    const paginaAula = document.querySelector("[data-lesson-page][data-lesson-id]");
    const idPagina = Number(paginaAula?.dataset.lessonId);
    if (!Number.isInteger(idPagina) || idPagina <= 0 || document.getElementById("tutor-painel")) return;

    if (!document.querySelector('link[href^="/styles/tutor.css"]')) {
        const estilo = document.createElement("link");
        estilo.rel = "stylesheet";
        estilo.href = "/styles/tutor.css?v=5";
        document.head.append(estilo);
    }

    // HTML fixo compartilhado; perguntas e respostas continuam usando textContent.
    const estrutura = document.createElement("template");
    estrutura.innerHTML = `
<button id="tutor-abrir" class="tutor-launcher" type="button" aria-controls="tutor-painel" aria-expanded="false">
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="7" width="14" height="13" rx="4"/><path d="M12 7V3m-2 0h4M5 12H3v4h2m14-4h2v4h-2M9 12v2m6-2v2m-6 3h6"/></svg>
    Perguntar ao tutor
</button>
<aside id="tutor-painel" class="lesson-tutor tutor-panel" role="dialog" aria-labelledby="tutor-title" hidden>
    <header class="tutor-panel-header">
        <div class="tutor-panel-heading">
            <span class="tutor-header-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><rect x="5" y="7" width="14" height="13" rx="4"/><path d="M12 7V3m-2 0h4M5 12H3v4h2m14-4h2v4h-2M9 12v2m6-2v2m-6 3h6"/></svg></span>
            <div><span class="tutor-eyebrow">APOIO AO APRENDIZADO</span><h2 id="tutor-title">Tutor FinPath</h2></div>
        </div>
        <button id="tutor-fechar" class="tutor-close" type="button" aria-label="Fechar tutor"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    </header>
    <div class="tutor-panel-body">
    <form id="tutor-form">
        <label for="tutor-pergunta">Sua pergunta</label>
        <textarea
            id="tutor-pergunta"
            name="pergunta"
            rows="4"
            minlength="3"
            maxlength="1000"
            placeholder="Ex.: pode explicar esse conceito de forma simples?"
            required
            aria-describedby="tutor-help"
        ></textarea>
        <div class="tutor-form-footer">
            <span id="tutor-help">Até 1.000 caracteres. Cada pergunta é independente.</span>
            <button id="tutor-enviar" class="primary-button" type="submit">Enviar pergunta</button>
        </div>
    </form>

    <p id="tutor-status" role="status" aria-live="polite"></p>
    <div id="tutor-resultado" hidden>
        <h3>Explicação da IA</h3>
        <p class="tutor-ai-notice">A IA pode cometer erros. Confira as informações no material de estudo.</p>
        <div id="tutor-resposta"></div>
    </div>
    </div>
</aside>
    `;
    document.body.append(estrutura.content);
    const form = document.getElementById("tutor-form");
    if (!form) return;

    const pergunta = document.getElementById("tutor-pergunta");
    const enviar = document.getElementById("tutor-enviar");
    const status = document.getElementById("tutor-status");
    const resultado = document.getElementById("tutor-resultado");
    const resposta = document.getElementById("tutor-resposta");
    const painel = document.getElementById("tutor-painel");
    const abrir = document.getElementById("tutor-abrir");
    const fechar = document.getElementById("tutor-fechar");
    const mobile = window.matchMedia("(max-width: 800px)");
    let focoAnterior;
    const inertes = new Map();
    if (painel && abrir && fechar) {
        function atualizarModal() {
            for (const [elemento, anterior] of inertes) elemento.inert = anterior;
            inertes.clear();
            const modal = !painel.hidden && mobile.matches;
            painel.setAttribute("aria-modal", String(modal));
            document.body.classList.toggle("tutor-mobile-open", modal);
            if (modal) {
                for (const elemento of document.body.children) {
                    if (elemento === painel || elemento === abrir || elemento.tagName === "SCRIPT") continue;
                    inertes.set(elemento, elemento.inert);
                    elemento.inert = true;
                }
                if (!painel.contains(document.activeElement)) fechar.focus();
            }
        }
        abrir.addEventListener("click", () => {
            focoAnterior = document.activeElement;
            painel.hidden = false;
            abrir.hidden = true;
            abrir.setAttribute("aria-expanded", "true");
            document.body.classList.add("tutor-panel-open");
            atualizarModal();
            fechar.focus();
        });
        function fecharPainel() {
            painel.hidden = true;
            abrir.hidden = false;
            abrir.setAttribute("aria-expanded", "false");
            document.body.classList.remove("tutor-panel-open");
            atualizarModal();
            (focoAnterior?.isConnected ? focoAnterior : abrir).focus();
        }
        fechar.addEventListener("click", fecharPainel);
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !painel.hidden) {
                event.preventDefault();
                fecharPainel();
            }
        });
        mobile.addEventListener("change", atualizarModal);
        painel.addEventListener("keydown", event => {
            if (event.key === "Escape") { event.preventDefault(); fecharPainel(); }
            if (event.key !== "Tab" || !mobile.matches) return;
            const elementos = [...painel.querySelectorAll("button, textarea, a[href], summary, [tabindex='0']")]
                .filter(el => !el.disabled && el.getClientRects().length);
            const primeiro = elementos[0];
            const ultimo = elementos.at(-1);
            if (event.shiftKey && document.activeElement === primeiro) {
                event.preventDefault(); ultimo?.focus();
            } else if (!event.shiftKey && document.activeElement === ultimo) {
                event.preventDefault(); primeiro?.focus();
            }
        });

    }
    const aulaId = idPagina;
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

    function mostrarResposta(dados) {
        resposta.replaceChildren();
        const explicacao = document.createElement("div");
        explicacao.className = "tutor-explanation";
        for (const paragrafo of dados.resposta.split(/\n\s*\n/).filter(p => p.trim())) {
            const texto = document.createElement("p");
            texto.textContent = paragrafo.trim();
            explicacao.append(texto);
        }
        resposta.append(explicacao);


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
        fontes.hidden = true;
        enviar.textContent = "Consultando…";
        status.textContent = "Preparando sua pergunta...";

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 165000);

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
            mostrarResposta(dados);
            const referenciasVisiveis = Array.isArray(dados.referencias)
                ? dados.referencias.filter(referencia => {
                    try { return new URL(referencia.url).protocol === "https:"; }
                    catch { return false; }
                })
                : [];
            if (referenciasVisiveis.length) {
                const titulo = document.createElement("summary");
                titulo.textContent = "Referências consultadas";
                const lista = document.createElement("ul");
                for (const referencia of referenciasVisiveis) {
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
                fontes.hidden = false;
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
