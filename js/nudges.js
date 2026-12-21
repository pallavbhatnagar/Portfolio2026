/* Small nudges: each plays once, or answers a tap or the pointer.
     - Home on phones: the project row gives a little to the left and
       settles back, to show that it swipes.
     - Home on wide screens: an opening travels once across the closed
       testimonial portraits, to show that they open.
     - Download resume: a tap drops the arrow into its tray, then a tick.
       (The dip on hover is CSS: css/home-layout.css.)
     - Project cards (Home, Works) and the next project: the round arrow
       moves on once as it comes into view, and keeps going while the card
       is pointed at (css/style.css, .is-seen and .is-over).
     - Home facts: the icons move once as they arrive, then again while
       pointed at (css/hero-facts.css).
     - Case studies with their own nudges (js/wealthbasket.js,
       js/wave.js, js/ainn.js, js/atlas.js, js/dotadrafter.js, js/air.js,
       js/barefoot.js) use the helpers here, as window.Nudge.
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
      removeEventListener("scroll", wait, true);
      run();
    };
    addEventListener("scroll", wait, { passive: true, capture: true }); // the page, or its frame beside the chat
    io.observe(el);
  };
  // Two neighbours in a sideways row give a little to the left and settle
  // back, the second a moment after the first. A touch on the row lets
  // them ease back from where they are.
  const give = (row, els) => {
    const moves = els.map((el, i) =>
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
  };
  // .is-over while the mouse is on it. It comes off at the end of a loop,
  // when everything is back in its still pose, so nothing jumps. Where
  // several parts take turns, `lead` is the one whose loop counts.
  const whileOver = (el, ready = () => true, lead = "*") => {
    let over = false;
    const start = () => {
      if (!over || still() || !ready()) return;
      if (el.classList.contains("is-over")) return;
      el.classList.remove("is-seen");
      void el.offsetWidth; // a loop that has just played once starts afresh
      el.classList.add("is-over");
    };
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      over = true;
      start();
    });
    el.addEventListener("pointerleave", () => {
      over = false;
    });
    el.addEventListener("animationiteration", (e) => {
      if (!over && /-loop$/.test(e.animationName) && e.target.matches(lead)) el.classList.remove("is-over");
    });
    return start;
  };

  // A page's cues (css/cues.css): each figure plays once, when the page
  // comes to rest with it in view, and again while the mouse is on it. `parts` are
  // [selector, kind, starts at (s), then each next one (s), "over"]:
  //   beat, swell, lift, nod, pop, fill   see css/cues.css
  //   run    a dot is put inside the element; the page's CSS places it
  //   land   small marks that land in turn as they scroll in (step in ms);
  //          big fields of them stay whole on touch screens, for the scroll
  //   own    the page's CSS animates it
  // "over": only while pointed at. `t` must outlast the last part.
  const touch = matchMedia("(hover: none)").matches;
  const cues = (page, list) =>
    list.forEach(({ fig, t = 3, hold, view = 0.7, parts }) =>
      page.querySelectorAll(fig).forEach((el, n) => {
        const moving = [];
        parts.forEach(([sel, kind, from = 0, step = 0, over]) =>
          el.querySelectorAll(sel).forEach((part, k, all) => {
            if (kind === "land") {
              if (touch && all.length > 40) return;
              part.classList.add("cue-land");
              part.style.setProperty("--k", k);
              part.style.setProperty("--step", step + "ms");
              return;
            }
            let on = part;
            if (kind === "run") {
              on = document.createElement("i");
              on.setAttribute("aria-hidden", "true");
              part.prepend(on);
            } else if (kind === "own") part.style.setProperty("--k", k);
            on.classList.add(kind === "run" ? "cue-dot" : "cue-" + kind);
            if (over) on.classList.add("cue-over");
            moving.push([on, from + k * step]);
          }),
        );
        if (!moving.length) return;
        // The first to move is the one whose loop counts.
        const start = Math.min(...moving.map((m) => m[1]));
        moving.forEach(([part, at]) => part.style.setProperty("--at", (at - start).toFixed(3) + "s"));
        moving.find((m) => m[1] === start)[0].classList.add("cue-lead");
        el.style.setProperty("--t", t + "s");
        if (hold !== undefined) el.style.setProperty("--hold", (typeof hold === "function" ? hold(n) : hold) + "s");
        el.classList.add("cue");
        // A figure taller than the screen can't show all of itself at once.
        whenAtRest(el, Math.min(view, (0.7 * innerHeight) / (el.offsetHeight || 1)), 150, () => {
          if (!still() && !el.classList.contains("is-over")) el.classList.add("is-seen");
        });
        whileOver(el, undefined, ".cue-lead");
      }),
    );

  // A control that shows once what it does. It stops, and puts back what it
  // had, as soon as the control is reached. `live` keeps quiet meanwhile.
  const demo = (ctrls, steps, every, live) => {
    let timers = [];
    let touched = false;
    const end = () => {
      timers.forEach(clearTimeout);
      timers = [];
      if (live) live.setAttribute("aria-live", "polite");
    };
    const stop = () => {
      touched = true;
      if (!timers.length) return;
      end();
      steps[steps.length - 1]();
    };
    ["pointerenter", "pointerdown", "focusin"].forEach((ev) => ctrls.addEventListener(ev, stop, { once: true }));
    whenAtRest(ctrls, 0.8, 800, () => {
      if (touched || still()) return;
      if (live) live.setAttribute("aria-live", "off");
      timers = [...steps, end].map((step, i) => setTimeout(step, i * every));
    });
  };

  window.Nudge = { still, once, shown, markShown, whenAtRest, give, whileOver, cues, demo };

  // The round arrows. Cards that arrive together go one after another.
  const cards = document.querySelectorAll(".proj-tiles .pt, .wk-card, .cs-next");
  if (cards.length) {
    cards.forEach((c) => whileOver(c));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (list) => {
          list
            .filter((e) => e.isIntersecting)
            .forEach((e, i) => {
              io.unobserve(e.target);
              const card = e.target.closest(".pt, .wk-card, .cs-next");
              if (still() || card.classList.contains("is-over")) return;
              card.style.setProperty("--go", i);
              card.classList.add("is-seen");
            });
        },
        { threshold: 1, rootMargin: "0px 0px -8% 0px" },
      );
      cards.forEach((c) => {
        const arrow = c.querySelector(".pt-go, .wk-cta, .cs-next-arrow");
        if (arrow) io.observe(arrow);
      });
    }
  }

  // The Home facts: pointing at one starts its icon again, once the row's
  // own arrival is over.
  const facts = document.querySelector(".fl-row");
  if (facts) {
    const starts = Array.from(facts.children, (li) => whileOver(li, () => facts.classList.contains("is-settled")));
    facts.addEventListener("animationend", (e) => {
      if (e.animationName !== "fi-show") return;
      facts.classList.add("is-settled");
      starts.forEach((s) => s());
    });
  }

  // The project row (phones): the cards move, not the scroll position, so
  // the row's snapping never fights it.
  const row = document.querySelector(".proj-tiles");
  const ROW = "nudged-projects";
  if (row && matchMedia("(max-width: 640px)").matches && !shown(ROW)) {
    row.addEventListener("scroll", () => row.scrollLeft > 40 && markShown(ROW), { passive: true });
    const card = row.querySelector(".pt");
    whenAtRest(card, 0.6, 500, () => {
      if (still() || shown(ROW) || row.scrollLeft > 2 || !card.animate) return;
      markShown(ROW);
      give(row, Array.from(row.children).slice(0, 2));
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
})();
