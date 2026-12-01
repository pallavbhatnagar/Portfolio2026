/* About, "Outside the brief" (css/bento.css).
   Tablets and desktops get the bento (.off-bento); phones get the two
   original cards (.off-phone). The page has one video player and one book
   shelf, so their scripts (script.js 18, about-extra.js) wire them once;
   this moves them to whichever layout shows, next to its <i data-home>
   marker. */
(() => {
  const bento = document.querySelector(".off-bento");
  const phone = document.querySelector(".off-phone");
  if (!bento || !phone) return;

  // The player and the shelf follow the layout.
  const parts = { video: document.querySelector(".om-video"), shelf: document.querySelector(".bm") };
  const mq = matchMedia("(max-width: 640px)");
  const place = () => {
    const host = mq.matches ? phone : bento;
    Object.entries(parts).forEach(([k, el]) => {
      const mark = host.querySelector(`[data-home="${k}"]`);
      if (el && mark && mark.nextElementSibling !== el) mark.after(el);
    });
  };
  place();
  mq.addEventListener("change", place);
  // A safety net for rotating a phone or resizing a window across 640px.
  addEventListener("resize", place);
})();

/* About, "Who you'd be working with" on phones: the tools and the
   teammates (.im-foot) come after the cards, under "After handoff";
   wider screens keep them in the intro, beside the cards. */
(() => {
  const copy = document.querySelector("#working .im-copy");
  const foot = copy && copy.querySelector(".im-foot");
  const grid = document.querySelector("#working .im-grid");
  if (!foot || !grid) return;
  const mq = matchMedia("(max-width: 640px)");
  const place = () => {
    if (mq.matches) {
      if (grid.nextElementSibling !== foot) grid.after(foot);
    } else if (foot.parentElement !== copy) copy.append(foot);
  };
  place();
  mq.addEventListener("change", place);
  addEventListener("resize", place);
})();
