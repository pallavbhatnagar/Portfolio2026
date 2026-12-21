/* =========================================================
   Wave 2.0 (works/wave.html) only.
   - The "one app, every broker" demo: brand buttons and feature
     switches change the illustrated phone.
   - One drop: the bar's segments are tabs for the seven stages
     (arrow keys, Home and End move between them).
   - Motion cues, each once as it comes into view: the demo rebrands
     itself, lights run along the lines, and so on (see the end).
   Styles: css/wave.css. Page copy: portfolio-sources/wave/build.js.
   ========================================================= */
(function () {
  "use strict";
  const root = document.querySelector('.cs[data-slug="wave"]');
  if (!root) return;

  let showDemo = null;

  // ---------- One app, every broker ----------
  const demo = root.querySelector(".wv-demo");
  if (demo) {
    const phone = demo.querySelector(".wv-phone");
    const name = phone.querySelector(".wv-ph-name");
    const brands = demo.querySelectorAll(".wv-brands button");
    const setBrand = (b) => {
      brands.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      phone.dataset.brand = b.dataset.brand;
      demo.dataset.brand = b.dataset.brand;
      name.textContent = b.textContent.trim();
    };
    const setSwitch = (s, on) => {
      s.setAttribute("aria-checked", String(on));
      phone.dataset[s.dataset.mod] = on ? "on" : "off";
    };
    brands.forEach((b) => b.addEventListener("click", () => setBrand(b)));
    const switches = demo.querySelectorAll('[role="switch"]');
    switches.forEach((s) => s.addEventListener("click", () => setSwitch(s, s.getAttribute("aria-checked") !== "true")));

    // Shows itself once: the app changes brand and comes back, then a
    // feature goes off and on. Reaching for the controls ends it at once,
    // with everything as the visitor would expect to find it.
    let timers = [];
    let touched = false;
    const stop = () => {
      touched = true;
      if (!timers.length) return;
      timers.forEach(clearTimeout);
      timers = [];
      setBrand(brands[0]);
      switches.forEach((s) => setSwitch(s, true));
    };
    const ctrls = demo.querySelector(".wv-demo-ctrls");
    ["pointerenter", "pointerdown", "focusin"].forEach((ev) => ctrls.addEventListener(ev, stop, { once: true }));
    showDemo = () => {
      if (touched) return;
      const options = demo.querySelector('[data-mod="options"][role="switch"]');
      timers = [
        () => setBrand(brands[1]),
        () => setBrand(brands[2]),
        () => setBrand(brands[0]),
        () => setSwitch(options, false),
        () => setSwitch(options, true),
        () => (timers = []),
      ].map((step, i) => setTimeout(step, i * 900));
    };
  }

  // ---------- One drop: the bar as tabs ----------
  const drop = root.querySelector("[data-wv-drop]");
  if (drop) {
    const tabs = Array.from(drop.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
    const pick = (i, focus) => {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[k]) panels[k].hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => pick(i, false));
      t.addEventListener("keydown", (e) => {
        const last = tabs.length - 1;
        let n = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") n = i === last ? 0 : i + 1;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = i === 0 ? last : i - 1;
        else if (e.key === "Home") n = 0;
        else if (e.key === "End") n = last;
        if (n < 0) return;
        e.preventDefault();
        pick(n, true);
      });
    });
  }

  // ---------- Motion cues ----------
  // The helpers are in js/nudges.js, which loads after this file. Each adds
  // .is-seen once; css/wave.css ("Motion cues") does the moving. Reduced
  // motion or Calm: nothing moves.
  document.addEventListener("DOMContentLoaded", () => {
    const N = window.Nudge;
    if (!N) return;
    const seen = (sel, threshold) => {
      const el = root.querySelector(sel);
      N.once(el, threshold, () => !N.still() && el.classList.add("is-seen"));
      return el;
    };
    seen(".wv-flow", 0.8);
    seen(".wv-spec-axis", 1);
    seen(".wv-drop", 0.7);
    seen(".wv-nav", 0.7);
    seen(".wv-chain .wv-oc.is-new", 0.9);
    seen(".wv-cascade", 0.7);
    // The habit loop goes round once, and keeps going while pointed at.
    const loop = seen(".wv-loop", 0.7);
    if (loop) N.whileOver(loop, undefined, "li:first-child .wv-ic");
    // The four lines are held back only now, so they show without scripts.
    const merge = root.querySelector(".wv-merge");
    if (merge && "IntersectionObserver" in window && !N.still()) {
      merge.classList.add("is-armed");
      N.once(merge, 0.8, () => merge.classList.add("is-seen"));
    }
    if (showDemo) N.whenAtRest(root.querySelector(".wv-phone"), 0.8, 700, () => !N.still() && showDemo());
  });
})();
