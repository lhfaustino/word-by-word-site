// Story 6.4: public Account deletion. Sign in (email + password, or Google
// through Supabase's implicit redirect), then call the same `delete-account`
// Edge Function as the app. The token lives only in this page's memory.
"use strict";

const copy = {
  en: {
    title: "Delete your Word by Word account",
    intro: "Sign in to permanently delete your account. This cannot be undone.",
    deleted: "Deleted: your sign-in (email or Google link), your account record, and your record at our payment provider (RevenueCat).",
    kept: "Kept: a coded identifier of each device that used the free document, with no link to you, so each device gets one free document only. Also an anonymous record that the account was deleted, so your other devices can remove its data.",
    devices: "Documents are stored only on your devices; each signed-in device removes this account's documents the next time it connects.",
    subscription: "Deleting your account does not cancel a Google Play subscription. Cancel it in Google Play first, or it keeps renewing.",
    openPlay: "Open Google Play subscriptions",
    signInTitle: "Sign in",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    google: "Continue with Google",
    confirmTitle: "Delete this account permanently?",
    account: "Account: ",
    other: "Use another account",
    confirmBody: "Your account is deleted now. This cannot be undone.",
    confirm: "Delete permanently",
    done: "Your account has been deleted.",
    wrong: "That email and password do not match an account.",
    reauth: "For your security, sign in again.",
    failed: "The account could not be deleted. Try again.",
    notConfigured: "This page is not set up yet.",
  },
  pt: {
    title: "Excluir sua conta do Word by Word",
    intro: "Entre para excluir sua conta de forma permanente. Não é possível desfazer.",
    deleted: "Serão excluídos: seu login (e-mail ou vínculo com o Google), o registro da sua conta e seu cadastro no nosso provedor de pagamentos (RevenueCat).",
    kept: "Guardamos: um identificador codificado de cada dispositivo que usou o documento grátis, sem nenhum vínculo com você, para que cada dispositivo tenha só um documento grátis. Também um registro anônimo de que a conta foi excluída, para que seus outros dispositivos apaguem os dados dela.",
    devices: "Os documentos ficam só nos seus dispositivos; cada dispositivo conectado remove os documentos desta conta na próxima vez que se conectar.",
    subscription: "Excluir a conta não cancela uma assinatura do Google Play. Cancele-a no Google Play antes, ou ela continuará sendo renovada.",
    openPlay: "Abrir assinaturas do Google Play",
    signInTitle: "Entrar",
    email: "E-mail",
    password: "Senha",
    signIn: "Entrar",
    google: "Continuar com Google",
    confirmTitle: "Excluir esta conta para sempre?",
    account: "Conta: ",
    other: "Usar outra conta",
    confirmBody: "Sua conta será excluída agora. Não é possível desfazer.",
    confirm: "Excluir para sempre",
    done: "Sua conta foi excluída.",
    wrong: "Esse e-mail e essa senha não correspondem a uma conta.",
    reauth: "Por segurança, entre de novo.",
    failed: "Não foi possível excluir a conta. Tente novamente.",
    notConfigured: "Esta página ainda não foi configurada.",
  },
  es: {
    title: "Eliminar tu cuenta de Word by Word",
    intro: "Inicia sesión para eliminar tu cuenta de forma permanente. No se puede deshacer.",
    deleted: "Se eliminarán: tu inicio de sesión (correo o vínculo con Google), el registro de tu cuenta y tu registro en nuestro proveedor de pagos (RevenueCat).",
    kept: "Guardamos: un identificador codificado de cada dispositivo que usó el documento gratis, sin ningún vínculo contigo, para que cada dispositivo tenga solo un documento gratis. También un registro anónimo de que la cuenta se eliminó, para que tus otros dispositivos borren sus datos.",
    devices: "Los documentos se guardan solo en tus dispositivos; cada dispositivo conectado elimina los documentos de esta cuenta la próxima vez que se conecte.",
    subscription: "Eliminar la cuenta no cancela una suscripción de Google Play. Cancélala antes en Google Play, o se seguirá renovando.",
    openPlay: "Abrir suscripciones de Google Play",
    signInTitle: "Iniciar sesión",
    email: "Correo electrónico",
    password: "Contraseña",
    signIn: "Iniciar sesión",
    google: "Continuar con Google",
    confirmTitle: "¿Eliminar esta cuenta para siempre?",
    account: "Cuenta: ",
    other: "Usar otra cuenta",
    confirmBody: "Tu cuenta se eliminará ahora. No se puede deshacer.",
    confirm: "Eliminar para siempre",
    done: "Tu cuenta se ha eliminado.",
    wrong: "Ese correo y esa contraseña no coinciden con ninguna cuenta.",
    reauth: "Por seguridad, vuelve a iniciar sesión.",
    failed: "No se pudo eliminar la cuenta. Inténtalo de nuevo.",
    notConfigured: "Esta página aún no está configurada.",
  },
};

const lang = (navigator.languages || [navigator.language || "en"])
  .map((l) => l.slice(0, 2).toLowerCase())
  .find((l) => l in copy) || "en";
const t = copy[lang];
const config = window.WBW_CONFIG || {};
const $ = (id) => document.getElementById(id);
let token = null;

document.documentElement.lang = lang;
document.title = t.title;
for (const el of document.querySelectorAll("[data-t]")) {
  el.textContent = t[el.dataset.t];
}

function show(section) {
  for (const id of ["signin", "confirm", "done"]) $(id).hidden = id !== section;
}

function status(text) {
  $("status").textContent = text || "";
}

async function signInWithPassword(event) {
  event.preventDefault();
  status("");
  try {
    const response = await fetch(
      `${config.supabaseUrl}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: { apikey: config.anonKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email: $("email").value.trim(), password: $("password").value }),
      },
    );
    $("password").value = "";
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return status(body.error_code === "invalid_credentials" ? t.wrong : t.failed);
    }
    await confirmFor((await response.json()).access_token);
  } catch {
    status(t.failed);
  }
}

function signInWithGoogle() {
  // Implicit flow: Supabase returns to this page with #access_token=….
  const back = location.origin + location.pathname;
  location.href = `${config.supabaseUrl}/auth/v1/authorize?provider=google` +
    `&redirect_to=${encodeURIComponent(back)}`;
}

// The confirm step names the account, so the right one is deleted.
async function confirmFor(newToken) {
  token = newToken;
  $("who").textContent = "";
  $("delete").disabled = true;
  show("confirm");
  try {
    const response = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
      headers: { apikey: config.anonKey, Authorization: `Bearer ${token}` },
    });
    if (response.status === 401 || response.status === 403) {
      token = null;
      show("signin");
      return status(t.reauth);
    }
    if (!response.ok) return status(t.failed);
    const user = await response.json();
    $("who").textContent = t.account + (user.email ?? "");
    $("delete").disabled = false;
  } catch {
    status(t.failed);
  }
}

function useAnotherAccount() {
  token = null;
  status("");
  show("signin");
}

async function deleteAccount() {
  status("");
  $("delete").disabled = true;
  try {
    const response = await fetch(`${config.supabaseUrl}/functions/v1/delete-account`, {
      method: "POST",
      headers: { apikey: config.anonKey, Authorization: `Bearer ${token}` },
    });
    if (response.ok) {
      token = null;
      return show("done");
    }
    if (response.status === 401) {
      token = null;
      show("signin");
      return status(t.reauth);
    }
    status(t.failed);
  } catch {
    status(t.failed);
  } finally {
    $("delete").disabled = false;
  }
}

if (!config.supabaseUrl || !config.anonKey) {
  status(t.notConfigured);
} else {
  const fragment = new URLSearchParams(location.hash.slice(1));
  // Keep the token out of the address bar and history.
  if (location.hash) history.replaceState(null, "", location.pathname);
  const fromGoogle = fragment.get("access_token");
  if (fromGoogle) confirmFor(fromGoogle);
  else show("signin");
  if (fragment.get("error")) status(t.failed);
  $("email-form").addEventListener("submit", signInWithPassword);
  $("google").addEventListener("click", signInWithGoogle);
  $("delete").addEventListener("click", deleteAccount);
  $("other").addEventListener("click", useAnotherAccount);
}
