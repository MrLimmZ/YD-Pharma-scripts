// src/components/skip-link.js — lien « Aller au contenu » (accessibilité clavier).
//
// STRUCTURE : rien à poser dans Webflow, le module utilise le <main> de la page.
// Le lien est ajouté en tout début de <body>, caché tant qu'il n'a pas le
// focus : c'est le premier arrêt de la touche Tab. Il saute la navbar et
// donne le focus au <main> (le défilement passe par les ancres de core.js).

import { t } from "../utils/i18n.js";

export function initSkipLink(root = document) {
  const main = root.querySelector("main");
  if (!main || document.querySelector(".skip-link")) return;

  if (!main.id) main.id = "main";
  main.setAttribute("tabindex", "-1");

  const link = document.createElement("a");
  link.className = "skip-link";
  link.href = `#${main.id}`;
  link.textContent = t("skipLink.label");
  document.body.prepend(link);
}
