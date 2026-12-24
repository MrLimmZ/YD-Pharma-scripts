// src/animations/count-up.js — les chiffres montent de 0 à leur valeur.
//
// STRUCTURE :
//   [data-count]   élément dont le texte contient le ou les chiffres
//                  (ex. « 5,000 », « ~2 », « 20–25 » : chaque nombre compte,
//                  le reste du texte ne bouge pas)
//
// OPTIONS :
//   data-count-duration="2200"   durée en ms (défaut 2200)
//
// Démarrage :
//   - dans une zone [data-reveal] (animations/reveal.js), le compteur part
//     quand le chiffre apparaît (évènement « reveal:play »), s'il est à l'écran ;
//   - sinon, quand le chiffre entre à l'écran.
// Seuls les chiffres encore sous l'écran au chargement comptent : rien ne
// repasse à 0 sous les yeux du visiteur. Rien ne bouge si prefers-reduced-motion.
// À appeler après initReveals().

import { prefersReducedMotion } from "../utils/motion.js";

const DEFAULT_DURATION = 2200; // ms
const START_OFFSET = 150; // ms après le début de l'apparition du chiffre
const NUMBER = /\d[\d,]*(?:\.\d+)?/g; // 5,000 · 2 · 1.5 (site en anglais)

export function initCountUps(root = document) {
  const els = [...root.querySelectorAll("[data-count]")];
  if (!els.length || prefersReducedMotion() || !("IntersectionObserver" in window)) return;

  els.forEach((el) => {
    // Chiffre déjà visible au chargement : on le laisse tel quel
    if (el.getBoundingClientRect().top <= window.innerHeight) return;
    const counter = prepare(el);
    if (!counter) return;

    const revealed = el.closest(".is-reveal-part, .is-reveal-hidden");
    if (revealed) {
      revealed.addEventListener(
        "reveal:play",
        // Au moment voulu, on attend encore que le chiffre soit à l'écran
        // (mobile : les cartes empilées plus bas apparaissent avant d'être vues)
        (e) => setTimeout(() => onVisible(el, counter.play), (e.detail?.delay || 0) + START_OFFSET),
        { once: true },
      );
    } else {
      onVisible(el, counter.play);
    }
  });
}

// Met le chiffre à 0 et renvoie de quoi le faire compter
function prepare(el) {
  const text = el.textContent;
  const numbers = [...text.matchAll(NUMBER)].map((m) => ({
    index: m.index,
    raw: m[0],
    value: parseFloat(m[0].replace(/,/g, "")),
    decimals: (m[0].split(".")[1] || "").length,
    grouped: m[0].includes(","),
  }));
  if (!numbers.length) return null;

  // Texte avec chaque nombre remplacé par sa valeur courante
  const render = (progress) => {
    let out = "";
    let last = 0;
    numbers.forEach((n) => {
      out += text.slice(last, n.index) + format(n.value * progress, n);
      last = n.index + n.raw.length;
    });
    return out + text.slice(last);
  };

  // Largeur figée sur la valeur finale : l'unité à côté ne bouge pas
  el.style.minWidth = `${el.getBoundingClientRect().width}px`;
  el.textContent = render(0);

  const duration = parseFloat(el.dataset.countDuration) || DEFAULT_DURATION;
  const play = () => {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4); // démarre vite, finit très doucement
      el.textContent = t < 1 ? render(eased) : text;
      if (t < 1) requestAnimationFrame(step);
      else el.style.minWidth = "";
    };
    requestAnimationFrame(step);
  };
  return { play };
}

function format(value, { decimals, grouped }) {
  const fixed = value.toFixed(decimals);
  if (!grouped) return fixed;
  const [int, dec] = fixed.split(".");
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec ? `${withCommas}.${dec}` : withCommas;
}

function onVisible(el, callback) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      callback();
    },
    { rootMargin: "0px 0px -15% 0px" },
  );
  observer.observe(el);
}
