// src/components/navbar.js — navbar fixe : fond au défilement + méga menus dans l'écran.
//
// STRUCTURE (déjà posée dans le composant Navbar de Webflow) :
//   [data-navbar]          .navbar_component, en position: fixed dans Webflow
//     [data-dropdown]      .navbar_item : lien + panneau du méga menu
//       .navbar_dropdown   panneau, centré sous le lien par Webflow
//
// Comportement :
//   - dès qu'on a défilé, [data-navbar] reçoit .is-scrolled (fond sombre, voir _navbar.scss) ;
//   - à l'ouverture d'un méga menu (survol ou focus clavier), on mesure le panneau
//     et on pose --dropdown-shift pour le décaler juste assez s'il sort de l'écran.
//
// OPTIONS : aucune.

const SCROLL_THRESHOLD = 8; // px défilés avant d'afficher le fond
const PAGE_INSET_VAR = "--_size---layout--page-inset"; // marge de page Webflow (16 px)

export function initNavbar(root = document) {
  const navbar = root.querySelector("[data-navbar]");
  if (!navbar) return;

  initScrollState(navbar);
  navbar.querySelectorAll("[data-dropdown]").forEach(initDropdown);
}

// Fond de la navbar : posé dès qu'on quitte le haut de la page
function initScrollState(navbar) {
  let frame = 0;
  const update = () => {
    navbar.classList.toggle("is-scrolled", window.scrollY > SCROLL_THRESHOLD);
  };
  window.addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
  update();
}

// Méga menu : reste centré sous son lien, sauf s'il dépasse de l'écran
function initDropdown(item) {
  const panel = item.querySelector(".navbar_dropdown");
  if (!panel) return;

  const fit = () => {
    // On repart du centrage Webflow, puis on mesure
    panel.style.setProperty("--dropdown-shift", "0px");
    const inset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(PAGE_INSET_VAR)) || 16;
    const rect = panel.getBoundingClientRect();
    const maxRight = document.documentElement.clientWidth - inset;

    let shift = 0;
    if (rect.left < inset) shift = inset - rect.left;
    else if (rect.right > maxRight) shift = maxRight - rect.right;

    if (shift) panel.style.setProperty("--dropdown-shift", `${Math.round(shift)}px`);
  };

  // Mesure à chaque ouverture : la largeur de l'écran a pu changer
  item.addEventListener("mouseenter", fit);
  item.addEventListener("focusin", fit);
}
