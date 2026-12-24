// src/components/mobile-menu.js — menu mobile plein écran (Navbar, tablette et mobile).
//
// STRUCTURE (déjà posée dans le composant Navbar de Webflow) :
//   [data-menu-open]    bouton « Menu » (aria-controls = id du panneau)
//   [data-menu-panel]   panneau .navbar_mobile, reçoit la classe .is-open
//     [data-menu-close] bouton « Close »
//
// Comportement : Échap ferme et rend le focus au bouton, le focus reste dans
// le panneau (Tab / Maj+Tab), la page ne défile plus pendant l'ouverture, un
// clic sur un lien ferme le panneau.

import { getLenis } from "../core/core.js";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const DESKTOP_QUERY = window.matchMedia("(min-width: 992px)");

export function initMobileMenu(root = document) {
  const openBtn = root.querySelector("[data-menu-open]");
  const panel = root.querySelector("[data-menu-panel]");
  if (!openBtn || !panel) return;

  const closeBtn = panel.querySelector("[data-menu-close]");

  // Le panneau est masqué : on le retire aussi des lecteurs d'écran
  panel.setAttribute("aria-hidden", "true");
  openBtn.setAttribute("aria-expanded", "false");

  function isOpen() {
    return panel.classList.contains("is-open");
  }

  function open() {
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    openBtn.setAttribute("aria-expanded", "true");
    document.documentElement.style.overflow = "hidden";
    getLenis()?.stop();
    (closeBtn || panel.querySelector(FOCUSABLE))?.focus();
  }

  function close({ restoreFocus = true } = {}) {
    if (!isOpen()) return;
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    openBtn.setAttribute("aria-expanded", "false");
    document.documentElement.style.overflow = "";
    getLenis()?.start();
    if (restoreFocus) openBtn.focus();
  }

  // Les boutons sont des liens href="#" dans Webflow : on leur donne le rôle
  // et le clavier d'un vrai bouton (Espace), sans saut en haut de page
  [openBtn, closeBtn].forEach((btn) => {
    if (!btn || btn.tagName !== "A") return;
    btn.setAttribute("role", "button");
    btn.addEventListener("keydown", (e) => {
      if (e.key === " ") {
        e.preventDefault();
        btn.click();
      }
    });
  });

  openBtn.addEventListener("click", (e) => {
    e.preventDefault();
    open();
  });
  closeBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    close();
  });

  // Un lien du panneau ferme le menu (ancres de la même page comprises)
  panel.addEventListener("click", (e) => {
    if (e.target.closest("a[href]")) close({ restoreFocus: false });
  });

  // Échap + piège à focus
  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  // Passage en desktop : le panneau n'a plus lieu d'être
  DESKTOP_QUERY.addEventListener("change", (e) => {
    if (e.matches) close({ restoreFocus: false });
  });
}
