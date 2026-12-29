/* Page transitions (CSS: "Page transitions" in style.css). Between pages of
   the site the browser animates the change itself (cross-document View
   Transitions: Chrome, Edge, Safari 18.2+; others simply load the page).

   Forward: the new page rises in under a gentle curved edge that flattens as
   it arrives, while the old page settles back. Back (the browser's back
   button): the reverse, the page sinks away and the one before returns.
   A project card opened from Home or Work grows into its case study's
   cover. The nav stays still throughout.

   Calm or reduced motion: no transition, the page simply loads. Loaded in
   the head (not deferred) so the listeners are in place before the first
   frame of the new page. */
(() => {
  if (!("onpagereveal" in window)) return;
  // Calm, reduced motion, or a phone (no page transition there; CSS too).
  const still = () => matchMedia("(prefers-reduced-motion: reduce), (max-width: 640px)").matches;
  const KEY = "pt-cover";
  const clean = (u) => {
    try {
      return new URL(u, location.href).pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
    } catch (e) {
      return "";
    }
  };
  // Only the part of a card that's on screen can grow; one that has
  // scrolled away would fly in from nowhere.
  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  };

  // Leaving a page: name the card picture that was clicked, if any.
  window.addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    if (still()) {
      e.viewTransition.skipTransition();
      return;
    }
    try {
      sessionStorage.removeItem(KEY);
    } catch (err) {
      /* private mode */
    }
    const to = e.activation && e.activation.entry && clean(e.activation.entry.url);
    if (!to || !/^\/works\/[\w-]+$/.test(to) || e.activation.navigationType === "traverse") return;
    const link = Array.from(document.querySelectorAll(".project-link, .wk-card")).find(
      (a) => clean(a.getAttribute("href")) === to,
    );
    const media = link && (link.closest(".pt") || link).querySelector(".pt-media, .wk-media");
    if (!media || !onScreen(media)) return;
    media.style.viewTransitionName = "pt-cover";
    try {
      sessionStorage.setItem(KEY, to);
    } catch (err) {
      /* private mode */
    }
  });

  // Warm-up: the cover is photographed the moment the case study first
  // paints, so if its picture is still downloading the card grows into an
  // empty frame. When a card is pointed at, focused or touched, fetch its
  // page and load the cover picture ahead (both then come from the cache).
  const warmed = new Set();
  const warm = (e) => {
    const a = e.target.closest && e.target.closest(".project-link, .wk-card");
    if (!a || still()) return;
    const to = clean(a.getAttribute("href"));
    if (!/^\/works\/[\w-]+$/.test(to) || warmed.has(to)) return;
    if (navigator.connection && navigator.connection.saveData) return;
    warmed.add(to);
    fetch(to)
      .then((r) => (r.ok ? r.text() : ""))
      .then((html) => {
        const at = html.indexOf('class="cs-cover"');
        if (at < 0) return;
        const m = /(?:poster|src)="([^"]+\.(?:webp|avif|jpe?g|png))"/.exec(html.slice(at, at + 3000));
        if (!m) return;
        const img = new Image();
        img.fetchPriority = "high";
        img.src = new URL(m[1], location.href).href;
      })
      .catch(() => {});
  };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("focusin", warm);
  document.addEventListener("touchstart", warm, { passive: true });

  // Arriving: back or forward, and the cover that answers the card.
  window.addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    if (still()) {
      e.viewTransition.skipTransition();
      return;
    }
    // The page's own load-in (case study title lines, cover wipe) would
    // play on top of the transition; the transition is the arrival.
    document.documentElement.classList.add("pt-in");
    const nav = window.navigation && navigation.activation;
    if (nav && nav.navigationType === "traverse" && nav.from && nav.entry && nav.entry.index < nav.from.index) {
      e.viewTransition.types.add("back");
    }
    let want = null;
    try {
      want = sessionStorage.getItem(KEY);
      sessionStorage.removeItem(KEY);
    } catch (err) {
      /* private mode */
    }
    if (want && want === clean(location.href)) {
      const cover = document.querySelector(".cs-cover");
      if (cover) {
        cover.style.viewTransitionName = "pt-cover";
        e.viewTransition.finished.finally(() => {
          cover.style.viewTransitionName = "";
        });
      }
    }
  });
})();
