/* Barefoot Nomads case study (works/barefootnomads.html) only.
   - draws the unit pictures (people, messages, screens) from data-n / data-on
   - the channel icons beside the seven booking steps
   - the synthesis picture: ~220 notes regroup into 19 themes, then 5 insights.
     It plays once when it comes into view; the three steps also switch it.
     With motion reduced (or Calm) it shows the last step and moves instantly.
   - the screen viewer: any screen opens at full length, with previous / next
     through its group (arrow keys too), Esc or the close button to leave.
   Everything here is a picture of text that's already on the page, so the
   drawings are hidden from screen readers. */
(() => {
  const root = document.querySelector(".cs.bn");
  if (!root) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Units ----------
  root.querySelectorAll(".bn-units[data-n], .bn-waffle[data-n]").forEach((box) => {
    const n = Number(box.dataset.n);
    const on = Number(box.dataset.on);
    let html = "";
    for (let i = 0; i < n; i++) html += `<i${i < on ? ' class="is-on"' : ""} style="--u:${i}"></i>`;
    box.innerHTML = html;
  });
  // Stagger indexes for the journey map and the 7 -> 1 picture.
  root
    .querySelectorAll(".bn-lane, .bn-seven-row")
    .forEach((row) => row.querySelectorAll("li").forEach((li, i) => li.style.setProperty("--k", i)));

  // ---------- Channel icons for the seven steps ----------
  const icon = (d) =>
    `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    ig: icon(
      '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17" cy="7" r=".5" fill="currentColor"/>',
    ),
    pdf: icon(
      '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    ),
    chat: icon(
      '<path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M19 9h1a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1v2l-3-2h-3"/>',
    ),
    wa: icon(
      '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z"/><path d="M9.5 9.5c.3 1.6 1.4 3 3 3.8l1-1 2 .8-.5 1.6c-3 .3-6.4-3-6.1-6.1l1.6-.5.8 2z"/>',
    ),
    upi: icon('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>'),
    sheet: icon('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>'),
    hand: icon(
      '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7 6 6 0 0 1-5-2.7L3.3 15a1.5 1.5 0 0 1 2.5-1.6L8 16"/>',
    ),
  };
  root.querySelectorAll(".bn-ch[data-ch]").forEach((el) => (el.innerHTML = ICONS[el.dataset.ch] || ""));

  // ---------- Synthesis: ~220 notes -> 19 themes -> 5 insights ----------
  const synth = root.querySelector("[data-synth]");
  if (synth) {
    const svg = synth.querySelector(".bn-synth-svg");
    const NS = "http://www.w3.org/2000/svg";
    const W = 600;
    const H = 260;
    const NOTES = 220;
    const THEMES = 19;
    const PICK = [1, 5, 8, 12, 16]; // which clusters stand for the five insights (the picture's choice, not data)
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    // Stage 0: scattered notes on a jittered grid.
    const scatter = [];
    for (let i = 0; i < NOTES; i++) {
      const c = i % 22;
      const r = Math.floor(i / 22);
      scatter.push([16 + c * 26.9 + (rand() - 0.5) * 18, 14 + r * 25.8 + (rand() - 0.5) * 16]);
    }
    for (let i = scatter.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [scatter[i], scatter[j]] = [scatter[j], scatter[i]];
    }
    // Stage 1: 19 clusters in three rows; each note packed in a small spiral.
    const rows = [7, 6, 6];
    const centres = [];
    rows.forEach((count, r) => {
      for (let c = 0; c < count; c++) centres.push([W / 2 + (c - (count - 1) / 2) * 82, 48 + r * 82]);
    });
    const member = [];
    for (let i = 0; i < NOTES; i++) member.push(i % THEMES);
    const pack = (k) => {
      const a = k * 2.39996;
      const d = 5.4 * Math.sqrt(k + 0.5);
      return [Math.cos(a) * d, Math.sin(a) * d];
    };
    const slot = new Array(THEMES).fill(0);
    const inCluster = member.map((m) => pack(slot[m]++));
    // Stage 2: the five picked clusters line up; the rest fade where they are.
    const finalCentre = (m) => {
      const k = PICK.indexOf(m);
      return k < 0 ? centres[m] : [W / 2 + (k - 2) * 112, H / 2 - 6];
    };
    const dots = scatter.map(() => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", "3.1");
      svg.appendChild(c);
      return c;
    });
    const rings = PICK.map((m, k) => {
      const ring = document.createElementNS(NS, "circle");
      ring.setAttribute("class", "bn-ring is-pick");
      ring.setAttribute("r", "36");
      const [x, y] = finalCentre(m);
      ring.setAttribute("cx", x);
      ring.setAttribute("cy", y);
      svg.appendChild(ring);
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", x);
      t.setAttribute("y", y + 56);
      t.setAttribute("text-anchor", "middle");
      t.textContent = String(k + 1);
      svg.appendChild(t);
      return ring;
    });
    void rings;
    const place = (stage) => {
      synth.dataset.stage = stage;
      dots.forEach((dot, i) => {
        const m = member[i];
        let x;
        let y;
        if (stage === 0) [x, y] = scatter[i];
        else {
          const [cx, cy] = stage === 2 ? finalCentre(m) : centres[m];
          x = cx + inCluster[i][0];
          y = cy + inCluster[i][1];
        }
        const dim = stage === 2 && !PICK.includes(m);
        dot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${dim ? " scale(0.5)" : ""}`;
        dot.style.transitionDelay = stage === 0 ? "0ms" : `${(i % 23) * 9}ms`;
        dot.classList.toggle("is-dim", dim);
      });
      synth
        .querySelectorAll("[data-stage]")
        .forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.stage) === stage)));
    };
    let timers = [];
    const stop = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    synth.querySelectorAll("button[data-stage]").forEach((b) =>
      b.addEventListener("click", () => {
        stop();
        place(Number(b.dataset.stage));
      }),
    );
    if (reduce.matches || !("IntersectionObserver" in window)) place(2);
    else {
      place(0);
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io.disconnect();
          timers.push(setTimeout(() => place(1), 900));
          timers.push(setTimeout(() => place(2), 3000));
        },
        { threshold: 0.55 },
      );
      io.observe(synth);
    }
  }

  // ---------- Screen viewer ----------
  const dlg = document.getElementById("bnViewer");
  if (!dlg || typeof dlg.showModal !== "function") return;
  const img = document.getElementById("bnViewerImg");
  const cap = document.getElementById("bnViewerCap");
  const count = document.getElementById("bnViewerCount");
  const scroller = document.getElementById("bnViewerScroll");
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
    const i = Math.max(
      0,
      list.findIndex((x) => x.dataset.full === b.dataset.full),
    );
    show(i);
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
