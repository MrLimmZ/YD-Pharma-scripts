// src/animations/parallax.js — léger décalage vertical d'éléments au scroll.
//
// STRUCTURE :
//   <parent>                    repère fixe (on mesure le parent, jamais l'élément
//                               déplacé, sinon la mesure suivrait le déplacement)
//     [data-parallax="0.12"]    élément décalé
//
// OPTION : data-parallax = vitesse (défaut 0.1). Plus elle est grande, plus
// l'élément « monte » vite par rapport à la page : il paraît plus proche.
// Deux calques de vitesses différentes glissent l'un sur l'autre.
// Utilisé sur le document de « Certificates of analysis » (Product Information) :
// .prodinfo-coa_page-back (0.04) et .prodinfo-coa_page-front (0.12) ; dossier HCP :
// .hcp-resources_doc-back (0.03) et .hcp-resources_doc (0.08).
//
// Décalage nul quand le parent est au centre de l'écran. Propriété transform :
// elle s'additionne au translate de l'apparition (reveal.js).
// Rien si prefers-reduced-motion. Calcul seulement quand l'élément est visible.

import { prefersReducedMotion } from "../utils/motion.js";

const DEFAULT_SPEED = 0.1;

export function initParallax(root = document) {
  const items = [...root.querySelectorAll("[data-parallax]")];
  if (!items.length || prefersReducedMotion()) return;

  const entries = items.map((el) => ({
    el,
    ref: el.parentElement,
    speed: parseFloat(el.dataset.parallax) || DEFAULT_SPEED,
    visible: false,
  }));

  const update = () => {
    const center = window.innerHeight / 2;
    entries.forEach((entry) => {
      if (!entry.visible) return;
      const box = entry.ref.getBoundingClientRect();
      const y = (box.top + box.height / 2 - center) * entry.speed;
      entry.el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    });
  };

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };

  // On ne calcule que pour les éléments proches de l'écran.
  // Plusieurs éléments peuvent partager un parent : on l'observe une seule fois.
  const observer = new IntersectionObserver(
    (changes) => {
      changes.forEach((change) => {
        entries.forEach((e) => {
          if (e.ref === change.target) e.visible = change.isIntersecting;
        });
      });
      schedule();
    },
    { rootMargin: "20% 0px" }
  );
  new Set(entries.map((e) => e.ref)).forEach((ref) => observer.observe(ref));

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  update();
}
