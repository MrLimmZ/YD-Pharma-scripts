// src/components/collapse.js — accordéons (FAQ, cartes « Why YD Pharma », « What we offer »).
//
// STRUCTURE (attributs à poser dans Webflow) :
//   [data-collapse-group]         (optionnel) une seule carte ouverte à la fois
//     [data-collapse]             conteneur, reçoit la classe .is-open
//       [data-collapse-trigger]   bouton qui ouvre / ferme (button, ou div role="button" tabindex="0")
//       [data-collapse-content]   contenu masqué (le CSS gère l'ouverture, un seul enfant direct)
//       [data-collapse-state]     (optionnel) éléments qui reçoivent aussi .is-open
//                                 (image, voile, pastille… stylés par un combo is-open)
//
// La classe is-open posée dans Webflow au chargement est respectée.
// Les photos des cartes fermées sont décodées à l'avance (img.decode) : à
// l'ouverture, rien à préparer, le fondu est fluide (voir aussi _collapse.scss).
// Liste CMS (tous les items identiques) : data-collapse-open-first sur le
// groupe ouvre le premier item au chargement.

function setOpen(el, isOpen) {
  el.classList.toggle("is-open", isOpen);
  el.querySelectorAll("[data-collapse-state]").forEach((s) => s.classList.toggle("is-open", isOpen));
  el.querySelector("[data-collapse-trigger]")?.setAttribute("aria-expanded", String(isOpen));
}

let uid = 0;

export function initCollapses(root = document) {
  root.querySelectorAll("[data-collapse-group][data-collapse-open-first]").forEach((group) => {
    group.querySelector("[data-collapse]")?.classList.add("is-open");
  });

  root.querySelectorAll("[data-collapse]").forEach((el) => {
    const trigger = el.querySelector("[data-collapse-trigger]");
    const content = el.querySelector("[data-collapse-content]");
    if (!trigger || !content) return;

    // Relie le déclencheur à son contenu pour les lecteurs d'écran
    if (!content.id) content.id = `collapse-content-${++uid}`;
    trigger.setAttribute("aria-controls", content.id);

    // Photo décodée à l'avance (elle attend son chargement, lazy compris)
    el.querySelectorAll("img").forEach((img) => img.decode?.().catch(() => {}));

    const group = el.closest("[data-collapse-group]");
    setOpen(el, el.classList.contains("is-open"));

    const toggle = () => {
      const isOpen = !el.classList.contains("is-open");
      // Dans un groupe : fermer les autres cartes avant d'ouvrir celle-ci
      if (isOpen && group) {
        group.querySelectorAll("[data-collapse].is-open").forEach((other) => {
          if (other !== el && other.closest("[data-collapse-group]") === group) setOpen(other, false);
        });
      }
      setOpen(el, isOpen);
    };

    trigger.addEventListener("click", (e) => {
      if (trigger.tagName === "A") e.preventDefault();
      toggle();
    });

    // Déclencheur qui n'est pas un vrai bouton : Entrée et Espace au clavier
    if (trigger.tagName !== "BUTTON") {
      trigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    }
  });
}
