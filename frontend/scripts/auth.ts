const authForm =
    document.querySelector<HTMLFormElement>("[data-auth-form]");

authForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = authForm.querySelector<HTMLElement>(".form-message");
    const button = authForm.querySelector<HTMLButtonElement>(
        "button[type='submit']"
    );

    if (!message || !button) return;

    message.textContent = "";
    message.classList.remove("error");

    const formData = new FormData(authForm);
    const isRegister = authForm.dataset.authForm === "register";

    const email = String(formData.get("email") ?? "");
    const senha = String(formData.get("password") ?? "");

    if (isRegister) {
        const confirmation = String(
            formData.get("confirm-password") ?? ""
        );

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
            nome: String(formData.get("name") ?? ""),
            email,
            senha
        }
        : { email, senha };

    button.disabled = true;
    message.textContent = "Aguarde...";

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            const validationErrors = data?.errors
                ? Object.values(data.errors).flat().join(" ")
                : "";

            throw new Error(
                data?.mensagem ||
                validationErrors ||
                "Não foi possível concluir. Tente novamente."
            );
        }

        if (isRegister) {
            // O cadastro cria a conta; o login cria a sessão.
            window.location.href = "./login.html";
        } else {
            window.location.replace("./index.html");
        }
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "Não foi possível conectar à API.";

        message.classList.add("error");
    } finally {
        button.disabled = false;
    }
});
