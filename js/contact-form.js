/**
 * Formulaire de contact (FormSubmit)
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

  let popupTimer = null;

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

  function submitForm(event) {
    hidePopup();
    const validation = validateForm();
    if (!validation.valid) {
      event.preventDefault();
      showPopup("error", "Informations à vérifier", validation.missing, 6500);
      validation.firstInvalid?.focus();
      return;
    }
    if (messageInput.value.length > 10000) {
      event.preventDefault();
      markInvalid(messageInput);
      showPopup("error", "Message trop long", ["Limitez votre message à 10 000 caractères."], 6500);
      messageInput.focus();
      return;
    }
    // Le navigateur envoie directement les champs en POST HTTPS au relais.
    // Sa confirmation et son éventuelle vérification anti-spam ne sont pas simulées.
    if (submitBtn.disabled) { event.preventDefault(); return; }
    window.dispatchEvent(new Event("philosophal:contact-submitted"));
    setLoading(true);
  }
  form.addEventListener("submit", submitForm);
  window.addEventListener("pageshow", () => setLoading(false));
  const url = new URL(window.location.href);
  if (url.searchParams.get("contact") === "envoye") {
    url.searchParams.delete("contact");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    try { const pending = Number(sessionStorage.getItem("ph-contact-pending")); sessionStorage.removeItem("ph-contact-pending"); if (pending && Date.now() - pending < 3600000) window.dispatchEvent(new Event("philosophal:contact-confirmed")); } catch {}
    showPopup("success", "Demande transmise", ["Merci pour votre message. Je vous répondrai dans les plus brefs délais."], 7000);
  }
  emailInput?.addEventListener("input", () => clearInvalidState(emailInput));

  prestationInput?.addEventListener("change", function () {
    clearInvalidState(prestationInput);
  });

  messageInput?.addEventListener("input", function () {
    clearInvalidState(messageInput);
  });
});
