/* Zacks Insight case study (works/zacksinsight.html) only.
   - before and after: the range (or a drag anywhere on the frame) moves the
     divider; it sweeps once to show it moves, when the page rests on it
   - three screens behind tabs (arrow keys move between tabs); on the answer,
     numbered parts and the list under it point at each other, and a number
     in the list scrolls the frame to its part
   - the four onboarding questions: tap an answer, Next and Back; it plays
     once through by itself, and stops as soon as it's touched
   - the four places a plan limit is reached, as tabs that play once
   - the impact drawings (a mark per screen) and the motion cues: figures
     play once as they come into view, and again while pointed at
     (js/nudges.js, css/cues.css)
   (Screens open in the shared viewer, js/viewer.js.)
   With motion reduced (or Calm) nothing plays by itself and changes are
   instant. The drawings repeat text that's already on the page, so they
   are hidden from screen readers. */
(() => {
  const root = document.querySelector(".cs.zk");
  if (!root) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduce.matches || document.documentElement.dataset.motion === "calm";
  const nudge = () => window.Nudge;

  // ---------- Units: one mark per screen, one per product area ----------
  root.querySelectorAll(".zk-units[data-n]").forEach((box) => {
    box.innerHTML = "<i></i>".repeat(Number(box.dataset.n));
  });
  root.querySelectorAll(".zk-grow i").forEach((m, k) => m.style.setProperty("--k", k));

  // ---------- Tabs (shared by the screens and the limits) ----------
  // Arrow keys, Home and End move between tabs; the chosen tab's panel shows.
  const tabs = (list, onPick) => {
    const btns = Array.from(list.querySelectorAll('[role="tab"]'));
    const pick = (i, focus) => {
      btns.forEach((b, j) => {
        const on = j === i;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        const pane = document.getElementById(b.getAttribute("aria-controls"));
        if (pane) {
          pane.hidden = !on;
          pane.classList.toggle("is-on", on);
        }
      });
      if (focus) btns[i].focus();
      if (onPick) onPick(i);
    };
    btns.forEach((b, i) => {
      b.addEventListener("click", () => pick(i));
      b.addEventListener("keydown", (e) => {
        const n = btns.length;
        const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        pick(to, true);
      });
    });
    return { pick, btns };
  };

  // ---------- Before and after ----------
  root.querySelectorAll("[data-ba]").forEach((fig) => {
    const range = fig.querySelector(".zk-ba-range");
    const set = (v) => {
      fig.style.setProperty("--x", v + "%");
      range.value = String(Math.round(v));
    };
    let touched = false;
    range.addEventListener("input", () => {
      touched = true;
      set(Number(range.value));
    });
    ["pointerdown", "focusin"].forEach((ev) => fig.addEventListener(ev, () => (touched = true)));
    // Show once that it moves: a slow sweep each way, back to the middle.
    const sweep = () => {
      if (touched || still()) return;
      const keys = [50, 80, 20, 50];
      const each = 900;
      const t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = (now) => {
        if (touched) return;
        const p = (now - t0) / each;
        const seg = Math.floor(p);
        if (seg >= keys.length - 1) return set(50);
        const a = keys[seg];
        const b = keys[seg + 1];
        set(a + (b - a) * ease(p - seg));
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    document.addEventListener("DOMContentLoaded", () => {
      const N = nudge();
      if (N) N.whenAtRest(fig, 0.7, 500, sweep);
    });
  });

  // ---------- Three screens, and the numbered parts ----------
  const screens = root.querySelector("[data-screens]");
  if (screens) {
    const tablist = screens.querySelector(".zk-tabs");
    const ink = tablist.querySelector(".zk-tabs-ink");
    const scroller = screens.querySelector(".zk-scroll");
    const placeInk = () => {
      const b = tablist.querySelector('[aria-selected="true"]');
      if (!b || !ink) return;
      ink.style.setProperty("--l", b.offsetLeft + "px");
      ink.style.setProperty("--w", b.offsetWidth + "px");
      ink.style.top = b.offsetTop + "px";
      ink.style.height = b.offsetHeight + "px";
    };
    const t = tabs(tablist, (i) => {
      placeInk();
      screens.classList.toggle("is-answer", i === 0);
      scroller.scrollTop = 0;
    });
    screens.classList.add("is-answer");
    placeInk();
    window.addEventListener("resize", placeInk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInk);
    if ("ResizeObserver" in window) new ResizeObserver(placeInk).observe(tablist);

    const spots = Array.from(screens.querySelectorAll(".zk-spot"));
    const keys = Array.from(screens.querySelectorAll(".zk-legend [data-spot]"));
    spots.forEach((s, n) => s.style.setProperty("--n", n));
    const light = (id) => {
      spots.forEach((s) => s.classList.toggle("is-on", s.dataset.spot === id));
      keys.forEach((k) => k.classList.toggle("is-on", k.dataset.spot === id));
    };
    const goTo = (id) => {
      if (t.btns[0].getAttribute("aria-selected") !== "true") t.pick(0);
      const s = spots.find((x) => x.dataset.spot === id);
      if (!s) return;
      const top = s.offsetTop - scroller.clientHeight * 0.35;
      scroller.scrollTo({ top: Math.max(0, top), behavior: still() ? "auto" : "smooth" });
      light(id);
    };
    keys.forEach((k) => {
      k.addEventListener("click", () => goTo(k.dataset.spot));
      k.addEventListener("pointerenter", () => light(k.dataset.spot));
      k.addEventListener("focus", () => light(k.dataset.spot));
    });
    spots.forEach((s) => {
      s.addEventListener("click", () => light(s.dataset.spot));
      s.addEventListener("pointerenter", () => light(s.dataset.spot));
      s.addEventListener("focus", () => light(s.dataset.spot));
    });
    screens.querySelector(".zk-legend").addEventListener("pointerleave", () => light(""));
  }

  // ---------- Onboarding: four questions, one tap each ----------
  const onb = root.querySelector("[data-onb]");
  if (onb) {
    const steps = Array.from(onb.querySelectorAll(".zk-onb-step"));
    const dots = Array.from(onb.querySelectorAll(".zk-onb-dots i"));
    const count = onb.querySelector(".zk-onb-count b");
    const back = onb.querySelector('[data-go="-1"]');
    const next = onb.querySelector('[data-go="1"]');
    let at = 0;
    const show = (i, dir) => {
      at = Math.max(0, Math.min(steps.length - 1, i));
      onb.dataset.dir = String(dir || 1);
      steps.forEach((s, j) => s.classList.toggle("is-on", j === at));
      dots.forEach((d, j) => d.classList.toggle("is-on", j <= at));
      count.textContent = String(at + 1);
      back.disabled = at === 0;
      next.textContent = at === steps.length - 1 ? "Start over" : "Next";
    };
    const choose = (btn) => {
      btn
        .closest(".zk-onb-opts")
        .querySelectorAll("button")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    };
    const reset = () => {
      onb.querySelectorAll(".zk-onb-opts button").forEach((b) => b.setAttribute("aria-pressed", "false"));
      show(0, -1);
    };
    onb.querySelectorAll(".zk-onb-opts button").forEach((b) => b.addEventListener("click", () => choose(b)));
    back.addEventListener("click", () => show(at - 1, -1));
    next.addEventListener("click", () => (at === steps.length - 1 ? reset() : show(at + 1, 1)));
    show(0);
    // Played once: an answer is picked on each question in turn, then it
    // goes back to the start, as it was.
    const pickIn = (i, n) => () => {
      show(i, 1);
      setTimeout(() => {
        if (steps[i].classList.contains("is-on")) choose(steps[i].querySelectorAll(".zk-onb-opts button")[n]);
      }, 450);
    };
    document.addEventListener("DOMContentLoaded", () => {
      const N = nudge();
      if (N)
        N.demo(
          onb,
          [pickIn(0, 1), pickIn(1, 1), pickIn(2, 0), pickIn(3, 1), reset],
          1500,
          onb.querySelector("[aria-live]"),
        );
    });
  }

  // ---------- Plan limits: four places ----------
  const limits = root.querySelector("[data-limits]");
  if (limits) {
    const t = tabs(limits.querySelector(".zk-seg"));
    document.addEventListener("DOMContentLoaded", () => {
      const N = nudge();
      if (N) N.demo(limits, [() => t.pick(1), () => t.pick(2), () => t.pick(3), () => t.pick(0)], 2200);
    });
  }

  // ---------- Motion cues ----------
  document.addEventListener("DOMContentLoaded", () => {
    const N = nudge();
    if (!N) return;
    N.cues(root, [
      { fig: ".zk-brief", parts: [[".zk-bubble", "beat"]] },
      // one page, then the stages it grew into, in turn
      { fig: ".zk-scope", t: 3.4, parts: [[".zk-scope-n", "beat", 0, 0.35]] },
      { fig: ".zk-method", t: 2.4, parts: [[".zk-method-ic", "beat"]] },
      { fig: ".zk-rule", t: 2.4, parts: [[".zk-rule-ic", "beat"]] },
      { fig: ".zk-ins", t: 2.4, parts: [[".zk-impl-k svg", "nod"]] },
      // the six parts of the page, lit in turn with their line in the list
      { fig: ".zk-outline", t: 4.2, hold: 0.6, parts: [[".zk-page i", "own"]] },
      // a visitor travelling the demo, step by step
      {
        fig: ".zk-flow",
        t: 4.6,
        hold: 0.8,
        view: 0.8,
        parts: [["li:not(:last-child)", "run", 0, 0.6]],
      },
      { fig: ".zk-stat.is-hero", t: 3, parts: [[".zk-grow i:first-child", "beat"]] },
      { fig: ".zk-stat", t: 2.6, parts: [[".zk-units i", "land", 0, 6]] },
      { fig: ".zk-stat", t: 2.6, parts: [[".zk-zero b", "beat", 0.3]] },
    ]);
    // The outline's list numbers share each band's place in the loop.
    root.querySelectorAll(".zk-outline-list li").forEach((li, k) => li.style.setProperty("--k", k));
  });
})();
