/* AI Name Normalization case study (works/ainamenormalization.html) only.
   - draws the squares in the confidence picture from each group's data-n
   - the screen viewer: any screen opens at full size, with previous / next
     through its group (arrow keys too), Esc or the close button to leave.
   - small cues on the figures, with the helpers from js/nudges.js.
   The squares are a picture of numbers already written beside them, so
   they're hidden from screen readers. */
(() => {
  const root = document.querySelector('.cs[data-slug="ainamenormalization"]');
  if (!root) return;

  // ---------- Confidence squares ----------
  let u = 0;
  root.querySelectorAll(".nn-tri-g[data-n]").forEach((g) => {
    const box = g.querySelector(".nn-tri-dots");
    if (!box) return;
    let html = "";
    for (let i = 0; i < Number(g.dataset.n); i++) html += `<i style="--u:${u++}"></i>`;
    box.innerHTML = html;
  });

  // ---------- Cues ----------
  // Each figure plays once as it comes into view, and most of them again
  // while the mouse is on them (the styles are in css/ainn.css).
  //   - Three names flow into one question.
  //   - The old route: a file is sent on, tool after tool.
  //   - The review loop, the pipeline and a ticket's life: a dot, the name,
  //     travels the tracks; what it reaches answers.
  //   - The batch: the sure records clear together, the rest one by one.
  //   - Ticks, pins, answers and keys take their turn.
  // js/nudges.js loads after this file, hence the wait. Reduced motion or
  // Calm: nothing moves.
  document.addEventListener("DOMContentLoaded", () => {
    const N = window.Nudge;
    if (!N) return;
    const all = (sel) => Array.from(root.querySelectorAll(sel));
    const number = (els, name = "--k") => els.forEach((el, i) => el.style.setProperty(name, i));
    const dot = (el, tag) => {
      const run = document.createElement(tag);
      run.className = "nn-run";
      run.setAttribute("aria-hidden", "true");
      el.prepend(run);
    };
    all(
      ".nn-loop-steps li:not(:last-child), .nn-arch-step:not(:last-child), .nn-life-main li:not(:last-child)",
    ).forEach((li) => dot(li, "i"));
    all(".nn-loop-back i").forEach((line) => dot(line, "b"));
    [".nn-arch-tiers li", ".nn-checks li", ".nn-pin", ".nn-anno-notes li", ".nn-keys kbd"].forEach((s) =>
      number(all(s)),
    );
    all(".nn-tri-dots").forEach((box) => number(Array.from(box.children)));

    const seen = (el, threshold) =>
      N.once(el, threshold, () => {
        if (!N.still() && !el.classList.contains("is-over")) el.classList.add("is-seen");
      });
    // [figure, how much of it must be in view, the part whose loop counts]
    [
      [".nn-names", 0.7, ".nn-names-in li:first-child"],
      [".nn-relay", 0.7, "li:first-child .nn-tool"],
      [".nn-loop", 0.45, "li:first-child .nn-node"],
      [".nn-arch", 0.4, "li:first-child .nn-arch-node"],
      [".nn-life", 0.6, "li:first-child"],
      [".nn-tri", 0.7, ".is-hi i:first-child"],
      [".nn-ins article", 0.9],
      [".nn-checks", 1],
      [".nn-anno", 0.5],
      [".nn-keys", 0.7],
    ].forEach(([sel, threshold, lead]) =>
      all(sel).forEach((el) => {
        seen(el, threshold);
        if (lead || el.matches("article")) N.whileOver(el, undefined, lead);
      }),
    );
    const keys = root.querySelector(".nn-keys");
    all(".nn-keys dl > div").forEach((set) => {
      number(Array.from(set.querySelectorAll("kbd")), "--j");
      N.whileOver(set, () => (keys.classList.remove("is-seen"), true), "kbd:first-child");
    });
  });

  // ---------- Screen viewer ----------
  const dlg = document.getElementById("nnViewer");
  if (!dlg || typeof dlg.showModal !== "function") return;
  const img = document.getElementById("nnViewerImg");
  const cap = document.getElementById("nnViewerCap");
  const count = document.getElementById("nnViewerCount");
  const scroller = document.getElementById("nnViewerScroll");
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
    // Drawer screens are narrower than the full app: don't blow them up.
    dlg.classList.toggle("is-narrow", w < 2200);
    prev.disabled = i === 0;
    next.disabled = i === list.length - 1;
    prev.hidden = next.hidden = list.length < 2;
    scroller.scrollTop = 0;
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-full]");
    if (!b || !root.contains(b)) return;
    list = Array.from(root.querySelectorAll(`[data-full][data-group="${b.dataset.group}"]`));
    show(Math.max(0, list.indexOf(b)));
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
