/**
 * Formulaire de contact (Formspree)
 * Validation personnalisée + notifications flottantes accessibles.
 */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const form = document.getElementById("contact-form");
  if (!form) return;

  const submitBtn = document.getElementById("contact-submit-btn");
  const submitText = document.getElementById("contact-submit-text");
  const submitSpinner = document.getElementById("contact-submit-spinner");
  const successAlert = document.getElementById("contact-success-alert");
  const errorAlert = document.getElementById("contact-error-alert");
  const emailInput = document.getElementById("email");
  const prestationInput = document.getElementById("prestation");
  const messageInput = document.getElementById("message");

  const status = document.getElementById("contact-send-status");
  let popupTimer = null;
  let sending = false;
  let confirmed = false;

  function setStatus(text, kind) {
    if (!status) return;
    status.textContent = text;
    status.dataset.state = kind;
    status.hidden = !text;
  }

  // Désactive les bulles natives du navigateur afin d'utiliser une validation cohérente avec le site.
  form.noValidate = true;

  // Les anciennes alertes intégrées restent masquées : la notification flottante les remplace.
  successAlert?.classList.add("hidden");
  errorAlert?.classList.add("hidden");

  const popup = createPopup();

  function createPopup() {
    const root = document.createElement("div");
    root.className = "form-popup";
    root.setAttribute("aria-hidden", "true");

    const icon = document.createElement("span");
    icon.className = "form-popup__icon";
    icon.setAttribute("aria-hidden", "true");

    const content = document.createElement("div");
    content.className = "form-popup__content";

    const title = document.createElement("p");
    title.className = "form-popup__title";

    const message = document.createElement("div");
    message.className = "form-popup__message";

    const close = document.createElement("button");
    close.type = "button";
    close.className = "form-popup__close";
    close.setAttribute("aria-label", "Fermer la notification");
    close.textContent = "×";
    close.addEventListener("click", hidePopup);

    content.append(title, message);
    root.append(icon, content, close);
    document.body.appendChild(root);

    return { root, icon, title, message };
  }

  function showPopup(type, title, messages, duration) {
    window.clearTimeout(popupTimer);

    popup.root.classList.remove("form-popup--success", "form-popup--error", "is-visible");
    popup.root.classList.add(type === "success" ? "form-popup--success" : "form-popup--error");
    popup.root.setAttribute("role", type === "success" ? "status" : "alert");
    popup.root.setAttribute("aria-live", type === "success" ? "polite" : "assertive");
    popup.root.setAttribute("aria-hidden", "false");

    popup.icon.textContent = type === "success" ? "✓" : "!";
    popup.title.textContent = title;
    popup.message.replaceChildren();

    if (messages.length === 1) {
      const paragraph = document.createElement("p");
      paragraph.textContent = messages[0];
      popup.message.appendChild(paragraph);
    } else {
      const intro = document.createElement("p");
      intro.textContent = "Merci de compléter :";

      const list = document.createElement("ul");
      messages.forEach(function (text) {
        const item = document.createElement("li");
        item.textContent = text;
        list.appendChild(item);
      });

      popup.message.append(intro, list);
    }

    // Deux frames garantissent que la transition d'entrée est toujours jouée.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        popup.root.classList.add("is-visible");
      });
    });

    popupTimer = window.setTimeout(hidePopup, duration);
  }

  function hidePopup() {
    window.clearTimeout(popupTimer);
    popup.root.classList.remove("is-visible");
    popup.root.setAttribute("aria-hidden", "true");
  }

  function clearInvalidState(field) {
    if (!field) return;
    field.removeAttribute("aria-invalid");
  }

  function markInvalid(field) {
    if (!field) return;
    field.setAttribute("aria-invalid", "true");
  }

  function clearAllInvalidStates() {
    [emailInput, prestationInput, messageInput].forEach(clearInvalidState);
  }

  function validateForm() {
    clearAllInvalidStates();

    const missing = [];
    let firstInvalid = null;

    const registerError = function (field, label) {
      markInvalid(field);
      missing.push(label);
      if (!firstInvalid) firstInvalid = field;
    };

    if (!emailInput || !emailInput.value.trim()) {
      registerError(emailInput, "Votre adresse e-mail");
    } else if (!emailInput.validity.valid) {
      registerError(emailInput, "Une adresse e-mail valide");
    }

    if (!prestationInput || !prestationInput.value) {
      registerError(prestationInput, "Le type d’accompagnement souhaité");
    }

    if (!messageInput || !messageInput.value.trim()) {
      registerError(messageInput, "Votre message");
    }

    return { valid: missing.length === 0, missing, firstInvalid };
  }

  function setLoading(loading) {
    if (!submitBtn || !submitText || !submitSpinner) return;

    submitBtn.disabled = loading;
    submitBtn.setAttribute("aria-busy", String(loading));
    submitText.classList.toggle("is-hidden", loading);
    submitSpinner.classList.toggle("is-visible", loading);
  }

  async function submitForm(event) {
    event.preventDefault();
    if (sending || confirmed) return;
    hidePopup();
    successAlert?.classList.add("hidden");
    errorAlert?.classList.add("hidden");
    setStatus("", "");
    const validation = validateForm();
    if (!validation.valid) {
      showPopup("error", "Informations à vérifier", validation.missing, 6500);
      validation.firstInvalid?.focus();
      return;
    }
    if (messageInput.value.length > 10000) {
      markInvalid(messageInput);
      showPopup("error", "Message trop long", ["Limitez votre message à 10 000 caractères."], 6500);
      messageInput.focus();
      return;
    }
    const body = new FormData(form);
    if (body.get("_gotcha")) {
      setStatus("Le formulaire n’a pas pu être envoyé. Vérifiez les champs.", "error");
      return;
    }
    const endpoint = new URL(form.action);
    if (endpoint.origin !== "https://formspree.io" || endpoint.pathname !== "/f/xrpkzewr" || endpoint.search || endpoint.hash) {
      setStatus("Le service de contact est indisponible.", "error");
      errorAlert?.classList.remove("hidden");
      return;
    }
    sending = true;
    setLoading(true);
    setStatus("Transmission de votre message…", "pending");
    const controls = Array.from(form.elements).filter(el => el !== submitBtn && !el.disabled && ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName));
    controls.forEach(el => { el.disabled = true; });
    const controller = new AbortController();
    let timer;
    try {
      const request = async () => {
        const response = await fetch(endpoint.href, {
          method: "POST",
          headers: { "Accept": "application/json" },
          body, credentials: "omit", signal: controller.signal, redirect: "error",
          referrerPolicy: "strict-origin-when-cross-origin"
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
        let result;
        try { result = await response.json(); } catch (_) { throw new Error("Réponse non JSON"); }
        if (!result || typeof result !== "object" || result.ok === false || result.error || result.errors?.length || result.success === false) throw new Error("Refus du relais");
      };
      await Promise.race([request(), new Promise((_, reject) => {
        timer = window.setTimeout(() => { reject(new Error("Timeout")); controller.abort(); }, 15000);
      })]);
      confirmed = true;
      // Ne comptabiliser que l’acceptation explicite du relais, jamais un clic ou une URL.
      window.dispatchEvent(new Event("philosophal:contact-confirmed"));
      setStatus("Votre demande a bien été enregistrée. Merci !", "success");
      if (submitText) submitText.textContent = "Message transmis";
    } catch (error) {
      // Ne journaliser ni le contenu du formulaire ni la réponse brute du relais.
      const reason = error?.message === "Timeout" ? "délai dépassé" : error?.message === "Refus du relais" ? "refus du relais" : /^HTTP \d{3}$/.test(error?.message || "") ? error.message : error?.message === "Réponse non JSON" ? "réponse non JSON" : "erreur réseau ou CORS";
      console.warn("[Philosophal contact] " + reason);
      const message = reason === "HTTP 429" ? "Le service de contact a atteint sa limite d’envoi. Réessayez plus tard ou contactez-moi par e-mail." : reason === "refus du relais" || /^HTTP 4\d\d$/.test(reason) ? "Le service n’a pas accepté votre demande. Votre message est conservé. Vous pouvez me contacter par e-mail." : "Envoi non confirmé. Votre message est conservé. Il a peut-être déjà été transmis ; évitez de le renvoyer immédiatement.";
      setStatus(message, "error");
      errorAlert?.classList.remove("hidden");
      if (submitText) submitText.textContent = "Réessayer";
    } finally {
      window.clearTimeout(timer);
      sending = false;
      controls.forEach(el => { el.disabled = false; });
      setLoading(false);
      if (confirmed && submitBtn) submitBtn.disabled = true;
    }
  }
  form.addEventListener("submit", submitForm);
  // Une modification volontaire après succès permet une nouvelle demande.
  function allowNewMessage() {
    if (!confirmed) return;
    confirmed = false;
    setLoading(false);
    if (submitText) submitText.textContent = "Envoyer le message";
    setStatus("", "");
  }
  form.addEventListener("input", allowNewMessage);
  form.addEventListener("change", allowNewMessage);
  const url = new URL(window.location.href);
  if (url.searchParams.get("contact") === "envoye") {
    url.searchParams.delete("contact");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    setStatus("Si vous avez envoyé une demande, vérifiez la confirmation du service de messagerie.", "");
  }
  emailInput?.addEventListener("input", () => clearInvalidState(emailInput));

  prestationInput?.addEventListener("change", function () {
    clearInvalidState(prestationInput);
  });

  messageInput?.addEventListener("input", function () {
    clearInvalidState(messageInput);
  });
});
