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
//
// Débord : la piste s'étend jusqu'aux bords de la <section> qui la contient
// (coupée par son overflow hidden). Le JS mesure l'écart entre le parent de
// la piste et la section, et le pose en variables CSS --slider-bleed-left /
// --slider-bleed-right (px) ; styles dans _slider.scss.
//
// Drag à la souris : on attrape la piste et on la fait glisser (au doigt,
// le défilement natif suffit). Au relâché, la piste se cale sur la carte la
// plus proche, ou sur la suivante si on a lancé le geste. Un clic n'est pas
// déclenché à la fin d'un glisser (liens dans les cartes).

import { prefersReducedMotion } from "../utils/motion.js";

const pad = (n) => String(n).padStart(2, "0");
const DRAG_THRESHOLD = 5; // px avant de considérer qu'on glisse (sinon : clic)
const FLICK_SPEED = 0.4; // px/ms : au-delà, le geste « lance » vers la carte suivante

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

    // Débord jusqu'aux bords de la section
    const section = slider.closest("section");
    const setBleed = () => {
      if (!section) return;
      const box = track.parentElement.getBoundingClientRect();
      const sec = section.getBoundingClientRect();
      const left = Math.max(0, box.left - sec.left - section.clientLeft);
      const right = Math.max(0, sec.right - box.right - section.clientLeft);
      track.style.setProperty("--slider-bleed-left", `${left}px`);
      track.style.setProperty("--slider-bleed-right", `${right}px`);
    };
    setBleed();

    let frame = 0;
    track.addEventListener(
      "scroll",
      () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(update);
      },
      { passive: true }
    );
    enableDrag(track, step);

    window.addEventListener("resize", () => {
      setBleed();
      update();
    });
    update();
  });
}

// Glisser la piste à la souris
function enableDrag(track, step) {
  let startX = 0;
  let startScroll = 0;
  let lastX = 0;
  let lastTime = 0;
  let speed = 0; // px/ms, positif = vers la droite
  let pointerId = null;
  let dragging = false;
  let suppressClick = false;

  // Remet l'aimantation une fois le calage terminé
  const restoreSnap = () => {
    track.style.scrollSnapType = "";
    track.style.scrollBehavior = "";
  };

  track.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    pointerId = e.pointerId;
    startX = lastX = e.clientX;
    lastTime = e.timeStamp;
    startScroll = track.scrollLeft;
    speed = 0;
    dragging = false;
  });

  track.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (!dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      dragging = true;
      track.setPointerCapture(pointerId);
      track.classList.add("is-dragging");
      // Sans aimantation ni lissage pendant le glisser, sinon la piste résiste
      track.style.scrollSnapType = "none";
      track.style.scrollBehavior = "auto";
    }
    const dt = e.timeStamp - lastTime;
    if (dt > 0) speed = (e.clientX - lastX) / dt;
    lastX = e.clientX;
    lastTime = e.timeStamp;
    track.scrollLeft = startScroll - dx;
  });

  const release = (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (!dragging) return;
    track.classList.remove("is-dragging");

    // Carte la plus proche, ou la suivante dans le sens du geste s'il est rapide
    const size = step();
    let index = Math.round(track.scrollLeft / size);
    if (Math.abs(speed) > FLICK_SPEED) {
      index = speed < 0 ? Math.ceil(track.scrollLeft / size) : Math.floor(track.scrollLeft / size);
    }
    const max = track.scrollWidth - track.clientWidth;
    const target = Math.max(0, Math.min(max, index * size));

    if (prefersReducedMotion()) {
      track.scrollLeft = target;
      restoreSnap();
    } else {
      track.scrollTo({ left: target, behavior: "smooth" });
      // On rend l'aimantation à la fin du calage (scrollend, ou délai si absent)
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        restoreSnap();
      };
      track.addEventListener("scrollend", finish, { once: true });
      setTimeout(finish, 700);
    }

    // Le clic qui suit le relâché (même tâche) est annulé, puis on rouvre
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 0);
  };

  // Pas de clic sur un lien à la fin d'un glisser
  track.addEventListener(
    "click",
    (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );

  track.addEventListener("pointerup", release);
  track.addEventListener("pointercancel", release);

  // Empêche le glisser natif des images et liens (fantôme du navigateur)
  track.addEventListener("dragstart", (e) => e.preventDefault());
}
