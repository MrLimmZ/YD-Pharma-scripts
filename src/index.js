// src/index.js — point d'entrée du bundle (compilé en /main.js).
//
// Chaque module exporte initXxx(root = document) et ne fait rien si sa
// section est absente de la page. L'ordre compte :
//   - transformations du contenu CMS (rich text, embeds) avant tout ce qui
//     lit l'article ;
//   - animations et sections épinglées en dernier, mesurées sur la mise en
//     page finale.
// Ajouter une fonctionnalité : créer son fichier, l'importer ici, l'appeler.

import { onReady } from "./utils/on-ready.js";
import { initCore } from "./core/core.js";
import { initToc } from "./content/toc.js";
import { initLegalToc } from "./content/legal-toc.js";
import { initCollapses } from "./components/collapse.js";
import { initMobileMenu } from "./components/mobile-menu.js";
import { initNavbar } from "./components/navbar.js";
import { initHcpCountries } from "./components/hcp-countries.js";
import { initSliders } from "./components/slider.js";
import { initTabs } from "./components/tabs.js";
import { initCopyLinks } from "./components/copy-link.js";
import { initContactForms } from "./components/contact-form.js";
import { initCookieSettings } from "./components/cookie-settings.js";
import { initTilts } from "./components/tilt.js";
import { initFlexHovers } from "./components/flex-hover.js";
import { initReveals } from "./animations/reveal.js";
import { initCountUps } from "./animations/count-up.js";
import { initParallax } from "./animations/parallax.js";
import { initSkipLink } from "./components/skip-link.js";
import { initStructuredData } from "./schema/structured-data.js";

onReady(() => {
  initCore();
  initSkipLink();
  initStructuredData(); // lit le contenu brut, avant les transformations
  initToc();
  initLegalToc();
  initCollapses();
  initMobileMenu();
  initNavbar();
  initHcpCountries();
  initSliders();
  initTabs();
  initCopyLinks();
  initContactForms();
  initCookieSettings();
  initTilts();
  initFlexHovers();
  initReveals();
  initCountUps(); // après initReveals : se cale sur l'apparition des chiffres
  initParallax();
});

console.log(`%c[YD Pharma] main.js — build ${__BUILD_DATE__}`, "color:#7dd3fc");
