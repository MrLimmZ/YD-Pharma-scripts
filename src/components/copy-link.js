// src/components/copy-link.js — bouton « Copy link » (partage d'un article).
//
// STRUCTURE (attributs posés dans Webflow) :
//   button[data-copy-link]              bouton
//     [data-copy-link-label]            texte du bouton (aria-live="polite")
//
// Au clic, l'adresse de la page est copiée ; le libellé affiche « Link
// copied » pendant 2 s puis revient à « Copy link ».

import { t } from "../utils/i18n.js";

const RESET_DELAY = 2000; // ms

// Repli pour les navigateurs sans API presse-papiers (ou hors https)
function legacyCopy(text) {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (e) {
    ok = false;
  }
  field.remove();
  return ok;
}

export function initCopyLinks(root = document) {
  root.querySelectorAll("[data-copy-link]").forEach((button) => {
    const label = button.querySelector("[data-copy-link-label]") || button;
    let timer = null;

    button.addEventListener("click", async (e) => {
      e.preventDefault();
      const url = window.location.href.split("#")[0];
      let ok = false;
      try {
        await navigator.clipboard.writeText(url);
        ok = true;
      } catch (err) {
        ok = legacyCopy(url);
      }

      label.textContent = t(ok ? "copyLink.done" : "copyLink.error");
      clearTimeout(timer);
      timer = setTimeout(() => {
        label.textContent = t("copyLink.label");
      }, RESET_DELAY);
    });
  });
}
