// src/content/legal-toc.js — sommaire des pages légales (liens posés dans Webflow).
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-legal-toc]          nav du sommaire
//     a[href="#section-N"]    un lien par section (la section porte l'id)
//
// Le lien de la section en cours de lecture reçoit .is-active et aria-current.

import { watchSections } from "../utils/scroll-spy.js";

export function initLegalToc(root = document) {
  root.querySelectorAll("[data-legal-toc]").forEach((toc) => {
    const pairs = [...toc.querySelectorAll('a[href^="#"]')]
      .map((link) => {
        let target = null;
        try {
          target = document.querySelector(link.getAttribute("href"));
        } catch (e) {
          target = null;
        }
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    watchSections(
      pairs.map((p) => p.link),
      pairs.map((p) => p.target)
    );
  });
}
