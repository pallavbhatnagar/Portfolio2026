/* Dota Drafter case study (works/dotadrafter.html) only.
   - draws the small counts (ticks, roster squares, note dots) from data-n
   - the dial's minute ticks around the 24-second arc
   - a tooltip for chart marks with data-tip, and the matrix column highlight
   - the engine replay: one real draft goes draft -> threats -> counters. It
     plays once when it comes into view; the three steps also switch it.
     Lines join each counter to the foes it answers; pointing at either side
     lights up the other. With motion reduced (or Calm) it shows the last step.
   - motion cues: the figures play once as they come into view and again
     while pointed at (js/nudges.js, css/cues.css).
   - the screen viewer: any screen opens at full size, with previous / next
     through its group (arrow keys too), Esc or the close button to leave.
   The drawings repeat text that's already on the page, so they're hidden
   from screen readers. */
(() => {
  const root = document.querySelector(".cs.dd");
  if (!root) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduce.matches || document.documentElement.getAttribute("data-motion") === "calm";

  // ---------- Counts ----------
  root.querySelectorAll("[data-n]").forEach((box) => {
    const n = Number(box.dataset.n);
    const fixed = Number(box.dataset.fixed || 0);
    const kept = Number(box.dataset.kept || 0);
    const ramp = box.classList.contains("dd-ticks");
    let html = "";
    for (let i = 0; i < n; i++) {
      const cls = i < fixed ? ' class="is-fixed"' : i < fixed + kept ? ' class="is-kept"' : "";
      html += `<i${cls}${ramp ? ` style="--v:${(i / (n - 1)).toFixed(3)}"` : ""}></i>`;
    }
    box.innerHTML = html;
  });

  // ---------- Dial: 60 seconds, a major tick every 5 ----------
  const NS = "http://www.w3.org/2000/svg";
  root.querySelectorAll(".dd-dial-ticks").forEach((g) => {
    for (let s = 0; s < 60; s++) {
      const a = (s / 60) * Math.PI * 2 - Math.PI / 2;
      const major = s % 5 === 0;
      const r1 = major ? 52 : 54;
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", (60 + Math.cos(a) * r1).toFixed(2));
      l.setAttribute("y1", (60 + Math.sin(a) * r1).toFixed(2));
      l.setAttribute("x2", (60 + Math.cos(a) * 58).toFixed(2));
      l.setAttribute("y2", (60 + Math.sin(a) * 58).toFixed(2));
      if (major) l.setAttribute("class", "is-major");
      g.appendChild(l);
    }
  });

  // ---------- Tooltip for chart marks ----------
  const tip = document.createElement("div");
  tip.className = "dd-tip";
  tip.setAttribute("aria-hidden", "true");
  document.body.appendChild(tip);
  let tipFor = null;
  const placeTip = (x, y) => {
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    tip.style.left = `${Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2))}px`;
    tip.style.top = `${y - h - 12 < 8 ? y + 18 : y - h - 12}px`;
  };
  root.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const t = e.target.closest("[data-tip]");
    if (!t || !root.contains(t)) {
      if (tipFor) {
        tip.classList.remove("is-on");
        tipFor = null;
      }
      return;
    }
    if (t !== tipFor) {
      tipFor = t;
      tip.textContent = t.dataset.tip;
      tip.classList.add("is-on");
    }
    placeTip(e.clientX, e.clientY);
  });
  root.addEventListener("pointerleave", () => {
    tip.classList.remove("is-on");
    tipFor = null;
  });

  // Matrix: light the whole column under the pointer.
  const mx = root.querySelector(".dd-mx");
  if (mx) {
    let col = -1;
    const mark = (c) => {
      if (c === col) return;
      mx.querySelectorAll(".is-col").forEach((x) => x.classList.remove("is-col"));
      col = c;
      if (c < 0) return;
      mx.rows[0].cells[c].classList.add("is-col");
      Array.from(mx.tBodies[0].rows).forEach((r) => r.cells[c].classList.add("is-col"));
    };
    mx.addEventListener("pointerover", (e) => {
      const cell = e.target.closest("td");
      mark(cell ? cell.cellIndex : -1);
    });
    mx.addEventListener("pointerleave", () => mark(-1));
  }

  // ---------- The engine replay ----------
  const eng = root.querySelector(".dd-engine");
  if (eng) {
    const steps = Array.from(eng.querySelectorAll("[data-step]"));
    const board = eng.querySelector(".dd-eng-board");
    const svg = eng.querySelector(".dd-eng-wires");
    const foes = Array.from(eng.querySelectorAll("[data-foe]"));
    const items = Array.from(eng.querySelectorAll(".dd-eng-items li"));
    const foeEl = (k) => foes.find((f) => f.dataset.foe === k);
    let timers = [];
    const setStage = (s) => {
      eng.dataset.stage = String(s);
      steps.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.step) === s)));
    };
    steps.forEach((b) =>
      b.addEventListener("click", () => {
        timers.forEach(clearTimeout);
        timers = [];
        setStage(Number(b.dataset.step));
      }),
    );

    // Wires: from each foe's right edge to each counter that answers it.
    const draw = () => {
      if (getComputedStyle(svg).display === "none") return;
      const box = board.getBoundingClientRect();
      let d = "";
      const paths = [];
      items.forEach((it, i) => {
        const ir = it.getBoundingClientRect();
        const y2 = ir.top - box.top + 22;
        const x2 = ir.left - box.left;
        it.dataset.vs.split(" ").forEach((k) => {
          const f = foeEl(k);
          if (!f) return;
          const fr = f.getBoundingClientRect();
          const x1 = fr.right - box.left;
          const y1 = fr.top - box.top + 26;
          const mid = (x1 + x2) / 2;
          paths.push(`<path data-i="${i}" data-f="${k}" d="M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}"/>`);
        });
      });
      d = paths.join("");
      svg.innerHTML = d;
    };
    const ro = "ResizeObserver" in window ? new ResizeObserver(() => draw()) : null;
    if (ro) ro.observe(board);
    window.addEventListener("load", draw);
    draw();

    // Point at a counter: light its foes. Point at a foe: light its counters.
    const clear = () => {
      eng.querySelectorAll(".is-hot, .is-dim").forEach((x) => x.classList.remove("is-hot", "is-dim"));
    };
    const fromItem = (it) => {
      clear();
      const i = String(items.indexOf(it));
      const vs = it.dataset.vs.split(" ");
      it.classList.add("is-hot");
      items.forEach((x) => x !== it && x.classList.add("is-dim"));
      foes.forEach((f) => f.classList.add(vs.includes(f.dataset.foe) ? "is-hot" : "is-dim"));
      svg.querySelectorAll("path").forEach((p) => p.classList.add(p.dataset.i === i ? "is-hot" : "is-dim"));
    };
    const fromFoe = (f) => {
      clear();
      const k = f.dataset.foe;
      f.classList.add("is-hot");
      foes.forEach((x) => x !== f && x.classList.add("is-dim"));
      items.forEach((it) => it.classList.add(it.dataset.vs.split(" ").includes(k) ? "is-hot" : "is-dim"));
      svg.querySelectorAll("path").forEach((p) => p.classList.add(p.dataset.f === k ? "is-hot" : "is-dim"));
    };
    items.forEach((it) => {
      it.addEventListener("pointerenter", () => eng.dataset.stage === "2" && fromItem(it));
      it.addEventListener("focus", () => eng.dataset.stage === "2" && fromItem(it));
      it.addEventListener("pointerleave", clear);
      it.addEventListener("blur", clear);
    });
    foes.forEach((f) => {
      f.addEventListener("pointerenter", () => eng.dataset.stage === "2" && fromFoe(f));
      f.addEventListener("pointerleave", clear);
    });

    // Play once, when it comes into view: draft, then threats, then counters.
    if (!still() && "IntersectionObserver" in window) {
      setStage(0);
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          io.disconnect();
          timers.push(setTimeout(() => setStage(1), 700));
          timers.push(
            setTimeout(() => {
              setStage(2);
              draw();
            }, 2000),
          );
        },
        { threshold: 0.4 },
      );
      io.observe(eng);

      // Then one counter lights the foes it answers, to show that both
      // sides can be pointed at. Reaching the board ends it.
      document.addEventListener("DOMContentLoaded", () => {
        if (!window.Nudge) return;
        let touched = false;
        const touch = () => {
          touched = true;
          clear();
        };
        ["pointerenter", "pointerdown", "focusin"].forEach((ev) => eng.addEventListener(ev, touch, { once: true }));
        const free = () => !touched && eng.dataset.stage === "2" && getComputedStyle(svg).display !== "none";
        window.Nudge.whenAtRest(eng, 0.6, 3600, () => {
          if (still() || !free()) return;
          fromItem(items[2]);
          setTimeout(() => !touched && clear(), 2200);
        });
      });
    }
  }

  // ---------- Motion cues ----------
  document.addEventListener("DOMContentLoaded", () => {
    if (!window.Nudge) return;
    window.Nudge.cues(root, [
      // enemy, threat, the item that answers it
      {
        fig: ".dd-matchups",
        t: 4.5,
        parts: [
          [".dd-mu-t", "beat", 0, 0.8],
          [".dd-mu-arrow", "nod", 0.25, 0.8],
          [".dd-slot", "beat", 0.5, 0.8],
        ],
      },
      // one hero, then the five that matter
      {
        fig: ".dd-ask",
        t: 3.5,
        parts: [
          [".is-old i", "pop"],
          [".dd-ask-col:not(.is-old) i", "beat", 0.6, 0.2],
        ],
      },
      { fig: ".dd-hp li", parts: [[".dd-hp-bar i", "fill", 0, 0, "over"]] },
      {
        fig: ".dd-ob",
        parts: [
          [".dd-pips i", "land", 0, 40],
          [".dd-pips i", "pop", 0, 0.07, "over"],
        ],
      },
      // notes gather into clusters, clusters into insights
      {
        fig: ".dd-funnel",
        t: 4,
        parts: [
          [".dd-fn-dots i, .dd-pips i", "land", 0, 4],
          [".dd-fn-dots", "pop"],
          [".dd-fn-arrow svg", "nod", 0.35, 1.15],
          [".dd-pips.is-sq i", "pop", 0.75, 0.05],
          [".dd-pips.is-dia i", "swell", 1.9, 0.12],
        ],
      },
      // a draft goes through the six steps
      {
        fig: ".dd-flow",
        t: 5,
        view: 0.8,
        parts: [
          ["li", "beat", 0, 0.6],
          ["li:not(:last-child)", "run", 0.1, 0.6],
        ],
      },
      { fig: ".dd-tbars li", parts: [[".dd-tb-bar i", "fill", 0, 0, "over"]] },
      // the items that fully answer a threat
      {
        fig: ".dd-matrix",
        t: 5,
        view: 0.5,
        parts: [
          ['.dd-legend i[data-r="3"]', "beat"],
          ['td[data-r="3"] i', "beat", 0.4, 0.2],
        ],
      },
      // the hand runs Early, Mid, Late
      {
        fig: ".dd-clock",
        t: 5,
        parts: [
          [".dd-clock-hand", "own", 0, 0, "over"],
          [".is-late", "beat", 0.1, 0, "over"],
          [".is-early", "beat", 1.9, 0, "over"],
          [".is-mid", "beat", 2.9, 0, "over"],
        ],
      },
      // 20 taps, 40 ms apart
      { fig: ".dd-taps", t: 2.6, parts: [[".dd-taps-row i", "pop", 0, 0.04, "over"]] },
      // the splash is gone, so the launch leads straight to the draft
      {
        fig: ".dd-steps",
        parts: [
          [".dd-chip:first-child", "beat"],
          ["svg", "nod", 0.25, 0.5],
          [".is-gone", "pop", 0.5],
          [".is-on", "beat", 1.05],
        ],
      },
      // designed, then the rules, then the code
      {
        fig: ".dd-made",
        t: 4,
        parts: [
          [".dd-made-ic", "beat", 0, 0.7],
          ["li:not(:last-child)", "run", 0.3, 0.7],
        ],
      },
      {
        fig: ".dd-res",
        parts: [
          [".dd-pips i", "land", 0, 40],
          [".dd-race-fast", "beat"],
          [".dd-race-med", "beat", 0.4],
          [".dd-pips:not(.is-was) i.is-on", "pop", 0.2, 0.09],
        ],
      },
      { fig: ".dd-changed li", t: 2.4, parts: [["svg", "nod"]] },
      { fig: ".dd-log", t: 3.5, parts: [[".dd-pass", "pop", 0, 0.13, "over"]] },
      // the 22 heroes the audit fixed, then the 6 left out
      {
        fig: ".dd-audit-grid",
        t: 4.5,
        hold: 1.1,
        parts: [
          [".dd-roster i", "land", 0, 4],
          [".dd-roster .is-fixed", "swell", 0, 0.06],
          [".dd-roster .is-kept", "swell", 1.7, 0.1],
        ],
      },
      {
        fig: ".dd-releases",
        parts: [
          [".dd-ticks i", "land", 0, 14],
          [".dd-ticks i", "lift", 0, 0.018, "over"],
        ],
      },
      {
        fig: ".dd-stat",
        parts: [
          [".dd-pips i", "land", 0, 40],
          [".dd-ticks i", "land", 0, 14],
          [".dd-roster i", "land", 0, 5],
          [".dd-checks i", "land", 0, 50],
          [".dd-dial-arc", "own", 0, 0, "over"],
          [".dd-pips:not(.is-was) i.is-on", "pop", 0, 0.09, "over"],
          [".dd-ticks i", "lift", 0, 0.018, "over"],
          [".dd-roster i", "lift", 0, 0.012, "over"],
          [".dd-checks i", "pop", 0, 0.08, "over"],
        ],
      },
    ]);
  });

  // ---------- Screen viewer ----------
  const dlg = document.getElementById("ddViewer");
  if (!dlg || typeof dlg.showModal !== "function") return;
  const img = document.getElementById("ddViewerImg");
  const cap = document.getElementById("ddViewerCap");
  const count = document.getElementById("ddViewerCount");
  const scroller = document.getElementById("ddViewerScroll");
  const prev = dlg.querySelector('[data-lb="-1"]');
  const next = dlg.querySelector('[data-lb="1"]');
  let list = [];
  let at = 0;
  const show = (i) => {
    at = i;
    const b = list[i];
    const w = Number(b.dataset.fw);
    img.removeAttribute("src");
    img.width = w;
    img.height = Number(b.dataset.fh);
    img.src = b.dataset.full;
    img.alt = b.dataset.cap;
    cap.textContent = b.dataset.cap;
    count.textContent = list.length > 1 ? `${i + 1} of ${list.length}` : "";
    dlg.classList.toggle("is-m", w <= 800);
    prev.disabled = i === 0;
    next.disabled = i === list.length - 1;
    prev.hidden = next.hidden = list.length < 2;
    scroller.scrollTop = 0;
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-full]");
    if (!b || !root.contains(b)) return;
    const g = b.dataset.group;
    list = Array.from(root.querySelectorAll(`[data-full][data-group="${g}"]`)).filter(
      (x, i, all) => all.findIndex((y) => y.dataset.full === x.dataset.full) === i,
    );
    show(
      Math.max(
        0,
        list.findIndex((x) => x.dataset.full === b.dataset.full),
      ),
    );
    dlg.showModal();
    scroller.focus({ preventScroll: true });
  });
  dlg.addEventListener("click", (e) => {
    const act = e.target.closest("[data-lb]");
    if (act) {
      if (act.dataset.lb === "close") dlg.close();
      else {
        const j = at + Number(act.dataset.lb);
        if (j >= 0 && j < list.length) show(j);
      }
      return;
    }
    if (e.target === dlg) dlg.close(); // a click on the backdrop
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" && at < list.length - 1) {
      e.preventDefault();
      show(at + 1);
    } else if (e.key === "ArrowLeft" && at > 0) {
      e.preventDefault();
      show(at - 1);
    }
  });
})();
