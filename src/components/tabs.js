// src/components/tabs.js — onglets accessibles (ex. Sourcing and traceability).
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-tabs]                          conteneur
//     [data-tabs-trigger]                bouton onglet (role="tab", aria-controls="<id du panneau>")
//       [data-tabs-icon]                 icône de l'onglet (optionnelle)
//     [data-tabs-panel]                  panneau (role="tabpanel", id = aria-controls de son onglet)
//
// L'onglet actif, son icône et son panneau reçoivent .is-active (le CSS
// Webflow masque les panneaux sans .is-active). Clavier : flèches, Home, End.

export function initTabs(root = document) {
  root.querySelectorAll("[data-tabs]").forEach((tabs) => {
    const triggers = [...tabs.querySelectorAll("[data-tabs-trigger]")];
    const panels = [...tabs.querySelectorAll("[data-tabs-panel]")];
    if (!triggers.length || !panels.length) return;

    // Panneau d'un onglet : par aria-controls, sinon par position
    const panelOf = (trigger) => {
      const id = trigger.getAttribute("aria-controls");
      return (id && tabs.querySelector(`#${CSS.escape(id)}`)) || panels[triggers.indexOf(trigger)];
    };

    const activate = (trigger, focus = false) => {
      const panel = panelOf(trigger);
      triggers.forEach((t) => {
        const isActive = t === trigger;
        t.classList.toggle("is-active", isActive);
        t.querySelector("[data-tabs-icon]")?.classList.toggle("is-active", isActive);
        t.setAttribute("aria-selected", String(isActive));
        t.setAttribute("tabindex", isActive ? "0" : "-1");
      });
      panels.forEach((p) => p.classList.toggle("is-active", p === panel));
      if (focus) trigger.focus();
    };

    triggers.forEach((trigger, index) => {
      trigger.addEventListener("click", () => activate(trigger));

      trigger.addEventListener("keydown", (e) => {
        const last = triggers.length - 1;
        let target = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") target = index === last ? 0 : index + 1;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") target = index === 0 ? last : index - 1;
        else if (e.key === "Home") target = 0;
        else if (e.key === "End") target = last;
        if (target === null) return;
        e.preventDefault();
        activate(triggers[target], true);
      });
    });

    activate(triggers.find((t) => t.classList.contains("is-active")) || triggers[0]);
  });
}
