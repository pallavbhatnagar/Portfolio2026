/* Humanizing In-House AI case study (works/askresilinc.html) only.
   - Tabs ([data-air-tabs]): click, or arrow keys / Home / End to move.
     The vertical one (the key findings explorer) also follows the arrow
     keys up and down.
   - The response library ([data-air-lib]): filter chips by rule family.
   - Motion cues: the story's figures play once as they come into view and
     again while pointed at (js/nudges.js, css/cues.css).
   - Sections are <details> rows; a link that points inside a closed one
     (a citation, a "ways in" link, the chapter list) opens it first, so
     the jump lands on the right place. */
(() => {
  const root = document.querySelector('.cs[data-slug="askresilinc"]');
  if (!root) return;

  // ---------- Tabs ----------
  root.querySelectorAll("[data-air-tabs]").forEach((box) => {
    const list = box.querySelector('[role="tablist"]');
    const btns = Array.from(list.querySelectorAll('[role="tab"]'));
    const vertical = list.getAttribute("aria-orientation") === "vertical";
    const select = (k, focus) => {
      btns.forEach((b, i) => {
        const on = i === k;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel) {
          panel.hidden = !on;
          if (on) {
            panel.classList.remove("is-in");
            void panel.offsetWidth;
            panel.classList.add("is-in");
          }
        }
      });
      if (focus) btns[k].focus();
      // Keep the chosen tab in view inside a sideways-scrolling tab row,
      // without moving the page.
      const b = btns[k];
      if (list.scrollWidth > list.clientWidth + 1) {
        const left = b.offsetLeft - list.offsetLeft - 8;
        if (
          left < list.scrollLeft ||
          b.offsetLeft - list.offsetLeft + b.offsetWidth > list.scrollLeft + list.clientWidth
        )
          list.scrollTo({ left, behavior: "smooth" });
      }
      if (box.airRestart) box.airRestart();
    };
    box.airSelect = select;
    box.airIndex = () => btns.findIndex((b) => b.getAttribute("aria-selected") === "true");
    btns.forEach((b, i) => b.addEventListener("click", () => select(i, false)));
    list.addEventListener("keydown", (e) => {
      const k = btns.indexOf(document.activeElement);
      if (k < 0) return;
      const next = vertical ? ["ArrowDown", "ArrowRight"] : ["ArrowRight", "ArrowDown"];
      const prev = vertical ? ["ArrowUp", "ArrowLeft"] : ["ArrowLeft", "ArrowUp"];
      let to = -1;
      if (next.includes(e.key)) to = (k + 1) % btns.length;
      else if (prev.includes(e.key)) to = (k - 1 + btns.length) % btns.length;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = btns.length - 1;
      if (to < 0) return;
      e.preventDefault();
      select(to, true);
    });
  });

  // ---------- Key findings: one by one, with a progress line ----------
  // The active finding's line fills over a few seconds, then the next one
  // takes over. It runs only while the explorer is on screen, holds while
  // the pointer is over it or focus is inside it (CSS pauses the line), and
  // doesn't run at all with motion reduced or in Calm.
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  root.querySelectorAll(".air-explorer[data-air-tabs]").forEach((box) => {
    const btns = Array.from(box.querySelectorAll('[role="tab"]'));
    btns.forEach((b) => {
      const bar = document.createElement("span");
      bar.className = "air-tab-bar";
      bar.setAttribute("aria-hidden", "true");
      bar.appendChild(document.createElement("i"));
      b.appendChild(bar);
    });
    let seen = false;
    const sync = () => box.classList.toggle("is-running", seen && !reduce.matches);
    box.airRestart = () => {
      box.classList.remove("is-running");
      void box.offsetWidth;
      sync();
    };
    box.classList.add("is-auto");
    box.addEventListener("animationend", (e) => {
      if (!e.target.closest(".air-tab-bar") || e.animationName !== "air-run") return;
      box.airSelect((box.airIndex() + 1) % btns.length, false);
    });
    reduce.addEventListener("change", sync);
    if ("IntersectionObserver" in window)
      new IntersectionObserver(
        ([e]) => {
          seen = e.isIntersecting;
          sync();
        },
        { threshold: 0.4 },
      ).observe(box);
  });

  // ---------- Response library filters ----------
  root.querySelectorAll("[data-air-lib]").forEach((lib) => {
    const chips = Array.from(lib.querySelectorAll("[data-air-filter]"));
    const pairs = Array.from(lib.querySelectorAll(".air-pair"));
    const none = lib.querySelector(".air-lib-none");
    chips.forEach((c) =>
      c.addEventListener("click", () => {
        const f = c.dataset.airFilter;
        chips.forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
        let shown = 0;
        pairs.forEach((p) => {
          const on = !f || (p.dataset.fam || "").split(" ").includes(f);
          p.hidden = !on;
          if (on) {
            shown++;
            p.classList.remove("is-in");
            void p.offsetWidth;
            p.classList.add("is-in");
          }
        });
        if (none) none.hidden = shown > 0;
      }),
    );
  });

  // ---------- Motion cues ----------
  document.addEventListener("DOMContentLoaded", () => {
    const N = window.Nudge;
    if (!N) return;
    N.cues(root, [
      {
        fig: ".air-trust-g",
        hold: (i) => 1 + i * 0.5,
        parts: [
          [".air-hb-track i", "fill", 0, 0.2, "over"],
          [".air-trust-gap", "nod", 0.2],
        ],
      },
      // each step feeds the next
      {
        fig: ".air-pipe",
        t: 4.5,
        parts: [
          [".air-pipe-n b", "swell", 0, 0.8],
          ["li:not(:last-child)", "run", 0.2, 0.8],
        ],
      },
      // evidence, the rule it led to, the test that checks it
      {
        fig: ".air-chain",
        t: 3.6,
        hold: (i) => 0.6 + i * 0.6,
        parts: [
          [".air-chain-c", "beat", 0, 0.6],
          [".air-chain-c:not(:last-child)", "run", 0.15, 0.6],
        ],
      },
      // reply by reply, the problems add up to the number below
      {
        fig: ".air-heat",
        t: 5,
        hold: 1,
        view: 0.6,
        parts: [0, 1, 2, 3, 4].flatMap((r) => [
          [`tbody td:nth-child(${r + 2}) i`, "swell", r * 0.65, 0.05],
          [`tfoot td:nth-child(${r + 2})`, "swell", r * 0.65 + 0.35],
        ]),
      },
      // 3 fully, 2 partly, 5 not at all
      {
        fig: ".air-alone",
        t: 4.2,
        parts: [
          [".air-alone-bar .is-full", "lift", 0, 0.12],
          [".air-alone-key .is-full b", "swell", 0.2],
          [".air-alone-bar .is-part", "lift", 0.9, 0.12],
          [".air-alone-key .is-part b", "swell", 1.05],
          [".air-alone-bar .is-none", "pop", 1.7, 0.08],
          [".air-alone-key .is-none b", "swell", 1.9],
        ],
      },
      { fig: ".air-shelf", t: 4, parts: [[".air-shelf-n b", "swell", 0, 0.35]] },
      { fig: ".air-fam li", parts: [[".air-fam-bar i", "fill", 0, 0, "over"]] },
      // both have to be true
      {
        fig: ".air-gate",
        t: 3.6,
        parts: [
          [".is-pass", "beat"],
          [".air-gate-and", "swell", 0.55],
          [".air-gate-meter i", "fill", 1],
        ],
      },
      // up, down, or held
      { fig: ".air-kpi li", t: 1.8, hold: (i) => 0.6 + i * 0.14, view: 0.9, parts: [["svg", "nod"]] },
      {
        fig: ".air-cad",
        t: 4.5,
        parts: [
          [".air-cad-f", "swell", 0, 0.8],
          ["li:not(:last-child)", "run", 0.2, 0.8],
        ],
      },
      // one after another; the last only if the others run out
      {
        fig: ".air-road",
        t: 5.5,
        parts: [
          ["li:not(:last-child) .air-road-n", "beat", 0, 0.65],
          ["li:not(:nth-last-child(-n + 2))", "run", 0.15, 0.65],
          ["li:last-child .air-road-n", "pop", 3.6],
        ],
      },
    ]);

    // The tone switch: formal, terse, and back to casual.
    root.querySelectorAll(".air-dial").forEach((dial) => {
      const say = (id) => () => (dial.querySelector("#" + id).checked = true);
      const steps = [say("tone-formal"), say("tone-terse"), say("tone-casual")];
      N.demo(dial, steps, 1900, dial.querySelector("[aria-live]"));
    });

    // The five replies don't all fit: the row gives a little, to show that it moves.
    root.querySelectorAll(".air-cases .air-tablist").forEach((list) =>
      N.whenAtRest(list, 0.9, 700, () => {
        if (N.still() || list.scrollLeft > 2 || list.scrollWidth <= list.clientWidth + 1) return;
        N.give(list, Array.from(list.children));
      }),
    );
  });

  // ---------- Open a closed section before jumping into it ----------
  const openFor = (id) => {
    const el = id && document.getElementById(id);
    if (!el) return null;
    let d = el.closest("details");
    while (d) {
      d.open = true;
      d = d.parentElement && d.parentElement.closest("details");
    }
    if (el.tagName === "DETAILS") el.open = true;
    return el;
  };
  // Runs before case.js's own in-page jump handler (capture), which then
  // leaves the jump to this one.
  document.addEventListener(
    "click",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = decodeURIComponent(a.getAttribute("href").slice(1));
      const wasClosed = !!(document.getElementById(id) && document.getElementById(id).closest("details:not([open])"));
      const el = openFor(id);
      if (!el) return;
      // Opening changes the layout (and glides open over about half a
      // second), so jump straight there, then settle once it has opened.
      e.preventDefault();
      history.replaceState(history.state, "", "#" + id);
      const go = () => el.scrollIntoView({ block: "start" });
      requestAnimationFrame(go);
      if (wasClosed) setTimeout(go, 520);
    },
    true,
  );
  if (location.hash) {
    const el = openFor(decodeURIComponent(location.hash.slice(1)));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }
})();
