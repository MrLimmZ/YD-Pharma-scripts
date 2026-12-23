// src/components/contact-form.js — détails du formulaire de contact.
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-chip-group]               groupe de choix « Profile » (role="radiogroup")
//     > élément enfant              une chip, contient un input radio + son label
//   [data-placeholder="…"]          champ dont le placeholder n'a pas pu être saisi
//                                   dans Webflow (l'API refuse l'attribut placeholder)
//
// La chip dont la radio est cochée reçoit .is-active (au clic et au chargement).

export function initContactForms(root = document) {
  // Placeholders rangés dans data-placeholder
  root.querySelectorAll("input[data-placeholder], textarea[data-placeholder]").forEach((field) => {
    if (!field.getAttribute("placeholder")) {
      field.setAttribute("placeholder", field.getAttribute("data-placeholder"));
    }
  });

  root.querySelectorAll("[data-chip-group]").forEach((group) => {
    const radios = [...group.querySelectorAll('input[type="radio"]')];
    if (!radios.length) return;

    // La chip = l'enfant direct du groupe qui contient la radio
    const chipOf = (radio) => {
      let el = radio;
      while (el.parentElement && el.parentElement !== group) el = el.parentElement;
      return el;
    };

    const update = () => {
      radios.forEach((radio) => chipOf(radio).classList.toggle("is-active", radio.checked));
    };

    radios.forEach((radio) => radio.addEventListener("change", update));
    update();
  });
}
