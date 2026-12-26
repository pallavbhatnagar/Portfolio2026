/* The image viewer, shared by every case study (css/viewer.css).
   Any button with data-full (and data-fw, data-fh, data-cap, data-group)
   opens its screen at full size. Screens with the same data-group form a
   set to step through.
   - The screen grows out of the picture that was tapped and settles into
     place, and goes back into it on close (when that picture is still on
     screen and the screen hasn't been scrolled).
   - Previous / next: the bar's arrows, the arrow keys, or a sideways swipe
     on touch screens, which follows the finger.
   - Tall screens scroll; phone screens and wide ones fit the window. The
     size is the screen's own (data-dpr gives its pixel density when the
     guess from its width is wrong), never blown up past it.
   - While a big screen loads, the picture that was tapped stands in for
     it when it's the same shape, or the frame waits, breathing gently.
   - Esc, the close button or a tap beside the screen closes it, and focus
     goes back to the picture.
   Reduced motion or Calm: no travel, only quick fades. */
(() => {
  if (!document.querySelector("main [data-full]") || typeof HTMLDialogElement !== "function") return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduce.matches || document.documentElement.dataset.motion === "calm";
  const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
  const DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
  const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

  const dlg = document.createElement("dialog");
  dlg.className = "pv";
  dlg.setAttribute("aria-label", "Image viewer");
  dlg.innerHTML = `<div class="pv-stage" tabindex="-1"><div class="pv-frame"><img class="pv-img" alt="" decoding="async"></div></div>
<button class="pv-close" type="button" aria-label="Close the viewer">${icon("M6 6l12 12M18 6L6 18")}</button>
<div class="pv-bar">
<button class="pv-arrow" type="button" data-step="-1" aria-label="Previous image">${icon("M15 6l-6 6 6 6")}</button>
<div class="pv-text" aria-live="polite"><p class="pv-cap"></p><p class="pv-count"></p></div>
<button class="pv-arrow" type="button" data-step="1" aria-label="Next image">${icon("M9 6l6 6-6 6")}</button>
</div>`;
  document.body.append(dlg);
  const stage = dlg.querySelector(".pv-stage");
  const frame = dlg.querySelector(".pv-frame");
  const img = dlg.querySelector(".pv-img");
  const cap = dlg.querySelector(".pv-cap");
  const count = dlg.querySelector(".pv-count");
  const prev = dlg.querySelector('[data-step="-1"]');
  const next = dlg.querySelector('[data-step="1"]');

  let list = [];
  let at = 0;
  let closing = false;

  // ---------- Size: the screen's own size, fitted to the window ----------
  const sizeOf = (b) => {
    const fw = Number(b.dataset.fw) || 1600;
    const fh = Number(b.dataset.fh) || 1000;
    const ratio = fh / fw;
    const dpr = Number(b.dataset.dpr) || (fw >= 2000 || fw <= 900 ? 2 : 1);
    const own = fw / dpr;
    const phone = own <= 480 && ratio > 1.4;
    const small = innerWidth <= 640;
    const room = innerWidth - (small ? 24 : 64);
    const tall = innerHeight - (small ? 160 : 176);
    // Phone screens and wide ones fit inside the window; tall pages scroll.
    const w = phone || ratio <= 1.05 ? Math.min(room, own, tall / ratio) : Math.min(room, own, 1120);
    const width = Math.max(120, Math.round(w));
    return { w: width, h: Math.round(width * ratio), phone };
  };
  const place = (b) => {
    const s = sizeOf(b);
    frame.style.width = s.w + "px";
    frame.style.height = s.h + "px";
    frame.classList.toggle("is-phone", s.phone);
    img.width = s.w;
    img.height = s.h;
  };

  // ---------- Loading ----------
  const loads = new Map();
  const loaded = new Set();
  const preload = (src) => {
    if (!loads.has(src))
      loads.set(
        src,
        new Promise((done) => {
          const im = new Image();
          im.onload = () => {
            loaded.add(src);
            done();
          };
          im.onerror = done;
          im.src = src;
        }),
      );
    return loads.get(src);
  };
  // The picture on the page can stand in while the full one loads, if it
  // shows the same thing (the same shape, already loaded).
  const stand = (b) => {
    const t = b.querySelector("img");
    if (!t || !t.complete || !t.naturalWidth) return "";
    const same = Math.abs(t.naturalWidth / t.naturalHeight - Number(b.dataset.fw) / Number(b.dataset.fh)) < 0.02;
    return same ? t.currentSrc || t.src : "";
  };
  const show = (i) => {
    at = i;
    const b = list[i];
    const src = b.dataset.full;
    place(b);
    cap.textContent = b.dataset.cap || "";
    count.textContent = list.length > 1 ? `${i + 1} of ${list.length}` : "";
    prev.disabled = i === 0;
    next.disabled = i === list.length - 1;
    img.alt = b.dataset.cap || "";
    stage.scrollTop = 0;
    if (loaded.has(src)) {
      img.src = src;
      frame.classList.remove("is-loading");
    } else {
      const sub = stand(b);
      if (sub) img.src = sub;
      else img.removeAttribute("src");
      frame.classList.toggle("is-loading", !sub);
      preload(src).then(() => {
        if (list[at] !== b || !dlg.open) return;
        img.src = src;
        frame.classList.remove("is-loading");
      });
    }
    [list[i - 1], list[i + 1]].forEach((n) => n && preload(n.dataset.full));
  };

  // ---------- Travel between the page and the viewer ----------
  // The frame, pinned at its top left, scaled to cover the picture on the
  // page and cut to its shape.
  const pictureOf = (b) => b.querySelector("img") || b;
  const onScreen = (r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const pose = (from, to, radius) => {
    const s = Math.max(from.width / to.width, from.height / to.height);
    const right = Math.max(0, to.width - from.width / s);
    const bottom = Math.max(0, to.height - from.height / s);
    return {
      transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s})`,
      clipPath: `inset(0 ${right}px ${bottom}px 0 round ${radius / s}px)`,
    };
  };
  const radiusOf = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const settle = () => frame.getAnimations().forEach((a) => a.cancel());

  const open = (b) => {
    const g = b.dataset.group;
    const all = g ? Array.from(document.querySelectorAll(`main [data-full][data-group="${g}"]`)) : [b];
    list = all.filter((x, i) => all.findIndex((y) => y.dataset.full === x.dataset.full) === i);
    const i = Math.max(
      0,
      list.findIndex((x) => x.dataset.full === b.dataset.full),
    );
    const pic = pictureOf(b);
    const from = pic.getBoundingClientRect();
    closing = false;
    dlg.classList.remove("is-closing");
    dlg.classList.toggle("is-single", list.length < 2);
    settle();
    show(i);
    dlg.showModal();
    stage.focus({ preventScroll: true });
    if (still()) {
      frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: EASE });
      return;
    }
    const to = frame.getBoundingClientRect();
    const end = radiusOf(frame);
    if (onScreen(from)) {
      frame.animate(
        [
          { ...pose(from, to, radiusOf(pic)), opacity: 0.5 },
          { opacity: 1, offset: 0.35 },
          { transform: "none", clipPath: `inset(0 0 0 0 round ${end}px)`, opacity: 1 },
        ],
        { duration: 440, easing: DRAWER },
      );
    } else {
      frame.animate(
        [
          { opacity: 0, transform: "translateY(12px) scale(0.98)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 260, easing: EASE },
      );
    }
  };

  const close = () => {
    if (!dlg.open || closing) return;
    closing = true;
    settle();
    dlg.classList.add("is-closing");
    const b = list[at];
    const pic = pictureOf(b);
    const to = pic.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    let move;
    if (still())
      move = frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: EASE, fill: "forwards" });
    else if (onScreen(to) && stage.scrollTop < 4)
      move = frame.animate(
        [
          { transform: "none", clipPath: `inset(0 0 0 0 round ${radiusOf(frame)}px)`, opacity: 1 },
          { opacity: 1, offset: 0.7 },
          { ...pose(to, fr, radiusOf(pic)), opacity: 0 },
        ],
        { duration: 340, easing: DRAWER, fill: "forwards" },
      );
    else
      move = frame.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "translateY(8px) scale(0.98)", transformOrigin: "50% 50%" },
        ],
        { duration: 180, easing: EASE, fill: "forwards" },
      );
    move.finished.then(
      () => dlg.open && dlg.close(),
      () => {},
    );
  };
  dlg.addEventListener("close", () => {
    closing = false;
    settle();
    dlg.classList.remove("is-closing");
    frame.style.transform = "";
    const b = list[at];
    if (b && b.isConnected) b.focus({ preventScroll: true });
  });
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault(); // Esc: close with the same motion as the button
    close();
  });

  // ---------- Previous / next ----------
  // From the keyboard it changes at once: keys are for moving quickly.
  const go = (d, from = 0, quiet = false) => {
    const j = at + d;
    if (closing || j < 0 || j >= list.length) {
      if (from)
        frame.animate([{ transform: `translateX(${from}px)` }, { transform: "none" }], { duration: 240, easing: EASE });
      return;
    }
    settle();
    show(j);
    if (quiet) return;
    if (still()) {
      frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: EASE });
      return;
    }
    // The new screen comes in from the side it was asked for.
    const x = from ? from + d * 40 : d * 16;
    frame.animate(
      [
        { opacity: from ? 0.6 : 0, transform: `translateX(${x}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: from ? 280 : 220, easing: EASE },
    );
  };

  // ---------- Swipe (touch): the screen follows the finger ----------
  let touch = null;
  let swiped = false;
  stage.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || list.length < 2 || closing || touch) return; // one finger at a time
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, side: null, dx: 0 };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    const mx = e.clientX - touch.x;
    const my = e.clientY - touch.y;
    if (touch.side === null) {
      if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.4) {
        touch.side = true;
        stage.setPointerCapture(e.pointerId);
      } else if (Math.abs(my) > 10) touch.side = false;
    }
    if (!touch.side) return;
    const edge = (at === 0 && mx > 0) || (at === list.length - 1 && mx < 0);
    // Past either end it gives less the further it's pulled.
    touch.dx = edge ? mx / (1 + Math.abs(mx) / 90) : mx;
    if (!still()) frame.style.transform = `translateX(${touch.dx}px)`;
  });
  const lift = (e) => {
    if (!touch || e.pointerId !== touch.id) return;
    const { side, dx, t } = touch;
    touch = null;
    if (!side) return;
    swiped = true;
    frame.style.transform = "";
    const flick = Math.abs(dx) / Math.max(1, e.timeStamp - t) > 0.11; // a quick flick is enough
    if (e.type === "pointerup" && (Math.abs(dx) > 56 || (flick && Math.abs(dx) > 24))) go(dx < 0 ? 1 : -1, dx);
    else if (dx)
      frame.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 240, easing: EASE });
  };
  stage.addEventListener("pointerup", lift);
  stage.addEventListener("pointercancel", lift);

  // ---------- Controls ----------
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-full]");
    if (!b || !b.closest("main") || dlg.contains(b)) return;
    e.preventDefault();
    open(b);
  });
  dlg.addEventListener("click", (e) => {
    if (e.target.closest(".pv-close")) return close();
    const step = e.target.closest("[data-step]");
    if (step) return go(Number(step.dataset.step));
    if (swiped) {
      swiped = false;
      return;
    }
    if (e.target === stage || e.target === dlg) close(); // beside the screen
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1, 0, true);
    }
  });
  addEventListener("resize", () => dlg.open && list[at] && place(list[at]));
})();
