// src/animations/reveal.js — apparition douce des cartes UI quand elles entrent à l'écran.
//
// STRUCTURE :
//   [data-reveal]           zone observée (.home-facility_visual du composant
//                           Facility Card, .home-audience_tile.is-photo de la Home,
//                           cartes grain : .prodinfo-slider_visual, .about-history_visual,
//                           .hcp-product_visual, photos .about-facility_photo,
//                           stats .home-supply_grid (Home, Partners),
//                           documents .hcp-resources_doc-wrap (HCP))
//     [data-reveal-item]    élément qui apparaît (ui-card du slot, étiquette .float-pill)
//
// Sans [data-reveal-item], on anime les enfants directs de la zone, sauf le
// fond (dégradé [data-grain], image ou vidéo) : rien à poser sur les cartes.
// Une image ou vidéo de fond dézoome doucement pendant l'apparition.
//
// Déroulé :
//   1. les zones qui entrent ensemble démarrent de gauche à droite (STAGGER) ;
//      on observe la zone (toutes alignées) et pas la carte, dont la hauteur
//      varie d'une carte à l'autre ;
//   2. la carte monte en fondu (plusieurs éléments : l'un après l'autre) ;
//   3. son contenu suit en cascade, repéré tout seul (aucun attribut à poser) :
//      - textes, images, petites icônes : montent en fondu ;
//      - formes d'un graphique SVG : poussent depuis le bas ;
//      - traits (blocs vides allongés, lignes SVG) : se tracent de gauche à droite.
//
// Chaque élément animé reçoit l'évènement « reveal:play » (detail.delay en ms)
// au départ de la zone : count-up.js s'en sert pour lancer ses compteurs.
//
// Seules les zones encore sous l'écran au chargement sont masquées puis
// animées : rien ne disparaît sous les yeux du visiteur.
// Styles : _reveal.scss (translate, scale, opacity : compatibles avec le tilt).

import { prefersReducedMotion } from "../utils/motion.js";
import { zoneItems, zoneMedia } from "../utils/zone-items.js";

const STAGGER = 180; // ms entre deux zones qui apparaissent ensemble
const ITEM_STAGGER = 260; // ms entre deux éléments d'une même zone (étiquettes d'une tuile)
const PARTS_START = 350; // ms après le début de la carte, avant son contenu
const PARTS_STAGGER = 70; // ms entre deux éléments du contenu
const CLEANUP_AFTER = 4000; // ms : on retire les délais une fois tout apparu

export function initReveals(root = document) {
  const zones = [...root.querySelectorAll("[data-reveal]")];
  if (!zones.length || prefersReducedMotion() || !("IntersectionObserver" in window)) return;

  // On ne cache que les zones encore sous le bas de l'écran
  const pending = zones.filter((zone) => zone.getBoundingClientRect().top > window.innerHeight);
  if (!pending.length) return;

  const plans = new Map(pending.map((zone) => [zone, prepareZone(zone)]));

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left);
      visible.forEach((entry, i) => {
        observer.unobserve(entry.target);
        playZone(plans.get(entry.target), i * STAGGER);
      });
    },
    { rootMargin: "0px 0px -15% 0px" },
  );
  pending.forEach((zone) => observer.observe(zone));
}

// Masque la carte et son contenu, renvoie ce qu'il faudra animer
function prepareZone(zone) {
  const items = zoneItems(zone, "data-reveal-item");
  // k : rang de l'élément dans la zone, pour décaler son contenu avec lui
  const parts = items.flatMap((item, k) => findParts(item).map((part) => ({ ...part, k })));
  const media = zoneMedia(zone);

  items.forEach((el) => el.classList.add("is-reveal-hidden"));
  parts.forEach(({ el, type }) => el.classList.add("is-reveal-part", `is-part-${type}`));
  media.forEach((el) => el.classList.add("is-reveal-bg"));
  return { items, parts, media };
}

function playZone({ items, parts, media }, delay) {
  const all = [...media]; // l'image de fond dézoome dès le départ de la zone
  const delays = new Map(); // élément → délai de son apparition (ms)
  items.forEach((el, k) => delays.set(el, delay + k * ITEM_STAGGER));
  const rank = items.map(() => 0); // rang du contenu dans chaque élément
  parts.forEach(({ el, k }) => {
    delays.set(el, delay + k * ITEM_STAGGER + PARTS_START + rank[k]++ * PARTS_STAGGER);
  });
  delays.forEach((ms, el) => {
    el.style.transitionDelay = `${ms}ms`;
    all.push(el);
  });

  // Une image plus tard : les délais sont pris en compte avant le changement d'état
  requestAnimationFrame(() => {
    all.forEach((el) => el.classList.add("is-revealed"));
    // Prévient les autres modules (ex. count-up.js) : détail = délai en ms
    delays.forEach((ms, el) => el.dispatchEvent(new CustomEvent("reveal:play", { detail: { delay: ms } })));
  });

  // Ensuite le survol (tilt) doit réagir sans délai
  setTimeout(() => all.forEach((el) => (el.style.transitionDelay = "")), delay + CLEANUP_AFTER);
}

// Repère le contenu d'une carte, dans l'ordre du document
function findParts(card) {
  const parts = [];
  const walk = (el) => {
    for (const child of el.children) {
      const type = partType(child);
      if (type === "skip") continue;
      if (type) parts.push({ el: child, type });
      else walk(child);
    }
  };
  walk(card);
  return parts;
}

function partType(el) {
  const tag = el.tagName.toLowerCase();
  if (tag === "style" || tag === "script") return "skip";

  if (tag === "svg") {
    const { width } = el.getBoundingClientRect();
    // Petite icône : un seul bloc ; graphique : on anime chacune de ses formes
    return width <= 32 ? "text" : null;
  }
  if (el instanceof SVGGeometryElement) {
    const box = el.getBBox();
    return box.height < 2 ? "line" : "shape";
  }
  if (tag === "img") return "text";

  const hasElementChildren = el.children.length > 0;
  const hasText = el.textContent.trim().length > 0;
  if (!hasElementChildren && hasText) return "text";

  // Bloc vide décoratif (trait, piste du code-barres) : se trace s'il est allongé
  if (!hasElementChildren && !hasText) {
    const { width, height } = el.getBoundingClientRect();
    return width > height * 3 ? "line" : "text";
  }
  return null;
}
