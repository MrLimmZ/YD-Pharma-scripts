// src/components/flex-hover.js — rangée de cartes dont la carte survolée s'élargit.
//
// STRUCTURE (attribut posé dans Webflow) :
//   [data-flex-hover]   rangée flex (.about-wwd_grid de la page About)
//     > *               cartes, de largeurs différentes au repos (flex-grow
//                       réglé dans Webflow : 5, 4, 3…)
//
// Au survol, la carte survolée prend la plus grande largeur, sa voisine la
// suivante, et ainsi de suite selon la distance : survoler la dernière carte
// inverse l'ordre des largeurs, survoler celle du milieu l'élargit et ses deux
// voisines prennent la largeur moyenne. En quittant la rangée, tout revient
// aux largeurs de Webflow. Transition : _flex-hover.scss.
//
// Seulement à la souris, quand les cartes sont côte à côte (pas en colonne
// sur tablette / mobile), et sans prefers-reduced-motion.

import { prefersReducedMotion } from "../utils/motion.js";

export function initFlexHovers(root = document) {
  const rows = root.querySelectorAll("[data-flex-hover]");
  if (!rows.length || prefersReducedMotion()) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  rows.forEach((row) => {
    const cards = [...row.children];
    if (cards.length < 2) return;

    // Largeurs de Webflow, de la plus grande à la plus petite
    const readGrows = () =>
      cards.map((card) => parseFloat(getComputedStyle(card).flexGrow) || 1).sort((a, b) => b - a);

    const isRow = () => getComputedStyle(row).flexDirection.startsWith("row");

    // Lues une fois, sans nos valeurs en ligne (relues après un redimensionnement)
    let grows = null;

    const reset = () => cards.forEach((card) => (card.style.flexGrow = ""));

    const spread = (hovered) => {
      if (!isRow()) return;
      grows ||= readGrows();
      cards.forEach((card, i) => {
        const distance = Math.abs(i - hovered);
        card.style.flexGrow = String(grows[Math.min(distance, grows.length - 1)]);
      });
    };

    cards.forEach((card, i) => card.addEventListener("mouseenter", () => spread(i)));
    row.addEventListener("mouseleave", reset);
    window.addEventListener("resize", () => {
      reset();
      grows = null;
    });
  });
}
