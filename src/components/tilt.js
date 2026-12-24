// src/components/tilt.js — léger tilt 3D d'un élément qui suit la souris.
//
// STRUCTURE (composant Facility Card de Webflow) :
//   [data-tilt]             zone de survol (.home-facility_visual)
//     [data-tilt-item]      élément incliné (la ui-card du slot Banner)
//
// Sans [data-tilt-item], on incline les enfants directs de la zone, sauf le
// fond (dégradé [data-grain], image ou vidéo) : rien à poser sur les cartes.
// Utilisé aussi sur les tuiles photo de la Home (.home-audience_tile) :
// les étiquettes s'inclinent, l'image de fond zoome légèrement (_tilt.scss),
// et sur les photos de l'installation (About, .about-facility_photo), réglées pareil.
// Et sur les cartes grain des autres pages : .prodinfo-slider_visual (data-tilt="5"),
// .about-history_visual et .hcp-product_visual (pastille : data-tilt="10"
// data-tilt-shift="6").
//
// OPTIONS :
//   data-tilt="6"         angle maximum en degrés (défaut 5)
//   data-tilt-shift="8"   déplacement maximum en px vers la souris (défaut 0),
//                         utile sur les petits éléments (étiquettes des tuiles)
//
// La perspective dépend de la taille de l'élément : un petit élément
// s'incline de façon aussi visible qu'une grande carte.
//
// Seulement à la souris (pas au tactile) et sans prefers-reduced-motion.

import { prefersReducedMotion } from "../utils/motion.js";
import { zoneItems } from "../utils/zone-items.js";

const DEFAULT_MAX = 5; // degrés
const PERSPECTIVE_RATIO = 3.3; // perspective = 3,3 × le plus grand côté de l'élément
const PERSPECTIVE_MIN = 300; // px
const PERSPECTIVE_MAX = 1000; // px
// part du chemin parcourue à chaque image (60 i/s) : petit = plus lent et doux
const EASE_TILT = 0.045; // inclinaison : ~1 s pour suivre la souris
const EASE_HOVER = 0.022; // rétrécissement : ~2 s, très calme

export function initTilts(root = document) {
  const zones = root.querySelectorAll("[data-tilt]");
  if (!zones.length) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  zones.forEach(initTilt);
}

function initTilt(zone) {
  const items = zoneItems(zone, "data-tilt-item");
  if (!items.length) return;

  const max = parseFloat(zone.dataset.tilt) || DEFAULT_MAX;
  const shift = parseFloat(zone.dataset.tiltShift) || 0;
  items.forEach((el) => el.classList.add("is-tilt-item"));

  // Perspective à l'échelle de chaque élément (mesurée à l'entrée de la souris)
  const measure = () => {
    items.forEach((el) => {
      const size = Math.max(el.offsetWidth, el.offsetHeight) * PERSPECTIVE_RATIO;
      const persp = Math.min(PERSPECTIVE_MAX, Math.max(PERSPECTIVE_MIN, size));
      el.style.setProperty("--tilt-persp", `${Math.round(persp)}px`);
    });
  };

  // valeurs visées (target) et affichées (current), de -1 à 1
  const target = { x: 0, y: 0, hover: 0 };
  const current = { x: 0, y: 0, hover: 0 };
  let frame = 0;

  const render = () => {
    current.x += (target.x - current.x) * EASE_TILT;
    current.y += (target.y - current.y) * EASE_TILT;
    current.hover += (target.hover - current.hover) * EASE_HOVER;

    items.forEach((el) => {
      el.style.setProperty("--tilt-x", `${(-current.y * max).toFixed(3)}deg`);
      el.style.setProperty("--tilt-y", `${(current.x * max).toFixed(3)}deg`);
      el.style.setProperty("--tilt-hover", current.hover.toFixed(4));
      if (shift) {
        el.style.setProperty("--tilt-shift-x", `${(current.x * shift).toFixed(2)}px`);
        el.style.setProperty("--tilt-shift-y", `${(current.y * shift).toFixed(2)}px`);
      }
    });

    const moving =
      Math.abs(target.x - current.x) > 0.001 ||
      Math.abs(target.y - current.y) > 0.001 ||
      Math.abs(target.hover - current.hover) > 0.001;
    frame = moving ? requestAnimationFrame(render) : 0;
  };
  const start = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };

  zone.addEventListener("pointerenter", measure);

  zone.addEventListener("pointermove", (e) => {
    if (prefersReducedMotion() || e.pointerType !== "mouse") return;
    const rect = zone.getBoundingClientRect();
    target.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    target.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    target.hover = 1;
    start();
  });

  zone.addEventListener("pointerleave", () => {
    target.x = 0;
    target.y = 0;
    target.hover = 0;
    start();
  });
}
