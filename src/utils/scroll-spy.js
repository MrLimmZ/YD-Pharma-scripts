// src/utils/scroll-spy.js — repère la section en cours de lecture.
//
// watchSections(links, targets) : à chaque scroll, le lien dont la section
// est passée au-dessus du tiers haut de l'écran reçoit .is-active et
// aria-current="true" ; les autres les perdent.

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
    const limit = window.innerHeight / 3;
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
