// Supabase Site URL (implicit flow). Email links land here with
// #access_token=…&type=signup|recovery|email_change, or #error=….
// Signup / email change: say it worked. Recovery: set a new password with
// the recovery token. The token lives only in this page's memory.
"use strict";

const copy = {
  en: {
    title: "Word by Word",
    confirmedTitle: "Email confirmed",
    confirmed: "Your email is confirmed. Go back to the Word by Word app and sign in.",
    resetTitle: "Choose a new password",
    resetIntro: "Enter a new password for your Word by Word account.",
    newPassword: "New password (at least 8 characters)",
    repeatPassword: "Repeat the new password",
    save: "Save password",
    mismatch: "The passwords do not match.",
    tooShort: "Use at least 8 characters.",
    weak: "This password is too weak or too common. Choose another one.",
    same: "Choose a password different from the old one.",
    changedTitle: "Password changed",
    changed: "Your password is changed. Go back to the Word by Word app and sign in with it.",
    expiredTitle: "This link no longer works",
    expired: "The link has expired or was already used. In the Word by Word app, ask for a new email.",
    nothing: "Open this page from the link in a Word by Word email.",
    failed: "Something went wrong. Nothing changed. Try again.",
    notConfigured: "This page is not set up yet.",
  },
  pt: {
    title: "Word by Word",
    confirmedTitle: "E-mail confirmado",
    confirmed: "Seu e-mail foi confirmado. Volte ao app Word by Word e entre.",
    resetTitle: "Escolha uma nova senha",
    resetIntro: "Digite uma nova senha para sua conta do Word by Word.",
    newPassword: "Nova senha (pelo menos 8 caracteres)",
    repeatPassword: "Repita a nova senha",
    save: "Salvar senha",
    mismatch: "As senhas não são iguais.",
    tooShort: "Use pelo menos 8 caracteres.",
    weak: "Essa senha é fraca ou comum demais. Escolha outra.",
    same: "Escolha uma senha diferente da anterior.",
    changedTitle: "Senha alterada",
    changed: "Sua senha foi alterada. Volte ao app Word by Word e entre com ela.",
    expiredTitle: "Este link não funciona mais",
    expired: "O link expirou ou já foi usado. No app Word by Word, peça um novo e-mail.",
    nothing: "Abra esta página pelo link de um e-mail do Word by Word.",
    failed: "Algo deu errado. Nada foi alterado. Tente novamente.",
    notConfigured: "Esta página ainda não foi configurada.",
  },
  es: {
    title: "Word by Word",
    confirmedTitle: "Correo confirmado",
    confirmed: "Tu correo está confirmado. Vuelve a la app Word by Word e inicia sesión.",
    resetTitle: "Elige una nueva contraseña",
    resetIntro: "Escribe una nueva contraseña para tu cuenta de Word by Word.",
    newPassword: "Nueva contraseña (al menos 8 caracteres)",
    repeatPassword: "Repite la nueva contraseña",
    save: "Guardar contraseña",
    mismatch: "Las contraseñas no coinciden.",
    tooShort: "Usa al menos 8 caracteres.",
    weak: "Esta contraseña es demasiado débil o común. Elige otra.",
    same: "Elige una contraseña distinta de la anterior.",
    changedTitle: "Contraseña cambiada",
    changed: "Tu contraseña se cambió. Vuelve a la app Word by Word e inicia sesión con ella.",
    expiredTitle: "Este enlace ya no funciona",
    expired: "El enlace caducó o ya se usó. En la app Word by Word, pide un nuevo correo.",
    nothing: "Abre esta página desde el enlace de un correo de Word by Word.",
    failed: "Algo salió mal. No se cambió nada. Inténtalo de nuevo.",
    notConfigured: "Esta página aún no está configurada.",
  },
};

const lang = (navigator.languages || [navigator.language || "en"])
  .map((l) => l.slice(0, 2).toLowerCase())
  .find((l) => l in copy) || "en";
const t = copy[lang];
const config = window.WBW_CONFIG || {};
const $ = (id) => document.getElementById(id);

document.documentElement.lang = lang;
for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];

function show(title, message) {
  $("title").textContent = title;
  document.title = title === t.title ? title : `${title} · Word by Word`;
  $("message").textContent = message;
}

function status(text) {
  $("status").textContent = text || "";
}

// Supabase may send the result in the fragment (implicit) or, for errors, the query.
const params = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
// Keep the token out of the address bar and history.
if (location.hash || location.search) history.replaceState(null, "", location.pathname);
const token = params.get("access_token");
const type = params.get("type");

async function savePassword(event) {
  event.preventDefault();
  status("");
  const password = $("password").value;
  if (password.length < 8) return status(t.tooShort);
  if (password !== $("repeat").value) return status(t.mismatch);
  const button = event.submitter || $("reset").querySelector("button");
  button.disabled = true;
  try {
    const response = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password }),
    });
    if (response.ok) {
      $("reset").hidden = true;
      $("password").value = $("repeat").value = "";
      return show(t.changedTitle, t.changed);
    }
    const body = await response.json().catch(() => ({}));
    if (response.status === 401 || body.error_code === "bad_jwt" || body.error_code === "session_not_found") {
      $("reset").hidden = true;
      return show(t.expiredTitle, t.expired);
    }
    status(body.error_code === "weak_password" ? t.weak
      : body.error_code === "same_password" ? t.same
      : t.failed);
  } catch {
    status(t.failed);
  } finally {
    button.disabled = false;
  }
}

if (params.get("error") || params.get("error_code")) {
  show(t.expiredTitle, t.expired);
} else if (token && type === "recovery") {
  if (!config.supabaseUrl || !config.anonKey) {
    show(t.title, t.notConfigured);
  } else {
    show(t.resetTitle, t.resetIntro);
    $("reset").hidden = false;
    $("reset").addEventListener("submit", savePassword);
  }
} else if (token) {
  // signup, invite, magiclink, email_change: the link itself did the work.
  show(t.confirmedTitle, t.confirmed);
} else {
  show(t.title, t.nothing);
}
