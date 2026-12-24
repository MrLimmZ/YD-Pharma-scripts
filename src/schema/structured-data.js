// src/schema/structured-data.js — données structurées JSON-LD (Google, Bing, moteurs IA).
//
// Tout est lu dans la page : le balisage suit le contenu Webflow / CMS et les
// URLs prennent le domaine courant (staging ou production).
//
// Sur chaque page : Organization + WebSite, et BreadcrumbList hors accueil.
//
// STRUCTURE (attributs à poser dans Webflow) :
//   [data-collapse="faq"]        chaque question de FAQ → FAQPage
//                                (question = [data-collapse-trigger],
//                                 réponse = [data-collapse-content])
//   [data-schema-article]        conteneur de l'article (modèle News) → NewsArticle
//     h1                         titre
//     [data-schema-date]         date affichée (« December 2, 2026 »)
//     [data-schema-image]        image principale (sinon la première img)
//
// Les infos fixes de la société sont dans ORG ci-dessous.

const ORG = {
  name: "YD Pharma",
  description:
    "YD Pharma supplies medical cannabis flower in bulk to licensed distributors and marketing authorization holders.",
  logo: "https://cdn.prod.website-files.com/6b2bdb2aec4fb91e08c0818d/6b2c4e18995979b30d60b2fd_webclip-256.png",
  foundingDate: "2018",
  telephone: "+351226105715",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Av. da Boavista 1837",
    addressLocality: "Porto",
    addressCountry: "PT",
  },
};

// Fil d'Ariane des pages qui ne sont pas à la racine
const PARENTS = {
  news: { name: "For media & investors", path: "/media-investors" },
};

const clean = (s) => (s || "").replace(/\s+/g, " ").trim();

// « December 2, 2026 » → « 2026-12-02 »
function toIsoDate(text) {
  const d = new Date(clean(text));
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function breadcrumb(origin, h1) {
  const segments = location.pathname.split("/").filter(Boolean);
  if (!segments.length) return null;
  const items = [{ name: "Home", url: `${origin}/` }];
  const parent = segments.length > 1 && PARENTS[segments[0]];
  if (parent) items.push({ name: parent.name, url: origin + parent.path });
  items.push({ name: clean(h1?.textContent) || document.title, url: origin + location.pathname });
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  };
}

function faq(root) {
  const questions = [...root.querySelectorAll('[data-collapse="faq"]')]
    .map((item) => ({
      q: clean(item.querySelector("[data-collapse-trigger]")?.textContent),
      a: clean(item.querySelector("[data-collapse-content]")?.textContent),
    }))
    .filter((x) => x.q && x.a);
  if (!questions.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: questions.map((x) => ({
      "@type": "Question",
      name: x.q,
      acceptedAnswer: { "@type": "Answer", text: x.a },
    })),
  };
}

function article(root, origin, orgId) {
  const el = root.querySelector("[data-schema-article]");
  if (!el) return null;
  const headline = clean(el.querySelector("h1")?.textContent);
  if (!headline) return null;
  const date = toIsoDate(el.querySelector("[data-schema-date]")?.textContent);
  const img = el.querySelector("[data-schema-image]") || el.querySelector("img");
  const desc = document.querySelector('meta[name="description"]')?.content;
  return {
    "@type": "NewsArticle",
    headline,
    ...(desc && { description: desc }),
    ...(date && { datePublished: date }),
    ...(img?.currentSrc || img?.src ? { image: img.currentSrc || img.src } : {}),
    author: { "@id": orgId },
    publisher: { "@id": orgId },
    mainEntityOfPage: origin + location.pathname,
  };
}

export function initStructuredData(root = document) {
  if (document.querySelector("script[data-yd-schema]")) return;

  const origin = location.origin;
  const orgId = `${origin}/#organization`;
  const h1 = root.querySelector("h1");

  const graph = [
    { "@type": "Organization", "@id": orgId, url: `${origin}/`, ...ORG },
    { "@type": "WebSite", "@id": `${origin}/#website`, url: `${origin}/`, name: ORG.name, publisher: { "@id": orgId } },
    breadcrumb(origin, h1),
    faq(root),
    article(root, origin, orgId),
  ].filter(Boolean);

  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.dataset.ydSchema = "";
  script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  document.head.appendChild(script);
}
