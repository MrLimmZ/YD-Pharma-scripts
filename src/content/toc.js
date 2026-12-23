// src/content/toc.js — sommaire automatique d'un article CMS (template News).
//
// STRUCTURE (attributs posés dans Webflow) :
//   [data-toc]                 bloc sommaire (masqué s'il n'y a aucun h2)
//     [data-toc-list]          liste vide, remplie par le JS
//   [data-toc-content]         rich text de l'article (ses h2 forment le sommaire)
//
// Chaque h2 reçoit un id (slug) s'il n'en a pas, et un lien a.news-toc_link
// est créé. Le lien de la section en cours de lecture reçoit .is-active et
// aria-current. Le scroll vers l'ancre est géré par core.js (initAnchors).

import { watchSections } from "../utils/scroll-spy.js";

const slugify = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";

export function initToc(root = document) {
  const toc = root.querySelector("[data-toc]");
  const list = toc?.querySelector("[data-toc-list]");
  const content = root.querySelector("[data-toc-content]");
  if (!toc || !list || !content) return;

  const headings = [...content.querySelectorAll("h2")].filter((h) => h.textContent.trim());
  if (!headings.length) {
    toc.hidden = true;
    return;
  }

  const used = new Set();
  const links = headings.map((heading) => {
    if (!heading.id) {
      let id = slugify(heading.textContent);
      let n = 2;
      while (used.has(id) || document.getElementById(id)) id = `${slugify(heading.textContent)}-${n++}`;
      heading.id = id;
    }
    used.add(heading.id);

    const link = document.createElement("a");
    link.className = "news-toc_link";
    link.href = `#${heading.id}`;
    link.textContent = heading.textContent.trim();
    list.appendChild(link);
    return link;
  });

  watchSections(links, headings);
}
