/* WealthBasket case study: its own motion cues, on top of the shared ones
   (js/nudges.js, whose helpers it uses). Each plays once, as it comes into
   view; the styles are in css/wealthbasket.css.
     - How a basket works: a light runs along the line, step to step.
     - The two investors: the marker visits trust, then speed, and settles
       between them. Pointing at an investor pulls it to their side (CSS).
     - The project's path is drawn from left to right.
     - The four journeys light up in order; pointing at one turns its number
       into the arrow down to its screens (CSS).
     - The first row of screens gives a little, to show that it slides.
   The app inside an app opens from the outside in with the site's own
   entrance (CSS only). Reduced motion or Calm: nothing moves. */
(() => {
  const N = window.Nudge;
  const page = document.querySelector('.cs[data-slug="wealthbasket"]');
  if (!N || !page) return;
  const $ = (sel) => page.querySelector(sel);
  const seen = (el, threshold) => N.once(el, threshold, () => !N.still() && el.classList.add("is-seen"));
  seen($(".wb-basket"), 0.8);
  seen($(".wb-axis"), 1);
  seen($(".wb-path"), 0.8);

  // Covered only now, so the drawing shows in full without this script.
  const journey = $(".wb-journey");
  if (journey && "IntersectionObserver" in window && !N.still()) {
    journey.classList.add("is-armed");
    N.once(journey, 0.4, () => journey.classList.add("is-seen"));
  }

  const flow = $(".cs-flow");
  const track = flow && flow.querySelector(".cs-flow-track");
  const KEY = "nudged-flow";
  if (track && !N.shown(KEY)) {
    N.whenAtRest(track, 0.6, 500, () => {
      if (N.still() || track.scrollLeft > 2 || !track.animate) return;
      N.markShown(KEY);
      N.give(track, Array.from(track.children).slice(0, 2));
      flow.classList.add("is-seen");
    });
  }
})();
