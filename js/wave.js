/* =========================================================
   Wave 2.0 (works/wave.html) only.
   - The "one app, every broker" demo: brand buttons and feature
     switches change the illustrated phone.
   - One drop: the bar's segments are tabs for the seven stages
     (arrow keys, Home and End move between them).
   Styles: css/wave.css. Page copy: portfolio-sources/wave/build.js.
   ========================================================= */
(function () {
  "use strict";
  const root = document.querySelector('.cs[data-slug="wave"]');
  if (!root) return;

  // ---------- One app, every broker ----------
  const demo = root.querySelector(".wv-demo");
  if (demo) {
    const phone = demo.querySelector(".wv-phone");
    const name = phone.querySelector(".wv-ph-name");
    const brands = demo.querySelectorAll(".wv-brands button");
    brands.forEach((b) => {
      b.addEventListener("click", () => {
        brands.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
        phone.dataset.brand = b.dataset.brand;
        demo.dataset.brand = b.dataset.brand;
        name.textContent = b.textContent.trim();
      });
    });
    demo.querySelectorAll('[role="switch"]').forEach((s) => {
      s.addEventListener("click", () => {
        const on = s.getAttribute("aria-checked") !== "true";
        s.setAttribute("aria-checked", String(on));
        phone.dataset[s.dataset.mod] = on ? "on" : "off";
      });
    });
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
})();
