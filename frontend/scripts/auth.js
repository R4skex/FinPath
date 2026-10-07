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
            window.location.replace("./index.html");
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
//# sourceMappingURL=auth.js.map