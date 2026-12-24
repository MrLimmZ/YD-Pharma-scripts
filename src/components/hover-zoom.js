// src/components/hover-zoom.js — la photo d'une carte zoome doucement au survol.
//
// STRUCTURE (attribut posé dans Webflow) :
//   [data-hover-zoom]   carte survolée (lien de carte article, carte équipe,
//                       carte « Latest news » de la Home…)
//     img               photo(s) de la carte : elles zooment
//
// L'image grandit (transform) et se rogne d'autant (clip-path) : sa boîte
// visible et ses coins arrondis ne bougent pas, sans wrapper à ajouter dans
// Webflow. Le JS ne fait que recopier l'arrondi de chaque image dans
// --hover-zoom-r (il change selon le breakpoint) ; le reste est en CSS
// (_hover-zoom.scss). Seulement à la souris, pas de zoom si prefers-reduced-motion.

export function initHoverZooms(root = document) {
  const images = [...root.querySelectorAll("[data-hover-zoom] img")];
  if (!images.length) return;

  const copyRadius = () => {
    images.forEach((img) => {
      img.style.setProperty("--hover-zoom-r", getComputedStyle(img).borderTopLeftRadius || "0px");
    });
  };

  copyRadius();
  let timer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(copyRadius, 150);
  });
}
