/* Small nudges: each plays once or answers a tap, none of them loop.
     - Home on phones: the project row gives a little to the left and
       settles back, to show that it swipes.
     - Home on wide screens: an opening travels once across the closed
       testimonial portraits, to show that they open.
     - Download resume: a tap drops the arrow into its tray, then a tick.
       (The dip on hover is CSS: css/home-layout.css.)
     - Case studies: the next project's arrow moves on once, when it comes
       into view (css/style.css, .cs-next.is-seen).
   The Home facts' icons have theirs in css/hero-facts.css.
   Reduced motion or Calm: nothing moves. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduce.matches || root.dataset.motion === "calm";
  const once = (el, threshold, run) => {
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (list) => {
        if (!list.some((e) => e.isIntersecting)) return;
        io.disconnect();
        run();
      },
      { threshold },
    );
    io.observe(el);
  };

  // Shown once a visit.
  const shown = (key) => {
    try {
      return sessionStorage.getItem(key) === "1";
    } catch (e) {
      return false; // private mode
    }
  };
  const markShown = (key) => {
    try {
      sessionStorage.setItem(key, "1");
    } catch (e) {
      /* private mode */
    }
  };
  // Runs once the element is in view and the page has stopped moving for
  // `rest` ms, so it is never spent while someone is scrolling past.
  const whenAtRest = (el, threshold, rest, run) => {
    if (!el || !("IntersectionObserver" in window)) return;
    let t = 0,
      inView = false;
    const wait = () => {
      clearTimeout(t);
      if (inView) t = setTimeout(go, rest);
    };
    const io = new IntersectionObserver(
      (list) => {
        inView = list[list.length - 1].isIntersecting;
        wait();
      },
      { threshold },
    );
    const go = () => {
      io.disconnect();
      removeEventListener("scroll", wait);
      run();
    };
    addEventListener("scroll", wait, { passive: true });
    io.observe(el);
  };

  // The project row (phones): the cards move, not the scroll position, so
  // the row's snapping never fights it. The first card leads and the next
  // follows a moment later. A touch lets it ease back from where it is.
  const row = document.querySelector(".proj-tiles");
  const ROW = "nudged-projects";
  if (row && matchMedia("(max-width: 640px)").matches && !shown(ROW)) {
    row.addEventListener("scroll", () => row.scrollLeft > 40 && markShown(ROW), { passive: true });
    const card = row.querySelector(".pt");
    whenAtRest(card, 0.6, 500, () => {
      if (still() || shown(ROW) || row.scrollLeft > 2 || !card.animate) return;
      markShown(ROW);
      const moves = Array.from(row.children)
        .slice(0, 2)
        .map((el, i) =>
          el.animate(
            [
              { translate: "0", easing: "cubic-bezier(0.33, 0, 0.2, 1)" },
              { translate: "-1.75rem", offset: 0.4, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
              { translate: "0" },
            ],
            { duration: 1250, delay: i * 50 },
          ),
        );
      const letGo = () =>
        moves.forEach((m) => {
          if (m.playState !== "running") return;
          const el = m.effect.target;
          const from = getComputedStyle(el).translate;
          m.cancel();
          el.animate([{ translate: from }, { translate: "0" }], {
            duration: 220,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          });
        });
      row.addEventListener("pointerdown", letGo, { once: true, passive: true });
    });
  }

  // The testimonial strip (wide screens): the closed portraits open and
  // close in one wave. What one gains the other two give up, so the video
  // beside them never changes size.
  const strip = document.querySelector(".tstrip");
  const STRIP = "nudged-strip";
  if (strip && !shown(STRIP)) {
    whenAtRest(strip, 0.6, 1200, () => {
      if (still() || !strip.animate || strip.matches(":hover, :focus-within")) return;
      const closed = Array.from(strip.querySelectorAll(".tpanel:not(.is-active)"));
      if (closed.length < 2) return;
      markShown(STRIP);
      const STEPS = 40,
        GAIN = 0.75;
      const ease = (x) => (1 - Math.cos(Math.PI * x)) / 2;
      const frames = closed.map(() => []);
      for (let s = 0; s <= STEPS; s++) {
        const p = s / STEPS;
        // the wave's centre, from before the first panel to past the last
        const at = -1.6 + (closed.length + 2.2) * (0.35 * p + 0.65 * ease(p));
        const lift = closed.map(
          (_, i) => Math.max(0, Math.cos((Math.min(1.6, Math.abs(i - at)) / 1.6) * Math.PI) + 1) / 2,
        );
        const mean = lift.reduce((a, b) => a + b, 0) / lift.length;
        lift.forEach((l, i) => frames[i].push({ flexGrow: 1 + GAIN * (l - mean) }));
      }
      const moves = closed.map((el, i) => el.animate(frames[i], { duration: 1700 }));
      // Pointing at the strip or tabbing into it: each panel carries on
      // from the width it has now, through its own transition.
      const stop = () =>
        moves.forEach((m) => {
          if (m.playState !== "running") return;
          const el = m.effect.target;
          const now = getComputedStyle(el).flexGrow;
          el.style.transition = "none";
          el.style.flexGrow = now;
          m.cancel();
          void el.offsetWidth;
          el.style.transition = "";
          el.style.flexGrow = "";
        });
      ["pointerover", "focusin"].forEach((ev) => strip.addEventListener(ev, stop, { once: true, capture: true }));
    });
  }

  // Download resume: arrow into the tray, a tick for two seconds, then back.
  const resume = document.querySelector(".hc-resume");
  if (resume) {
    let t = 0;
    resume.addEventListener("click", () => {
      resume.classList.add("is-done");
      clearTimeout(t);
      t = setTimeout(() => resume.classList.remove("is-done"), 2400);
    });
  }

  // Next project: the arrow leaves through the top right and comes back in.
  const next = document.querySelector(".cs-next");
  once(next, 0.6, () => {
    if (!still()) next.classList.add("is-seen");
  });
})();
