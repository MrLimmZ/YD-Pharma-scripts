// src/components/hcp-countries.js — sélecteur de pays (page Healthcare Professionals).
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-hcp-countries]                      conteneur de la section
//     [data-hcp-country-trigger="uk|de|…"]    ligne pays cliquable (role="tab")
//       .hcp-countries_marker                 pastille check (reçoit .is-active)
//     [data-hcp-map-stage]                    scène de la carte (zoomée par le JS)
//       img.hcp-countries_map                 carte SVG en points
//       [data-hcp-country-pin="uk"]           repère du pays sur la carte
//     [data-hcp-country-panel="uk"]           panneau d'informations du pays
//
// OPTIONS :
//   data-hcp-country-dots="GB"   (sur la ligne) id des points du pays dans le
//                                SVG (« dots/GB ») : ils passent en bleu et la
//                                carte zoome dessus. Sans cet attribut (« Other
//                                countries »), la carte revient à la vue entière.
//   data-hcp-pin-at="273 389"    (sur le repère) position en unités du SVG : le
//                                repère suit la carte quel que soit le breakpoint.
//
// Au clic (ou Entrée / Espace, flèches haut / bas) : la ligne passe en
// .is-active, son panneau et son repère s'affichent, les autres se masquent
// (aucun panneau si le pays n'en a pas encore). Au survol d'une ligne, la
// carte montre ce pays sans changer la sélection ; en quittant la liste, elle
// revient au pays sélectionné.
// La carte est insérée en SVG dans la page (même fichier, déjà en cache) pour
// pouvoir colorer les points du pays ; si ce chargement échoue, l'image reste
// et seul le zoom fonctionne (autour du repère). Styles : _hcp-countries.scss.

const FOCUS_SCALE_MAX = 2.2; // zoom maximum
const FIT_W = 0.75; // part de la largeur de la carte occupée par le pays
const FIT_H = 0.62; // part de la hauteur
const TARGET_X = 0.58; // où placer le centre du pays (part de la largeur)
const TARGET_Y = 0.36; // (part de la hauteur : le panneau occupe le bas)
const PIN_BOX = 200; // taille du pays autour du repère, sans SVG (unités du SVG)

export function initHcpCountries(root = document) {
  root.querySelectorAll("[data-hcp-countries]").forEach(initSection);
}

function initSection(section) {
  const triggers = [...section.querySelectorAll("[data-hcp-country-trigger]")];
  if (!triggers.length) return;

  const panels = [...section.querySelectorAll("[data-hcp-country-panel]")];
  const pins = [...section.querySelectorAll("[data-hcp-country-pin]")];
  const stage = section.querySelector("[data-hcp-map-stage]");
  const list = triggers[0].parentElement;
  const map = createMap(stage);
  const keyOf = (t) => t.getAttribute("data-hcp-country-trigger");
  let active = null;

  // Affiche les éléments du pays demandé, masque les autres
  const showOnly = (items, attr, key) => {
    items.forEach((el) => {
      el.hidden = el.getAttribute(attr) !== key;
    });
  };

  // Carte : couleur des points, repère, cadrage
  const show = (trigger) => {
    showOnly(pins, "data-hcp-country-pin", keyOf(trigger));
    map?.focus(trigger.getAttribute("data-hcp-country-dots"), pins.find((p) => !p.hidden));
  };

  const activate = (trigger, focus = false) => {
    active = trigger;
    triggers.forEach((t) => {
      const isActive = t === trigger;
      t.classList.toggle("is-active", isActive);
      t.querySelector(".hcp-countries_marker")?.classList.toggle("is-active", isActive);
      t.setAttribute("aria-selected", String(isActive));
      t.setAttribute("tabindex", isActive ? "0" : "-1");
    });
    showOnly(panels, "data-hcp-country-panel", keyOf(trigger));
    show(trigger);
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

    // Survol : aperçu du pays sur la carte (souris seulement)
    trigger.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") show(trigger);
    });
  });
  list.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse" && active) show(active);
  });

  // État de départ : la ligne déjà active dans Webflow, sinon la première
  activate(triggers.find((t) => t.classList.contains("is-active")) || triggers[0]);

  // Le SVG inséré (couleurs, cadrage exact) arrive après coup
  map?.ready.then(() => {
    if (active) show(active);
    // Transitions seulement ensuite (pas d'animation au chargement)
    requestAnimationFrame(() => requestAnimationFrame(() => stage?.classList.add("is-ready")));
  });
  let timer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => active && show(active), 150);
  });
}

// Carte zoomable : renvoie { ready, focus(dotsId, pin) } ou null
function createMap(stage) {
  let el = stage?.querySelector(".hcp-countries_map, img, svg");
  if (!stage || !el) return null;

  let svg = null;
  let current = { dots: null, pin: null };

  // Taille du SVG en unités (viewBox) et position de la carte dans la scène (px)
  const geometry = () => {
    const s = getComputedStyle(el);
    const vb = svg?.viewBox.baseVal;
    const unitsW = vb?.width || el.naturalWidth || parseFloat(s.width);
    const unitsH = vb?.height || el.naturalHeight || parseFloat(s.height);
    return {
      left: parseFloat(s.left) || 0,
      top: parseFloat(s.top) || 0,
      width: parseFloat(s.width),
      height: parseFloat(s.height),
      kx: parseFloat(s.width) / unitsW,
      ky: parseFloat(s.height) / unitsH,
    };
  };

  // Place les repères selon leurs coordonnées SVG
  const placePins = (g) => {
    stage.querySelectorAll("[data-hcp-pin-at]").forEach((pin) => {
      const [x, y] = pin.getAttribute("data-hcp-pin-at").split(/[\s,]+/).map(Number);
      if (Number.isNaN(x) || Number.isNaN(y)) return;
      pin.style.left = `${g.left + x * g.kx - pin.offsetWidth / 2}px`;
      pin.style.top = `${g.top + y * g.ky - pin.offsetHeight / 2}px`;
    });
  };

  // Zone du pays en unités du SVG : ses points, sinon autour du repère
  const countryBox = (dots, pin) => {
    const path = dots && svg?.getElementById(`dots/${dots}`);
    if (path) return path.getBBox();
    const at = pin?.getAttribute("data-hcp-pin-at");
    if (dots && at) {
      const [x, y] = at.split(/[\s,]+/).map(Number);
      return { x: x - PIN_BOX / 2, y: y - PIN_BOX / 2, width: PIN_BOX, height: PIN_BOX };
    }
    return null;
  };

  const focus = (dots, pin) => {
    current = { dots, pin };
    const g = geometry();
    placePins(g);

    // Couleur : seuls les points du pays montré passent en bleu
    svg?.querySelectorAll(".is-map-country").forEach((p) => {
      p.classList.toggle("is-active", p.id === `dots/${dots}`);
    });

    // Cadrage : le pays occupe une bonne partie de la carte, décalé vers le haut
    let scale = 1, x = 0, y = 0;
    const box = countryBox(dots, pin);
    if (box) {
      const W = stage.clientWidth, H = stage.clientHeight;
      const bw = box.width * g.kx, bh = box.height * g.ky;
      const bx = g.left + (box.x + box.width / 2) * g.kx;
      const by = g.top + (box.y + box.height / 2) * g.ky;
      scale = Math.min(FOCUS_SCALE_MAX, Math.max(1, Math.min((W * FIT_W) / bw, (H * FIT_H) / bh)));
      x = W * TARGET_X - bx * scale;
      y = H * TARGET_Y - by * scale;
      // La carte doit toujours couvrir tout le cadre (pas de vide sur les bords)
      const clamp = (v, min, max) => (min > max ? v : Math.min(max, Math.max(min, v)));
      x = clamp(x, W - (g.left + g.width) * scale, -g.left * scale);
      y = clamp(y, H - (g.top + g.height) * scale, -g.top * scale);
    }
    stage.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
    // Les repères gardent leur taille malgré le zoom
    stage.querySelectorAll("[data-hcp-country-pin]").forEach((p) => {
      p.style.scale = String(+(1 / scale).toFixed(3));
    });
  };

  // Insère le SVG à la place de l'image, pour colorer les points par pays
  const ready =
    el.tagName === "IMG" && /\.svg(\?|$)/i.test(el.currentSrc || el.src)
      ? fetch(el.currentSrc || el.src)
          .then((r) => (r.ok ? r.text() : Promise.reject()))
          .then((text) => {
            const doc = new DOMParser().parseFromString(text, "image/svg+xml");
            const node = doc.documentElement;
            if (node.nodeName.toLowerCase() !== "svg") return;
            node.setAttribute("class", el.getAttribute("class") || "");
            node.setAttribute("aria-hidden", "true");
            node.setAttribute("focusable", "false");
            node.querySelectorAll('path[id^="dots/"]').forEach((p) => {
              if (p.id !== "dots/other") p.classList.add("is-map-country");
            });
            const imported = document.importNode(node, true);
            el.replaceWith(imported);
            el = imported;
            svg = imported;
            focus(current.dots, current.pin);
          })
          .catch(() => {})
      : Promise.resolve();

  return { ready, focus };
}
