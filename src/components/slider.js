// src/components/slider.js — slider à défilement natif (scroll-snap géré par Webflow).
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-slider]                 conteneur
//     [data-slider-track]         piste qui défile horizontalement
//       [data-slider-slide]       une carte (répété)
//     [data-slider-counter]       compteur « 01 / 05 » (optionnel)
//     [data-slider-prev]          bouton précédent
//     [data-slider-next]          bouton suivant
//
// Les flèches font défiler d'une carte ; aux extrémités elles reçoivent la
// classe .is-disabled et aria-disabled. Le défilement au doigt ou au
// trackpad met aussi à jour le compteur et les flèches.

import { prefersReducedMotion } from "../utils/motion.js";

const pad = (n) => String(n).padStart(2, "0");

export function initSliders(root = document) {
  root.querySelectorAll("[data-slider]").forEach((slider) => {
    const track = slider.querySelector("[data-slider-track]");
    const slides = [...slider.querySelectorAll("[data-slider-slide]")];
    if (!track || !slides.length) return;

    const prev = slider.querySelector("[data-slider-prev]");
    const next = slider.querySelector("[data-slider-next]");
    const counter = slider.querySelector("[data-slider-counter]");

    // Distance entre deux cartes (largeur + gap)
    const step = () =>
      slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth;

    const setDisabled = (btn, disabled) => {
      if (!btn) return;
      btn.classList.toggle("is-disabled", disabled);
      btn.setAttribute("aria-disabled", String(disabled));
    };

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const atEnd = track.scrollLeft >= max - 2;
      // En fin de piste, la dernière carte compte comme active
      const index = atEnd
        ? slides.length - 1
        : Math.min(slides.length - 1, Math.round(track.scrollLeft / step()));
      if (counter) counter.textContent = `${pad(index + 1)} / ${pad(slides.length)}`;
      setDisabled(prev, track.scrollLeft <= 2);
      setDisabled(next, atEnd);
    };

    const go = (direction) => {
      track.scrollBy({
        left: direction * step(),
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    };

    prev?.addEventListener("click", () => go(-1));
    next?.addEventListener("click", () => go(1));

    // Flèches gauche / droite quand la piste a le focus
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    });

    let frame = 0;
    track.addEventListener(
      "scroll",
      () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(update);
      },
      { passive: true }
    );
    window.addEventListener("resize", update);
    update();
  });
}
