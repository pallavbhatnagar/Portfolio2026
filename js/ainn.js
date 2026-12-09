/* AI Name Normalization case study (works/ainamenormalization.html) only.
   - draws the squares in the confidence picture from each group's data-n
   - the screen viewer: any screen opens at full size, with previous / next
     through its group (arrow keys too), Esc or the close button to leave.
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
