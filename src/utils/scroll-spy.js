// src/utils/scroll-spy.js — repère la section en cours de lecture.
//
// watchSections(links, targets) : à chaque scroll, le lien dont la section
// est passée au-dessus du tiers haut de l'écran reçoit .is-active et
// aria-current="true" ; les autres les perdent.
// Sur le dernier écran de scroll, la ligne descend jusqu'au bas de l'écran :
// les dernières sections, souvent courtes, s'activent l'une après l'autre
// au lieu d'être sautées.

export function watchSections(links, targets) {
  if (!links.length || links.length !== targets.length) return;

  const setActive = (index) => {
    links.forEach((link, i) => {
      link.classList.toggle("is-active", i === index);
      if (i === index) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  };

  const update = () => {
    const vh = window.innerHeight;
    const maxScroll = document.documentElement.scrollHeight - vh;
    // 0 → 1 pendant le dernier écran de scroll
    const end = Math.min(1, Math.max(0, (window.scrollY - (maxScroll - vh)) / vh));
    const limit = vh / 3 + end * (vh * 2) / 3 - 1;
    let index = 0;
    targets.forEach((target, i) => {
      if (target.getBoundingClientRect().top <= limit) index = i;
    });
    setActive(index);
  };

  let frame = 0;
  const onScroll = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}
