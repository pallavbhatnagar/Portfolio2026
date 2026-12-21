/* Atlas Design System case study (the locked page) only:
   - the brand token demo: point one primitive at another step, and the
     drawn screen follows, with the contrast of white text on it
   - the Button playground: six properties, with Atlas's sizes, minimum
     widths and rules read out as they change
   - the AI streaming states, stepping through while the chat is on screen
     (still under reduced motion and Calm)
   - the Figma buttons, which wait for a real link
   - motion cues: the two demos show themselves once, and the figures
     play as they come into view (see the end) */
(() => {
  const page = document.querySelector("main.at");
  if (!page) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Figma link: does nothing until the URL is set ----------
  page.querySelectorAll("a[data-figma]").forEach((a) => {
    if (a.getAttribute("href") !== "#") return;
    a.addEventListener("click", (e) => e.preventDefault());
  });

  // A demo that shows itself once, step after step. Reaching for its
  // controls ends it at once, back at the start. The spoken read-out keeps
  // quiet meanwhile.
  const showOnce = (ctrls, live, steps, reset, every) => {
    let timers = [];
    let touched = false;
    const end = () => {
      timers.forEach(clearTimeout);
      timers = [];
      live.setAttribute("aria-live", "polite");
    };
    const stop = () => {
      touched = true;
      if (!timers.length) return;
      end();
      reset();
    };
    ["pointerenter", "pointerdown", "focusin"].forEach((ev) => ctrls.addEventListener(ev, stop, { once: true }));
    return () => {
      if (touched) return;
      live.setAttribute("aria-live", "off");
      timers = [...steps, end].map((step, i) => setTimeout(step, i * every));
    };
  };
  const demos = [];

  // ---------- Brand token ----------
  page.querySelectorAll("[data-alias]").forEach((fig) => {
    const ui = fig.querySelector(".at-alias-ui");
    const chain = fig.querySelector("[data-chain]");
    const cr = fig.querySelector("[data-cr]");
    const lv = fig.querySelector("[data-lv-out]");
    const btns = [...fig.querySelectorAll("[data-brand]")];
    const path = fig.querySelector(".at-chain");
    const pick = (b) => {
      btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      ui.style.setProperty("--brand", b.dataset.brand);
      chain.textContent = b.dataset.name;
      cr.textContent = b.dataset.r + ":1";
      lv.textContent = b.dataset.lv;
      // the value runs down the chain (css, .at-chain)
      path.classList.remove("is-seen");
      void path.offsetWidth;
      path.classList.add("is-seen");
    };
    btns.forEach((b) => b.addEventListener("click", () => pick(b)));
    const first = btns.find((b) => b.getAttribute("aria-pressed") === "true");
    const others = btns.filter((b) => b !== first).reverse();
    demos.push([
      ui,
      showOnce(
        fig.querySelector(".at-alias-ctrl"),
        cr.closest("[aria-live]"),
        [...others, first].map((b) => () => pick(b)),
        () => pick(first),
        1500,
      ),
    ]);
  });

  // ---------- Button playground ----------
  const H = { XS: 24, S: 32, M: 36, L: 40, XL: 56 };
  const USE = { M: "Tables and cards", L: "Forms", XL: "Prominent calls to action" };
  page.querySelectorAll("[data-play]").forEach((fig) => {
    const btn = fig.querySelector("[data-btn]");
    const name = fig.querySelector("[data-vname]");
    const spec = (k) => fig.querySelector(`[data-spec="${k}"]`);
    const row = (k) => fig.querySelector(`[data-spec-row="${k}"]`);
    const label = btn.querySelector(".b-l");
    const groups = {};
    fig.querySelectorAll(".at-prop").forEach((g) => (groups[g.dataset.k] = g));
    const state = {};
    Object.entries(groups).forEach(([k, g]) => {
      state[k] = g.querySelector('[aria-pressed="true"]').dataset.v;
    });
    const order = [
      ["h", "Hierarchy"],
      ["st", "State"],
      ["sz", "Size"],
      ["ic", "Icon"],
      ["ty", "Type"],
      ["sh", "Shape"],
    ];
    const render = () => {
      const ai = state.ty === "AI";
      const only = state.ic === "Icon only";
      Object.entries(state).forEach(([k, v]) => btn.setAttribute("data-" + k, v));
      btn.style.setProperty("--h", H[state.sz]);
      label.textContent = ai ? "Ask AI" : "Export report";
      // AI sits outside the hierarchy.
      groups.h.classList.toggle("is-off", ai);
      groups.h.querySelectorAll("button").forEach((b) => (b.disabled = ai));
      name.textContent = order
        .filter(([k]) => !(ai && k === "h"))
        .map(([k, n]) => `${n}=${state[k]}`)
        .join(", ");
      spec("h").textContent = H[state.sz] + " px";
      spec("mw").textContent = only ? "None, icon only" : state.sz === "XL" || state.sz === "L" ? "80 px" : "64 px";
      row("use").hidden = !USE[state.sz];
      spec("use").textContent = USE[state.sz] || "";
      spec("rule").textContent = only
        ? "Needs an ARIA label"
        : state.st === "Disabled"
          ? "Sets aria-disabled"
          : ai
            ? "Outside the hierarchy, in the AI purple"
            : state.ic === "None"
              ? "1 to 3 words, sentence case"
              : "16 px icon, 4 px gap";
    };
    const mark = (k, v) => {
      state[k] = v;
      groups[k].querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === v)));
    };
    const pick = (k, v) => {
      mark(k, v);
      // A type brings its own shape: System is rectangular, Marketing rounded.
      if (k === "ty" && v !== "AI") mark("sh", v === "Marketing" ? "Rounded" : "Rectangle");
      render();
    };
    Object.entries(groups).forEach(([k, g]) => {
      g.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => pick(k, b.dataset.v)));
    });
    render();
    const start = { ...state };
    const reset = () => {
      Object.entries(start).forEach(([k, v]) => mark(k, v));
      render();
    };
    demos.push([
      fig.querySelector(".at-stage-box"),
      showOnce(
        fig.querySelector(".at-props"),
        name.closest("[aria-live]"),
        [
          ["h", "Secondary"],
          ["sz", "XL"],
          ["ty", "Marketing"],
          ["ty", "AI"],
        ]
          // on a phone the AI rule takes a second line, which would push the controls down
          .filter(([, v]) => v !== "AI" || !matchMedia("(max-width: 640px)").matches)
          .map(
            ([k, v]) =>
              () =>
                pick(k, v),
          )
          .concat(reset),
        reset,
        1000,
      ),
    ]);
  });

  // ---------- AI streaming states ----------
  const stream = page.querySelector(".at-stream");
  if (stream && "IntersectionObserver" in window) {
    const steps = [...stream.children];
    let at = 1;
    let timer = 0;
    const show = (i) =>
      steps.forEach((s, j) => {
        s.classList.toggle("is-done", j < i);
        s.classList.toggle("is-now", j === i);
      });
    const stop = () => {
      clearInterval(timer);
      timer = 0;
    };
    const start = () => {
      if (timer || reduce.matches) return;
      timer = setInterval(() => {
        if (document.documentElement.dataset.motion === "calm") return;
        at = (at + 1) % (steps.length + 1);
        show(at);
      }, 1400);
    };
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop()))).observe(stream);
    const onMotion = () => {
      if (reduce.matches) {
        stop();
        at = 1;
        show(1);
      }
    };
    if (reduce.addEventListener) reduce.addEventListener("change", onMotion);
  }

  // ---------- Motion cues ----------
  // Each figure plays once as it comes into view, and most of them again
  // while the mouse is on them; css/atlas.css ("Motion cues") does the
  // moving. The helpers are in js/nudges.js, which loads after this file.
  // Reduced motion or Calm: nothing moves.
  const all = (sel) => Array.from(page.querySelectorAll(sel));
  const number = (els) => els.forEach((el, i) => el.style.setProperty("--k", i));
  number(all(".at-space li i"));
  all(".at-waffle, .at-par, .at-bars").forEach((box) => number(Array.from(box.querySelectorAll("i"))));
  // the lowest contrast lands first
  number(
    all(".cp-dot").sort(
      (a, b) => parseFloat(a.style.getPropertyValue("--x")) - parseFloat(b.style.getPropertyValue("--x")),
    ),
  );

  document.addEventListener("DOMContentLoaded", () => {
    const N = window.Nudge;
    if (!N) return;
    demos.forEach(([el, show]) => N.whenAtRest(el, 0.9, 700, () => !N.still() && show()));

    const run = (el) => {
      const dot = document.createElement("i");
      dot.className = "at-run";
      dot.setAttribute("aria-hidden", "true");
      el.prepend(dot);
    };
    all(".at-ba-arrow, .at-tiers > ol > li:not(:last-child), .at-chain li:not(:last-child)").forEach(run);
    all(".at-truth-mid").forEach((el) => (run(el), run(el)));

    // Parts that take turns: all of them within `span` seconds.
    const turns = (els, span) =>
      els.forEach((el, i) => el.style.setProperty("--at", ((i / els.length) * span).toFixed(3) + "s"));
    all(".at-ba-row").forEach((row) => {
      const [before, after] = row.querySelectorAll(".at-ba-side");
      turns(Array.from(before.querySelectorAll("i, .at-ba-says span")), 1);
      turns(Array.from(after.querySelectorAll(".b, i, .at-ba-says span")), 0.4);
    });
    all(".at-combo").forEach((el) => turns(Array.from(el.querySelectorAll(".at-combo-eq :is(span, b)")), 1.5));
    all(".at-g").forEach((el) =>
      ["tbody tr", ".g-al", ".g-chips > span", ".g-step i", ".g-cal :is(.is-a, .is-in, .is-z)"].forEach((s) =>
        turns(Array.from(el.querySelectorAll(s)), 1),
      ),
    );
    [".at-flow li", ".at-dep li", ".at-bp-track span", ".at-anat-key > div"].forEach((s) => number(all(s)));

    // [figure, how much of it must be in view, the part whose loop counts]
    [
      [".at-ba-row", 0.8, ".at-ba-side:first-child :is(i, span):first-child"],
      [".at-ins article", 0.9, "svg"],
      [".at-tiers", 0.7, "ol > li:first-child"],
      [".at-anat", 0.6],
      [".at-combo", 0.8, ".at-combo-eq span:first-child"],
      [".at-bp", 0.7, ".at-bp-track span:first-child"],
      [".at-truth", 0.6, ".at-truth-col"],
      [".at-flow", 0.5, "li:first-child"],
      [".at-dep", 0.9, "li:first-child"],
      [".at-g", 0.8, "*"],
    ].forEach(([sel, threshold, lead]) =>
      all(sel).forEach((el) => {
        N.once(el, threshold, () => {
          if (!N.still() && !el.classList.contains("is-over")) el.classList.add("is-seen");
        });
        if (lead) N.whileOver(el, undefined, lead);
      }),
    );
  });
})();
