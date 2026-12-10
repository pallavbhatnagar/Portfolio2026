/* Atlas Design System case study (the locked page) only:
   - the brand token demo: point one primitive at another step, and the
     drawn screen follows, with the contrast of white text on it
   - the Button playground: six properties, with Atlas's sizes, minimum
     widths and rules read out as they change
   - the AI streaming states, stepping through while the chat is on screen
     (still under reduced motion and Calm)
   - the Figma buttons, which wait for a real link */
(() => {
  const page = document.querySelector("main.at");
  if (!page) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Figma link: does nothing until the URL is set ----------
  page.querySelectorAll("a[data-figma]").forEach((a) => {
    if (a.getAttribute("href") !== "#") return;
    a.addEventListener("click", (e) => e.preventDefault());
  });

  // ---------- Brand token ----------
  page.querySelectorAll("[data-alias]").forEach((fig) => {
    const ui = fig.querySelector(".at-alias-ui");
    const chain = fig.querySelector("[data-chain]");
    const cr = fig.querySelector("[data-cr]");
    const lv = fig.querySelector("[data-lv-out]");
    const btns = [...fig.querySelectorAll("[data-brand]")];
    btns.forEach((b) =>
      b.addEventListener("click", () => {
        btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        ui.style.setProperty("--brand", b.dataset.brand);
        chain.textContent = b.dataset.name;
        cr.textContent = b.dataset.r + ":1";
        lv.textContent = b.dataset.lv;
      }),
    );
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
    Object.entries(groups).forEach(([k, g]) => {
      g.querySelectorAll("button").forEach((b) =>
        b.addEventListener("click", () => {
          g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          state[k] = b.dataset.v;
          // A type brings its own shape: System is rectangular, Marketing rounded.
          if (k === "ty" && b.dataset.v !== "AI") {
            const sh = b.dataset.v === "Marketing" ? "Rounded" : "Rectangle";
            state.sh = sh;
            groups.sh
              .querySelectorAll("button")
              .forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === sh)));
          }
          render();
        }),
      );
    });
    render();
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
})();
