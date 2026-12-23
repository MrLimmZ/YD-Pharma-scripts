// src/components/cookie-settings.js — bouton « Cookie settings » (page Cookie policy).
//
// STRUCTURE (attribut posé dans Webflow) :
//   [data-cookie-settings]    bouton ou lien qui rouvre les préférences de cookies
//
// Aucun gestionnaire de consentement n'est encore choisi : le clic émet
// l'événement « yd:cookie-settings » sur window. Le futur outil (bannière
// cookies) n'aura qu'à l'écouter pour ouvrir ses préférences.

export function initCookieSettings(root = document) {
  root.querySelectorAll("[data-cookie-settings]").forEach((button) => {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("yd:cookie-settings"));
    });

    // Lien utilisé comme bouton : Espace doit aussi l'activer
    if (button.tagName === "A") {
      button.addEventListener("keydown", (e) => {
        if (e.key === " ") {
          e.preventDefault();
          button.click();
        }
      });
    }
  });
}
