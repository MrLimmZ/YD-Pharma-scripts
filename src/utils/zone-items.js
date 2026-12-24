// src/utils/zone-items.js — éléments animés d'une zone (tilt, apparition).
//
// Une zone ([data-tilt], [data-reveal]) contient un fond et des éléments
// posés dessus (cartes, étiquettes). Le fond reste en place, les éléments
// bougent. Fond = enfant direct qui est un dégradé [data-grain], une image ou
// une vidéo. Pour choisir soi-même les éléments : attribut itemAttr
// (ex. data-tilt-item) sur chacun.

export function isZoneBackground(el) {
  return el.hasAttribute("data-grain") || el.tagName === "IMG" || el.tagName === "VIDEO";
}

export function zoneItems(zone, itemAttr) {
  const own = zone.querySelectorAll(`[${itemAttr}]`);
  if (own.length) return [...own];
  return [...zone.children].filter((el) => !isZoneBackground(el) && el.tagName !== "STYLE");
}

// Images et vidéos de fond de la zone (le dégradé [data-grain] est animé à part)
export function zoneMedia(zone) {
  return [...zone.children].filter((el) => el.tagName === "IMG" || el.tagName === "VIDEO");
}
