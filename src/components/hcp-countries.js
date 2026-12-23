// src/components/hcp-countries.js — sélecteur de pays (page Healthcare Professionals).
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-hcp-countries]                      conteneur de la section
//     [data-hcp-country-trigger="uk|de|…"]    ligne pays cliquable (role="tab")
//       .hcp-countries_marker                 pastille check (reçoit .is-active)
//     [data-hcp-country-panel="uk"]           panneau d'informations du pays
//     [data-hcp-country-pin="uk"]             repère sur la carte
//
// Au clic (ou Entrée / Espace, flèches haut / bas) : la ligne passe en
// .is-active, son panneau et son repère s'affichent, les autres se masquent.
// Si un pays n'a pas encore de panneau, le panneau affiché reste en place.

export function initHcpCountries(root = document) {
  root.querySelectorAll("[data-hcp-countries]").forEach((section) => {
    const triggers = [...section.querySelectorAll("[data-hcp-country-trigger]")];
    if (!triggers.length) return;

    const panels = [...section.querySelectorAll("[data-hcp-country-panel]")];
    const pins = [...section.querySelectorAll("[data-hcp-country-pin]")];

    // Affiche l'élément du pays demandé, s'il existe ; sinon ne change rien
    const showOnly = (items, attr, key) => {
      if (!items.some((el) => el.getAttribute(attr) === key)) return;
      items.forEach((el) => {
        el.hidden = el.getAttribute(attr) !== key;
      });
    };

    const activate = (trigger, focus = false) => {
      const key = trigger.getAttribute("data-hcp-country-trigger");
      triggers.forEach((t) => {
        const isActive = t === trigger;
        t.classList.toggle("is-active", isActive);
        t.querySelector(".hcp-countries_marker")?.classList.toggle("is-active", isActive);
        t.setAttribute("aria-selected", String(isActive));
        t.setAttribute("tabindex", isActive ? "0" : "-1");
      });
      showOnly(panels, "data-hcp-country-panel", key);
      showOnly(pins, "data-hcp-country-pin", key);
      if (focus) trigger.focus();
    };

    triggers.forEach((trigger, index) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        activate(trigger);
      });

      trigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate(trigger);
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const step = e.key === "ArrowDown" ? 1 : -1;
          const next = triggers[(index + step + triggers.length) % triggers.length];
          activate(next, true);
        }
      });
    });

    // État de départ : la ligne déjà active dans Webflow, sinon la première
    activate(triggers.find((t) => t.classList.contains("is-active")) || triggers[0]);
  });
}
