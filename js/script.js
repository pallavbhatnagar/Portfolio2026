// A page restored from the browser's back cache (Back, the breadcrumb, a
// swipe) keeps whatever was measured as it left. Tell everything that
// measures on resize to measure again once it is showing.
window.addEventListener("pageshow", (e) => {
  if (e.persisted) requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
});

(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  // When a panel or menu closes, focus goes back to the button that opened
  // it, so keyboard users carry on from there. After a mouse or touch, the
  // browser would draw a focus ring on that button out of nowhere (it
  // inherits the ring from the text box that had focus), so then focus is
  // simply let go instead.
  let keyed = false;
  addEventListener(
    "keydown",
    (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) keyed = true;
    },
    true,
  );
  addEventListener(
    "pointerdown",
    () => {
      keyed = false;
    },
    true,
  );
  const giveBack = (el) => {
    if (keyed) el.focus({ preventScroll: true });
    else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  };

  // 00) No right-click menu on the site, except in text boxes (so pasting
  //     into the chat still works).
  addEventListener("contextmenu", (e) => {
    if (!e.target.closest("input, textarea, [contenteditable]")) e.preventDefault();
  });

  // 0) The AI colours (Bloom: blue into hot pink) on every AI sparkle icon.
  //    Each icon gets its own copy of the gradient inside its own <svg>:
  //    Safari doesn't reliably paint a gradient borrowed from another <svg>,
  //    and fell back to plain blue. The stop colours follow the theme (CSS).
  document.querySelectorAll(".nav-ai-ic, .cs-ask-ic svg").forEach((icon, i) => {
    const path = icon.querySelector("path");
    if (!path || icon.querySelector("linearGradient")) return;
    const id = `ai-spark-${i}`;
    icon.insertAdjacentHTML(
      "afterbegin",
      `<defs><linearGradient class="ai-spark" id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3965fa"/><stop offset="0.4" stop-color="#8a62e0"/><stop offset="0.7" stop-color="#c454c4"/><stop offset="1" stop-color="#f2369a"/></linearGradient></defs>`,
    );
    path.setAttribute("fill", `url(#${id})`);
    path.classList.add("ai-spark-fill");
  });

  // 0b) Preloader (CSS .preloader): on the first page of a visit, "Hello"
  //     in a few languages, a little slower than a flicker, then the panel
  //     lifts away. A click or any key skips to the end. With motion reduced
  //     it is just a still "Hello" for a moment. The head script decides
  //     whether it runs (html.is-preloading). As it starts to lift the page
  //     hears "preloader:leaving" (the hero starts drawing then), and once
  //     it's gone, "preloader:done".
  if (document.documentElement.classList.contains("is-preloading")) {
    const html = document.documentElement;
    try {
      sessionStorage.setItem("preloaded", "1");
    } catch (e) {
      /* private mode */
    }
    // Home first (Hindi and Punjabi), then the biggest markets for UX work:
    // the US, UK, Canada and Australia (English), Germany and the
    // Netherlands, France and Canada, the UAE, Singapore and China, and Japan.
    const words = ["Hello", "नमस्ते", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "Hallo", "Bonjour", "مرحبا", "你好", "こんにちは", "Hello"];
    const pl = document.createElement("div");
    pl.className = "preloader";
    pl.setAttribute("aria-hidden", "true");
    pl.innerHTML =
      '<p class="pl-word"></p><p class="pl-note">Made for bigger screens. Open it on a desktop to see the work at its best.</p><div class="pl-curve"></div>';
    document.body.appendChild(pl);
    html.classList.add("pl-ready");
    const word = pl.querySelector(".pl-word");
    // "Hello" sits in the middle of the screen on every page (CSS centres it).
    let i = 0,
      timer = 0,
      done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      pl.classList.add("is-leaving");
      html.classList.remove("is-preloading");
      document.dispatchEvent(new CustomEvent("preloader:leaving"));
      setTimeout(() => {
        pl.remove();
        html.classList.remove("pl-ready");
        document.dispatchEvent(new CustomEvent("preloader:done"));
      }, 900); // the curtain lift (CSS .preloader, 0.9s)
    };
    const show = () => {
      // Each word eases in (a short fade and focus); "Hello" holds a moment,
      // the rest pass at an easy pace, the last one lingers.
      word.classList.remove("is-on");
      word.textContent = words[i];
      void word.offsetWidth;
      word.classList.add("is-on");
      const hold = i === 0 ? 550 : i === words.length - 1 ? 400 : 170; // quicker, so the page arrives sooner
      i += 1;
      timer = setTimeout(i < words.length ? show : finish, hold);
    };
    // Reduced motion (or Calm): just "Hello", still, for a moment, then on.
    // Either way the first word waits for Manrope Bold (preloaded in the
    // head), so it never shows in a fallback font and then changes weight;
    // after 1.5s it goes ahead regardless.
    const start = () => {
      if (done) return;
      if (reduce.matches) {
        word.textContent = words[0];
        word.classList.add("is-on");
        timer = setTimeout(finish, 1000);
      } else requestAnimationFrame(show);
    };
    let started = false;
    const go = () => {
      if (!started) {
        started = true;
        start();
      }
    };
    if (document.fonts && document.fonts.load) {
      document.fonts.load('700 1em "Manrope"', "Hello").then(go, go);
      setTimeout(go, 1500);
    } else go();
    // A click skips it. With motion reduced it's only a still "Hello" over
    // the page, so the click also goes through to what was under it (the Ask
    // box, a link) instead of being used up on the panel.
    pl.addEventListener("pointerdown", (e) => {
      finish();
      if (!reduce.matches) return;
      const under = document.elementsFromPoint(e.clientX, e.clientY).find((el) => !pl.contains(el));
      const target = under && under.closest("a, button, input, textarea, select, [role='button']");
      if (!target) return;
      addEventListener(
        "pointerup",
        () => {
          if (target.matches("input, textarea, select")) target.focus();
          else target.click();
        },
        { once: true },
      );
    });
    addEventListener("keydown", finish, { once: true });
  }

  // 1) Nav bar: an IntersectionObserver watches a 1px sentinel at the top of
  //    the page (no scroll listener) and flags the header once scrolled.
  const header = document.querySelector(".site-header");
  const sentinel = document.querySelector(".scroll-sentinel");
  if (header && sentinel && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      header.dataset.scrolled = String(!entry.isIntersecting);
    }).observe(sentinel);
    // A reload restores the old scroll spot for a moment before the page
    // settles at the top, which could leave the bar showing there. Check
    // the real position again as the page settles and on every scroll.
    const shell = document.getElementById("shellScroll");
    const atTop = () => window.scrollY < 4 && (!shell || shell.scrollTop < 4);
    let queued = false;
    const recheck = () => {
      queued = false;
      header.dataset.scrolled = String(!atTop());
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(recheck);
      }
    };
    addEventListener("scroll", queue, { passive: true });
    shell?.addEventListener("scroll", queue, { passive: true });
    addEventListener("load", () => {
      queue();
      setTimeout(queue, 300);
    });
    addEventListener("pageshow", queue);
    queue();
  }

  // 1a) Sound effects (assets/audio/sound-effects/), used by the chat
  //     panel. Played through Web Audio, decoded ahead of time, so they start
  //     the instant they're asked for, and the silent lead-in and tail that
  //     MP3 files carry are skipped. play(name, volume) plays at the file's
  //     own volume unless a lower one (0 to 1) is given, and returns how
  //     long the sound lasts, in ms.
  const sfx = (() => {
    const base = "/assets/audio/sound-effects/";
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    const loads = {};
    const pageLoaded = new Promise((ok) => {
      if (document.readyState === "complete") ok();
      else addEventListener("load", ok, { once: true });
    });
    const getCtx = () => {
      if (!ctx && AC) ctx = new AC();
      return ctx;
    };
    // A browser keeps sound asleep until the visitor first presses something,
    // and waking it takes a moment (longest in Safari). Wake it on any press,
    // so by the time a click asks for a sound it starts at once. That matters
    // most in Calm and reduced motion, where the chat opens instantly and a
    // late sound would trail behind it.
    const wake = () => {
      if (ctx && ctx.state !== "running") {
        const r = ctx.resume();
        if (r && r.catch) r.catch(() => {});
      }
    };
    ["pointerdown", "touchstart", "touchend", "keydown"].forEach((t) =>
      addEventListener(t, wake, { capture: true, passive: true }),
    );
    const load = (name) => {
      if (!AC) return Promise.resolve(null);
      if (!loads[name]) {
        // After the page itself has loaded, so they never hold it up.
        loads[name] = pageLoaded
          .then(() => fetch(base + name))
          .then((r) => r.arrayBuffer())
          .then(
            (data) =>
              new Promise((ok, fail) => {
                // Callback form for older Safari; newer browsers also return a
                // promise, which would report a failed decode a second time.
                const p = getCtx().decodeAudioData(data, ok, fail);
                if (p && p.catch) p.catch(() => {});
              }),
          )
          .then((buf) => {
            // Where the sound actually starts and ends. Quiet files get a
            // lower bar, so their fade-out isn't clipped.
            const d = buf.getChannelData(0);
            let s = 0,
              e = d.length - 1,
              peak = 0;
            for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]);
            const quiet = Math.min(0.01, peak * 0.02);
            while (s < e && Math.abs(d[s]) < quiet) s++;
            while (e > s && Math.abs(d[e]) < quiet) e--;
            const sr = buf.sampleRate;
            return { buf, start: Math.max(0, s / sr - 0.005), dur: (e - s) / sr + 0.01 };
          })
          .catch(() => null);
        loads[name].then((v) => {
          loads[name].ready = v;
        });
      }
      return loads[name];
    };
    const play = (name, volume = 1) => {
      const c = getCtx();
      const clip = loads[name] && loads[name].ready;
      if (c && clip) {
        if (c.state !== "running") wake(); // "interrupted" too, in Safari
        const src = c.createBufferSource();
        src.buffer = clip.buf;
        const gain = c.createGain();
        gain.gain.value = volume;
        src.connect(gain).connect(c.destination);
        src.start(0, clip.start, clip.dur);
        return clip.dur * 1000;
      }
      // Not decoded yet (or no Web Audio): the plain way.
      const a = new Audio(base + name);
      a.volume = volume;
      a.play().catch(() => {});
      load(name);
      return 200;
    };
    const ready = (name) => !!(loads[name] && loads[name].ready);
    return { load, play, ready };
  })();
  window.siteSfx = sfx; // shared with pixel-dog.js (the dog's bark)

  // 1b2) Stickers wait for the fonts (CSS: html.js:not(.fonts-in) .hs), so
  //      none shows in a stand-in font and then jumps as the text reflows.
  //      After 3s they show regardless.
  {
    const fontsIn = () => document.documentElement.classList.add("fonts-in");
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fontsIn);
      setTimeout(fontsIn, 3000);
    } else fontsIn();
  }

  // 2) Sleek auto-hide scrollbars: a thin, near-invisible thumb that fades
  //    in only while a container is actively scrolling (CSS has no
  //    "is-scrolling" state, so a scroll listener toggles the class and a
  //    short idle timer clears it), then fades back out at rest.
  const bindAutoHideScrollbar = (target, classTarget) => {
    if (!target) return;
    const el = classTarget || target;
    let hideTimer;
    target.addEventListener(
      "scroll",
      () => {
        el.classList.add("is-scrolling");
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => el.classList.remove("is-scrolling"), 900);
      },
      { passive: true },
    );
  };
  bindAutoHideScrollbar(window, document.documentElement);
  bindAutoHideScrollbar(document.getElementById("askPanelScroll"));

  // 2b) .shell-scroll (the ask-open panel's nested, bounded scroller) uses a
  //     JS-driven thumb instead of a styled native scrollbar: a real
  //     ::-webkit-scrollbar on a nested overflow:auto container turned out
  //     to be unreliable across browsers (some fall back to an unstyled,
  //     full-width native bar), where a plain absolutely-positioned div
  //     sidesteps the whole problem.
  const shellScroll = document.getElementById("shellScroll");
  const shellScrollbar = document.getElementById("shellScrollbar");
  const shellScrollbarThumb = document.getElementById("shellScrollbarThumb");
  // True only while the page scrolls inside .shell-scroll (chat open side by
  // side). On tablets the chat is a drawer and the window keeps scrolling.
  const inShellScroll = () =>
    !!shellScroll &&
    document.body.classList.contains("ask-open") &&
    getComputedStyle(shellScroll).position === "absolute";
  if (shellScroll && shellScrollbar && shellScrollbarThumb) {
    let hideTimer;
    const updateThumb = () => {
      const trackH = shellScrollbar.clientHeight;
      const contentH = shellScroll.scrollHeight;
      const viewH = shellScroll.clientHeight;
      if (contentH <= viewH) {
        shellScrollbarThumb.style.height = "0px";
        return;
      }
      const thumbH = Math.max((viewH / contentH) * trackH, 24);
      const maxThumbTop = trackH - thumbH;
      const scrollRatio = shellScroll.scrollTop / (contentH - viewH);
      shellScrollbarThumb.style.height = `${thumbH}px`;
      shellScrollbarThumb.style.top = `${scrollRatio * maxThumbTop}px`;
    };
    // The page moving into the card as the chat opens (and being held in
    // place there) is not the reader scrolling, so the thumb stays hidden for
    // that moment.
    let quietUntil = 0;
    let wasOpen = document.body.classList.contains("ask-open");
    new MutationObserver(() => {
      const open = document.body.classList.contains("ask-open");
      if (open !== wasOpen) quietUntil = performance.now() + 800;
      wasOpen = open;
    }).observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });
    shellScroll.addEventListener(
      "scroll",
      () => {
        updateThumb();
        if (performance.now() < quietUntil) return;
        shellScrollbar.classList.add("is-scrolling");
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => shellScrollbar.classList.remove("is-scrolling"), 900);
      },
      { passive: true },
    );
    if ("ResizeObserver" in window) new ResizeObserver(updateThumb).observe(shellScroll);
    updateThumb();

    // It works like a real scrollbar: drag the thumb, or press the track to
    // jump there. Pointer capture keeps the drag going outside the bar.
    let drag = null;
    const range = () => {
      const trackH = shellScrollbar.clientHeight,
        thumbH = shellScrollbarThumb.offsetHeight;
      return { trackH, thumbH, scrollMax: shellScroll.scrollHeight - shellScroll.clientHeight };
    };
    shellScrollbar.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const r = range();
      if (r.scrollMax <= 0) return;
      if (e.target !== shellScrollbarThumb) {
        // Press on the track: centre the thumb there, then keep dragging.
        const y = e.clientY - shellScrollbar.getBoundingClientRect().top - r.thumbH / 2;
        shellScroll.scrollTop = Math.max(0, Math.min(1, y / (r.trackH - r.thumbH))) * r.scrollMax;
      }
      drag = { y: e.clientY, top: shellScroll.scrollTop };
      shellScrollbar.setPointerCapture(e.pointerId);
      shellScrollbar.classList.add("is-dragging");
    });
    shellScrollbar.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const r = range();
      shellScroll.scrollTop = drag.top + (e.clientY - drag.y) * (r.scrollMax / Math.max(1, r.trackH - r.thumbH));
    });
    const endDrag = () => {
      drag = null;
      shellScrollbar.classList.remove("is-dragging");
    };
    shellScrollbar.addEventListener("pointerup", endDrag);
    shellScrollbar.addEventListener("pointercancel", endDrag);
  }

  // 2d) The page's own scrollbar, drawn the same way (CSS .page-scrollbar;
  //     the native one is hidden so it never takes up width). Drag the
  //     thumb, or press the track to jump there.
  {
    const bar = document.createElement("div");
    bar.className = "page-scrollbar";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<div class="page-scrollbar-thumb"></div>';
    document.body.appendChild(bar);
    const thumb = bar.firstChild;
    const coarseBar = window.matchMedia("(hover: none), (pointer: coarse)");
    const root = document.scrollingElement || document.documentElement;
    const metrics = () => {
      const trackH = bar.clientHeight,
        viewH = window.innerHeight,
        contentH = root.scrollHeight;
      return { trackH, viewH, contentH, max: contentH - viewH };
    };
    let queued = false,
      lastH = "";
    const setH = (v) => {
      if (v !== lastH) thumb.style.height = lastH = v;
    };
    const update = () => {
      queued = false;
      if (coarseBar.matches) return; // touch screens don't show it
      const m = metrics();
      if (m.max <= 0) {
        setH("0px");
        return;
      }
      const h = Math.max((m.viewH / m.contentH) * m.trackH, 24);
      setH(`${h}px`);
      // moved, not repositioned: no layout on every scroll frame
      thumb.style.transform = `translateY(${((root.scrollTop / m.max) * (m.trackH - h)).toFixed(1)}px)`;
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    if ("ResizeObserver" in window) new ResizeObserver(queue).observe(document.body);
    update();
    let drag = null;
    bar.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const m = metrics(),
        h = thumb.offsetHeight;
      if (m.max <= 0) return;
      if (e.target !== thumb) {
        const y = e.clientY - bar.getBoundingClientRect().top - h / 2;
        root.scrollTop = Math.max(0, Math.min(1, y / (m.trackH - h))) * m.max;
      }
      drag = { y: e.clientY, top: root.scrollTop };
      bar.setPointerCapture(e.pointerId);
      bar.classList.add("is-dragging");
    });
    bar.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const m = metrics(),
        h = thumb.offsetHeight;
      root.scrollTop = drag.top + (e.clientY - drag.y) * (m.max / Math.max(1, m.trackH - h));
    });
    const end = () => {
      drag = null;
      bar.classList.remove("is-dragging");
    };
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
  }

  // 2c) Reveal the scrollbar thumb on hover near the right edge too, not
  // only while actively scrolling (mouse users only — touch has no hover).
  if (canHover) {
    const EDGE = 20;
    let hoverEl = null;
    window.addEventListener(
      "mousemove",
      (e) => {
        const shellOpen = inShellScroll();
        const target = shellOpen ? shellScrollbar : document.documentElement;
        if (!target) return;
        const rightEdge = shellOpen && shellScroll ? shellScroll.getBoundingClientRect().right : window.innerWidth;
        // up to the page's own edge: the chat panel beside it doesn't count
        const hovering = e.clientX >= rightEdge - EDGE && e.clientX <= rightEdge;
        if (hovering) {
          if (hoverEl && hoverEl !== target) hoverEl.classList.remove("edge-hover");
          target.classList.add("edge-hover");
          hoverEl = target;
        } else if (hoverEl) {
          hoverEl.classList.remove("edge-hover");
          hoverEl = null;
        }
      },
      { passive: true },
    );
  }

  // 6) Back-to-top button appears only while the footer is on screen
  //    the end of the page (start of the footer reveal) is on screen.
  const toTop = document.querySelector(".to-top");
  const pageEnd = document.querySelector(".page-end");
  // Case studies: it appears once you are half way down the page instead,
  // and the Back button above the chapter list appears once you scroll.
  const caseStudy = document.querySelector("main.cs");
  if (toTop && caseStudy) {
    const railBack = document.querySelector(".cs-rail-back");
    const shell = document.getElementById("shellScroll");
    let queued = false;
    const check = () => {
      queued = false;
      const sc = shell && shell.scrollTop > 0 ? shell : document.scrollingElement;
      const y = sc.scrollTop,
        max = sc.scrollHeight - sc.clientHeight;
      toTop.dataset.show = String(max > 0 && y >= max / 2);
      if (railBack) railBack.classList.toggle("is-shown", y > 120);
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(check);
      }
    };
    addEventListener("scroll", queue, { passive: true });
    shell?.addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    check();
  } else if (toTop && pageEnd && "IntersectionObserver" in window) {
    // It fades in a little before the end comes into view: the watch line
    // sits half a screen below the bottom edge.
    new IntersectionObserver(
      ([entry]) => {
        toTop.dataset.show = String(entry.isIntersecting);
      },
      { rootMargin: "0px 0px 50% 0px" },
    ).observe(pageEnd);
  }

  // 6b) The button knows when it sits over the dark footer, so it can turn
  //     from dark (over the page) to white (over the footer).
  if (toTop) {
    const footer = document.querySelector(".site-footer");
    let q = false;
    // The footer waits behind the page, so the cue is where the page itself
    // ends (.page-end): above the button's middle means the footer shows there.
    const end = document.querySelector(".page-end");
    const over = () => {
      q = false;
      const ref = end || footer;
      if (!ref) return;
      const e = ref.getBoundingClientRect(),
        b = toTop.getBoundingClientRect();
      toTop.classList.toggle("is-over-footer", e.top <= b.top + b.height / 2);
    };
    const queue = () => {
      if (!q) {
        q = true;
        requestAnimationFrame(over);
      }
    };
    addEventListener("scroll", queue, { passive: true });
    document.getElementById("shellScroll")?.addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    over();
  }

  // 6c) The footer marks itself as near (.is-near) from half a screen before
  //     the end of the page, so with the chat open it only shows once it can
  //     be uncovered (style.css, under .site-footer).
  {
    const foot = document.querySelector(".site-footer");
    if (foot) {
      if (pageEnd && "IntersectionObserver" in window)
        new IntersectionObserver(([e]) => foot.classList.toggle("is-near", e.isIntersecting), {
          rootMargin: "0px 0px 50% 0px",
        }).observe(pageEnd);
      else foot.classList.add("is-near");
    }
  }

  // 7) Back-to-top: scroll the window itself (the #top anchor is the fixed
  //    header, which never moves, so a plain link would do nothing).
  if (toTop) {
    toTop.addEventListener("click", (e) => {
      e.preventDefault();
      // With the chat open beside it, the page scrolls inside .shell-scroll.
      const scroller = inShellScroll() ? shellScroll : window;
      scroller.scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" });
    });
  }

  // 9) Testimonials: a row of cards, clipped at the text column. It moves
  //    with the arrows (greyed out at either end), the keyboard arrows, or a
  //    drag or swipe that carries its speed and settles on the nearest card.
  const tqView = document.querySelector(".tq-view");
  const tqTrack = tqView && tqView.querySelector(".tq-track");
  if (tqTrack) {
    const cards = Array.from(tqTrack.children);
    cards.forEach((card, i) => card.style.setProperty("--i", i));
    const arrows = Array.from(document.querySelectorAll(".tq-arrow"));
    let x = 0; // how far the row has moved, in px
    let target = 0; // where the current glide ends
    let stepPx = 0;
    let maxX = 0;
    const measure = () => {
      const c = cards[0].getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(tqTrack).columnGap) || 0;
      stepPx = c + gap;
      maxX = Math.max(0, tqTrack.scrollWidth - tqView.clientWidth);
    };
    const clamp = (v) => Math.min(maxX, Math.max(0, v));
    const snap = (v) => clamp(Math.round(v / stepPx) * stepPx);
    const render = () => {
      tqTrack.style.transform = "translate3d(" + -x + "px, 0, 0)";
      const at = drag && drag.on ? x : target;
      arrows.forEach((b) => {
        b.disabled = b.dataset.dir === "-1" ? at <= 1 : at >= maxX - 1;
      });
    };
    // Re-measure whenever the cards change size (resizes, and the first real
    // layout: the section skips layout until it is near the screen).
    const remeasure = () => {
      const old = stepPx;
      measure();
      if (!stepPx) return;
      if (old && old !== stepPx) {
        x = (x / old) * stepPx;
        target = (target / old) * stepPx;
      }
      x = clamp(x);
      target = clamp(target);
      render();
    };
    let drag = null;
    if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(tqView);
    else window.addEventListener("resize", remeasure);
    remeasure();

    let raf = 0;
    const glideTo = (to) => {
      cancelAnimationFrame(raf);
      target = clamp(to);
      to = target;
      if (reduce.matches) {
        x = to;
        render();
        return;
      }
      const from = x;
      const t0 = performance.now();
      const dur = 520;
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        x = from + (to - from) * (1 - Math.pow(1 - t, 4));
        render();
        if (t < 1) raf = requestAnimationFrame(tick);
        else raf = 0;
      };
      raf = requestAnimationFrame(tick);
    };
    const go = (dir) => {
      const from = raf ? target : x;
      // Card by card; the last stop lines the final card up with the right edge.
      const i = from / stepPx;
      const next = dir > 0 ? Math.floor(i + 1.01) : Math.ceil(i - 1.01);
      glideTo(next * stepPx);
    };
    document.querySelectorAll(".tq-arrow").forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.dir))));
    tqView.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    });

    // Drag and swipe. Horizontal movement takes over after a few pixels;
    // a mostly vertical touch is left to scroll the page. Past either end
    // the row gives a little, with growing resistance, and springs back.
    let justDragged = false;
    tqView.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button")) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: x, on: false, hist: [[e.clientX, e.timeStamp]] };
    });
    tqView.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      const dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.on = true;
        drag.from = x + dx; // start from where the row is, without a jump
        cancelAnimationFrame(raf);
        raf = 0;
        tqView.setPointerCapture(e.pointerId);
        tqView.classList.add("is-dragging");
      }
      const raw = drag.from - dx;
      const over = raw < 0 ? raw : raw > maxX ? raw - maxX : 0;
      const give = (over * 0.55 * 300) / (300 + 0.55 * Math.abs(over));
      x = over ? (over < 0 ? give : maxX + give) : raw;
      render();
      drag.hist.push([e.clientX, e.timeStamp]);
      if (drag.hist.length > 5) drag.hist.shift();
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.on) return;
      tqView.classList.remove("is-dragging");
      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 0);
      // Speed over the last few moves (px per ms), carried into the glide.
      const a = d.hist[0];
      const b = d.hist[d.hist.length - 1];
      const v = b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
      const projected = x - v * 180;
      glideTo(projected >= maxX - stepPx / 2 ? maxX : snap(projected));
    };
    tqView.addEventListener("pointerup", endDrag);
    tqView.addEventListener("pointercancel", endDrag);
    tqView.addEventListener(
      "click",
      (e) => {
        if (justDragged) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );

    // The video card plays silently while on screen. The sound button turns
    // the sound on (from the start, the first time).
    const vCards = cards.filter((c) => c.classList.contains("tq-card--video"));
    const vids = vCards.map((c) => c.querySelector("video"));
    vCards.forEach((vCard, idx) => {
      const vid = vids[idx];
      const playBtn = vCard.querySelector(".tplay");
      const muteBtn = vCard.querySelector(".tmute");
      if (!vid || !playBtn || !muteBtn) return;
      let userPaused = false;
      let seen = false;
      let heard = false;
      const play = () => {
        if (!seen || userPaused || reduce.matches) return;
        if (vid.preload === "none") {
          vid.preload = "auto";
          vid.load();
        }
        vid.play().catch(() => {});
      };
      // "Seen" means in view in the carousel and the carousel on screen, so
      // the film neither loads nor plays until you scroll down to it.
      if ("IntersectionObserver" in window) {
        let inRow = false,
          onPage = false;
        const update = () => {
          seen = inRow && onPage;
          if (seen) play();
          else vid.pause();
        };
        new IntersectionObserver(
          ([en]) => {
            inRow = en.isIntersecting;
            update();
          },
          { root: tqView, threshold: 0.5 },
        ).observe(vCard);
        new IntersectionObserver(
          ([en]) => {
            onPage = en.isIntersecting;
            update();
          },
          { threshold: 0.25 },
        ).observe(vCard);
      }
      const syncMute = () => {
        muteBtn.setAttribute("aria-pressed", String(vid.muted));
        muteBtn.setAttribute("aria-label", vid.muted ? "Unmute" : "Mute");
      };
      const syncPlay = () => {
        const playing = !vid.paused && !vid.ended;
        vCard.classList.toggle("is-playing", playing);
        playBtn.setAttribute("aria-label", playing ? "Pause video" : "Play video");
      };
      muteBtn.addEventListener("click", () => {
        if (!vid.muted) {
          vid.muted = true;
          return;
        }
        vids.forEach((o) => {
          if (o !== vid) o.muted = true;
        });
        vid.muted = false;
        if (!heard) {
          heard = true;
          vid.currentTime = 0;
        }
        if (vid.paused) {
          userPaused = false;
          seen = true;
          play();
        }
      });
      playBtn.addEventListener("click", () => {
        userPaused = !vid.paused;
        if (vid.paused) {
          seen = true;
          play();
        } else vid.pause();
      });
      vid.addEventListener("volumechange", syncMute);
      ["play", "pause", "ended"].forEach((ev) => vid.addEventListener(ev, syncPlay));
      syncMute();
      syncPlay();
    });
  }

  // 10) Entrances: add .is-in once each block is meaningfully on screen.
  //     (CSS hides these blocks only when scripts run, via the .js class.)
  //     Custom fonts (Manrope) can reflow the page slightly after this first
  //     runs, which would shift elements the observer already judged "not on
  //     screen yet" and leave them stuck hidden; once fonts settle, any block
  //     still waiting is re-checked against final layout.
  const revealSelector = ".ab-r, .ab-facts, .im-grid, .off-grid, .ab-life, .wk-list, .tq-view, .proj-head";
  if ("IntersectionObserver" in window) {
    // In as soon as its top edge is a little way into the window. (It used
    // to wait for a fifth of the block to show, which a tall block, like
    // Outside the brief on a phone, reached far too late.)
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" },
    );
    const observeUnrevealed = () => {
      document.querySelectorAll(revealSelector).forEach((el) => {
        if (!el.classList.contains("is-in")) io.observe(el);
      });
    };
    observeUnrevealed();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(observeUnrevealed);
    window.addEventListener("load", observeUnrevealed, { once: true });
  } else {
    document.querySelectorAll(revealSelector).forEach((el) => el.classList.add("is-in"));
  }

  // 11) Projects stack (home page). The cards stack by CSS alone: each one is
  //     sticky a strip lower than the one before (see .proj-stack in the CSS).
  //     This block gives the cards equal heights and handles the heading:
  //     the heading pins under the nav whenever it, every card's strip and a
  //     whole card fit in the window together, and the cards then pin just
  //     below it (--stack-top). The heading's own sticky range ends later
  //     than the cards', so once the pile starts leaving it is translated by
  //     the same amount; heading and pile leave together, then the page
  //     carries on. getBoundingClientRect is relative to the viewport, so
  //     this works whether the window or #shellScroll (Ask AI panel open) is
  //     the thing scrolling.
  const projStack = document.getElementById("projStack");
  if (projStack) {
    const section = projStack.closest(".projects");
    const head = section ? section.querySelector(".proj-head") : null;
    const cards = Array.from(projStack.querySelectorAll(".project"));
    const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const footer = document.querySelector(".site-footer");
    let active = false;
    let pinned = false;
    let headTop = 0;
    let headShift = 0;
    let ticking = false;

    const measure = () => {
      if (section) section.classList.remove("proj-flat");
      cards.forEach((c) => {
        c.style.minHeight = "";
      });
      const tallest = Math.max(...cards.map((c) => c.offsetHeight));
      cards.forEach((c) => {
        c.style.minHeight = `${tallest}px`;
      });
      const rootFs = parseFloat(getComputedStyle(document.documentElement).fontSize);

      // Try pinning the heading; keep it only if the heading, every card's
      // strip and one whole card all fit on screen together.
      pinned = false;
      if (head && section) {
        head.style.transform = "";
        headShift = 0;
        section.classList.add("proj-pinned");
        const hs = getComputedStyle(head);
        headTop = parseFloat(hs.top) || 0;
        const stackTop = headTop + head.offsetHeight + (parseFloat(hs.marginBottom) || 0);
        section.style.setProperty("--stack-top", `${stackTop}px`);
        const lastTop = parseFloat(getComputedStyle(cards[cards.length - 1]).top) || stackTop;
        const fits = !reduceMq.matches && hs.position === "sticky" && lastTop + tallest + rootFs <= window.innerHeight;
        if (fits) {
          pinned = true;
        } else {
          section.classList.remove("proj-pinned");
          section.style.removeProperty("--stack-top");
        }
      }
      // Stack only while it works: the last card has to sit whole on screen
      // at its sticky spot, or the cards scroll by (.proj-flat). Apart from
      // that, only Calm / reduced motion turns the stacking off.
      if (section && !reduceMq.matches && getComputedStyle(cards[0]).position === "sticky") {
        const last = cards[cards.length - 1];
        const fitsStack = (parseFloat(getComputedStyle(last).top) || 0) + last.offsetHeight <= window.innerHeight - 8;
        if (!fitsStack) section.classList.add("proj-flat");
      }
      active = !reduceMq.matches && getComputedStyle(cards[0]).position === "sticky";

      // Very tall windows can run out of page before the last card lands on
      // the pile. Then add just enough room under the footer for it to land,
      // so the page ends with the whole pile in view; normally this stays 0.
      if (footer) {
        footer.style.paddingBottom = "";
        if (!active) return;
        const inShell = inShellScroll();
        const scroller = inShell ? shellScroll : document.scrollingElement;
        const viewTop = inShell ? shellScroll.getBoundingClientRect().top : 0;
        const viewH = inShell ? shellScroll.clientHeight : window.innerHeight;
        const last = cards[cards.length - 1];
        const ls = getComputedStyle(last);
        const lastNatural =
          projStack.getBoundingClientRect().bottom -
          viewTop +
          scroller.scrollTop -
          (parseFloat(getComputedStyle(projStack).paddingBottom) || 0) -
          (parseFloat(ls.marginBottom) || 0) -
          last.offsetHeight;
        const need = lastNatural - (parseFloat(ls.top) || 0);
        const room = Math.ceil(need - (scroller.scrollHeight - viewH));
        if (room > 0) footer.style.paddingBottom = `${room}px`;
      }
    };

    // The cards stack by CSS alone. The only scroll work is the heading: the
    // first card is the last to let go of its sticky point, so once it starts
    // rising the pile is leaving; the heading keeps the same distance above
    // it. Measured without our own shift so it never compounds.
    // Where the first card sticks, read once per measure() rather than on
    // every scroll frame.
    let firstStick = 0;
    const render = () => {
      ticking = false;
      if (!active || !pinned) {
        if (head) head.style.transform = "";
        headShift = 0;
        return;
      }
      const overshoot = Math.max(0, firstStick - cards[0].getBoundingClientRect().top);
      const natural = head.getBoundingClientRect().top - headShift;
      headShift = overshoot > 0 ? Math.min(0, headTop - overshoot - natural) : 0;
      head.style.transform = headShift ? `translateY(${headShift.toFixed(2)}px)` : "";
    };
    // Scroll work only while the projects section is on screen (or near it).
    let near = true;
    const requestRender = () => {
      if (near && !ticking) {
        ticking = true;
        requestAnimationFrame(render);
      }
    };
    const refresh = () => {
      measure();
      firstStick = parseFloat(getComputedStyle(cards[0]).top) || 0;
      render();
    };
    if (section && "IntersectionObserver" in window) {
      new IntersectionObserver(
        ([en]) => {
          near = en.isIntersecting;
          if (near) requestRender();
        },
        { rootMargin: "200px 0px" },
      ).observe(section);
    }

    refresh();
    window.addEventListener("scroll", requestRender, { passive: true });
    if (shellScroll) shellScroll.addEventListener("scroll", requestRender, { passive: true });
    window.addEventListener("resize", refresh);
    window.addEventListener("load", refresh, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    if (reduceMq.addEventListener) reduceMq.addEventListener("change", refresh);
    // The heading re-wraps when the Ask AI panel narrows the page; its height
    // decides where the cards pin, so re-measure when it changes size.
    if (head && "ResizeObserver" in window) {
      let lastH = 0;
      new ResizeObserver(() => {
        if (head.offsetHeight !== lastH) {
          lastH = head.offsetHeight;
          refresh();
        }
      }).observe(head);
    }
  }

  // 11h) Bottom edge: content softens into a blur where the screen ends
  //      (CSS .edge-blur). Hidden once the footer is in view, so the end of
  //      the page is always crisp.
  if (!document.querySelector(".edge-blur")) {
    const edge = document.createElement("div");
    edge.className = "edge-blur";
    edge.setAttribute("aria-hidden", "true");
    edge.innerHTML = "<i></i>";
    document.body.appendChild(edge);
    // The footer waits behind the page (always "on screen" to an
    // observer), so the cue is the page's own end coming up instead.
    const end = document.querySelector(".page-end") || document.querySelector(".site-footer");
    if (end) {
      // It fades out with the scroll as the end of the page comes up
      // (--edge-out, 1 to 0 over the last 260px before the footer), so it is
      // always gone by the time the footer shows, even after a fast flick
      // or a momentum scroll that lands at the bottom in one frame.
      // Set on the band itself: on the root it would restyle the whole page
      // on every frame.
      let queued = false,
        lastV = "";
      const fadeOut = () => {
        queued = false;
        const dist = end.getBoundingClientRect().top - window.innerHeight;
        const v = Math.min(1, Math.max(0, (dist - 40) / 220));
        if (v.toFixed(3) === lastV) return;
        lastV = v.toFixed(3);
        edge.style.setProperty("--edge-out", lastV);
        edge.classList.toggle("is-off", v === 0);
      };
      const queue = () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(fadeOut);
        }
      };
      addEventListener("scroll", queue, { passive: true });
      document.querySelector(".shell-scroll")?.addEventListener("scroll", queue, { passive: true });
      addEventListener("resize", queue);
      fadeOut();
    }
  }

  // 11g) Ambient music (assets/audio/ambient/). Off by default; its button
  //      (an equaliser) lives in the display settings panel and fades it in
  //      and out. Once it's on, it keeps playing from
  //      the same spot as you move between pages in this tab, until muted.
  //      A browser may hold sound on a new page until you interact with it;
  //      then it resumes on your next click, tap or key. If the file isn't
  //      there, the button stays hidden.
  const soundBtn = document.querySelector(".sound-toggle");
  if (soundBtn) {
    // The icon: a five-bar equaliser (CSS .snd-eq), each bar with its own
    // rhythm, length and starting point so the dance never looks looped.
    const bars = [
      ["eq-a", 1.1, -0.3],
      ["eq-b", 0.8, -0.9],
      ["eq-c", 1.3, -0.1],
      ["eq-a", 0.9, -0.6],
      ["eq-b", 1.2, -0.4],
    ];
    soundBtn.innerHTML =
      '<span class="snd-eq" aria-hidden="true">' +
      bars.map(([k, d, dl]) => `<span class="eq-bar" style="--eq:${k};--d:${d}s;--dl:${dl}s"><i></i></span>`).join("") +
      "</span>";
    const src = (window.SITE && window.SITE.ambient) || "/assets/audio/ambient/ambient.mp3";
    const KEY = "ambient";
    // The level the music plays at: 0.35 unless the visitor has set their
    // own with the slider in the display settings panel (remembered).
    let VOL = 0.35;
    try {
      const v = parseFloat(localStorage.getItem("ambient-vol"));
      if (v >= 0 && v <= 1) VOL = v;
    } catch (e) {
      /* private mode */
    }
    const store = {
      get: (k) => {
        try {
          return sessionStorage.getItem(k);
        } catch (e) {
          return null;
        }
      },
      set: (k, v) => {
        try {
          sessionStorage.setItem(k, v);
        } catch (e) {
          /* private mode */
        }
      },
    };
    let audio = null,
      fadeTimer = 0,
      on = false;
    const setUi = (playing) => {
      on = playing;
      soundBtn.setAttribute("aria-pressed", String(playing));
      const label = playing ? "Mute ambient music" : "Play ambient music";
      soundBtn.setAttribute("aria-label", label);
      soundBtn.title = label;
    };
    // iPhone and iPad Safari ignore a page's volume setting (only the
    // hardware buttons change it), so there the level goes through Web Audio
    // instead; everywhere else it's the player's own volume.
    let gain = null,
      actx = null;
    const getVol = () => (gain ? gain.gain.value : audio.volume);
    const setVol = (v) => {
      v = Math.min(1, Math.max(0, v));
      if (gain) gain.gain.value = v;
      else audio.volume = v;
    };
    // Fades move evenly in loudness, not in raw volume (a straight volume
    // ramp sounds like it jumps at one end), with a soft start and end. It
    // runs on a timer and the clock, not on animation frames, which browsers
    // pause in a hidden tab or window: every fade finishes on time anywhere.
    const fade = (to, ms, done) => {
      clearInterval(fadeTimer);
      const a = Math.sqrt(getVol()),
        b = Math.sqrt(to),
        t0 = performance.now();
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        const e = k * k * (3 - 2 * k);
        const amp = a + (b - a) * e;
        setVol(amp * amp);
        if (k < 1) return;
        clearInterval(fadeTimer);
        if (done) done();
      };
      fadeTimer = setInterval(step, 16);
    };
    const ensure = () => {
      if (audio) return audio;
      // Already started by the page's head script (carrying on from the last
      // page): take it over as it is.
      if (window.__ambient) {
        audio = window.__ambient;
        window.__ambTaken = true;
        addEventListener("pagehide", () => {
          if (on) {
            store.set(KEY + "-at", String(audio.currentTime));
            store.set(KEY + "-left", String(Date.now()));
          }
        });
        return audio;
      }
      audio = new Audio(src);
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = 0;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (audio.volume !== 0 && AC) {
        try {
          actx = new AC();
          gain = actx.createGain();
          gain.gain.value = 0;
          actx.createMediaElementSource(audio).connect(gain).connect(actx.destination);
        } catch (e) {
          gain = null;
        }
      }
      // Pick up where the music would be by now: the saved spot plus the
      // time the page change took, so it carries on rather than restarting.
      const at = parseFloat(store.get(KEY + "-at"));
      const left = parseFloat(store.get(KEY + "-left"));
      if (at > 0)
        audio.addEventListener(
          "loadedmetadata",
          () => {
            const gap = left > 0 ? (Date.now() - left) / 1000 : 0;
            audio.currentTime = (at + gap) % (audio.duration || at + gap + 1);
          },
          { once: true },
        );
      addEventListener("pagehide", () => {
        if (on) {
          store.set(KEY + "-at", String(audio.currentTime));
          store.set(KEY + "-left", String(Date.now()));
        }
      });
      return audio;
    };
    // A first play fades in slowly; carrying on from the last page fades in
    // a little quicker. "want" is what the visitor last asked for, so a
    // quick second click (muting while the track is still starting) wins.
    let want = false;
    const play = (resuming) => {
      want = true;
      ensure();
      if (actx && actx.state === "suspended") actx.resume().catch(() => {});
      return audio.play().then(
        () => {
          if (!want) {
            audio.pause();
            return false;
          }
          setUi(true);
          soundBtn.classList.remove("is-held");
          store.set(KEY, "on");
          fade(VOL, resuming ? 200 : 1800);
          return true;
        },
        () => false,
      );
    };
    const stop = () => {
      want = false;
      setUi(false);
      store.set(KEY, "off");
      store.set(KEY + "-at", "0");
      if (audio)
        fade(0, 1000, () => {
          if (!want) audio.pause();
        });
    };
    // The button answers the moment it's clicked; the music follows as soon
    // as the track can play. "On" is remembered at once, so leaving the page
    // while it's still starting doesn't lose it.
    soundBtn.addEventListener("click", () => {
      if (on) {
        stop();
        return;
      }
      store.set(KEY, "on");
      setUi(true);
      play(false).then((ok) => {
        if (!ok && want) {
          want = false;
          setUi(false);
        }
      });
    });
    // Start loading the track when the pointer comes near the button (or it
    // gets keyboard focus), so it's usually ready by the time it's clicked.
    const warm = () => {
      if (!audio) ensure();
    };
    soundBtn.addEventListener("pointerenter", warm, { once: true });
    soundBtn.addEventListener("focus", warm, { once: true });
    // A browser may refuse to start sound on a freshly loaded page until the
    // visitor interacts with it. Then the button shows it's waiting, and the
    // music picks up at the first click, tap or key press anywhere (scrolling
    // doesn't count as an interaction in browsers).
    const hold = () => {
      setUi(false);
      soundBtn.classList.add("is-held");
      soundBtn.setAttribute("aria-label", "Resume ambient music");
      soundBtn.title = "Resume ambient music";
      const resume = (e) => {
        if (store.get(KEY) !== "on" || on) return;
        if (e.target.closest && e.target.closest(".sound-toggle")) return;
        play(true).then((ok) => {
          if (ok) off();
        });
      };
      const types = ["pointerdown", "click", "keydown", "touchend"];
      const off = () => types.forEach((t) => removeEventListener(t, resume, true));
      types.forEach((t) => addEventListener(t, resume, true));
    };
    if (store.get(KEY) === "on") {
      // It was playing on the last page: start straight away (the track is
      // known to exist), without waiting for anything else.
      soundBtn.hidden = false;
      // Try now; if the browser holds it, try once more as the page settles
      // (it sometimes allows it a moment later), then wait for a click.
      play(true).then((ok) => {
        if (ok) return;
        setTimeout(() => {
          if (!on)
            play(true).then((ok2) => {
              if (!ok2) hold();
            });
        }, 250);
      });
    } else {
      // Show the button only if there's a track to play.
      fetch(src, { method: "HEAD" })
        .then((r) => {
          if (r.ok) soundBtn.hidden = false;
        })
        .catch(() => {});
    }
    // Coming back with the Back button (page restored from memory).
    addEventListener("pageshow", (e) => {
      if (!e.persisted || store.get(KEY) !== "on") return;
      if (!audio || audio.paused)
        play(true).then((ok) => {
          if (!ok) hold();
        });
      else if (on) fade(VOL, 200); // back from memory
    });

    // Step aside for other sound. While a video (or the SoundCloud player)
    // plays with sound, the music fades out; when it's paused, ends or is
    // muted, the music fades back in. Only if the music was on, and the
    // visitor didn't change it in between.
    const loud = new Set();
    let stepped = false;
    const quiet = () => {
      if (!loud.size || !on) return;
      stepped = true;
      setUi(false);
      soundBtn.setAttribute("aria-label", "Ambient music paused while media plays");
      soundBtn.title = "Ambient music paused while media plays";
      fade(0, 700, () => {
        if (!on) audio.pause();
      });
    };
    // Wait a moment before coming back, so a quick pause-and-play (or a
    // player hiccup) doesn't make the music flicker in and out.
    let backTimer = 0;
    const back = () => {
      clearTimeout(backTimer);
      backTimer = setTimeout(() => {
        if (loud.size || !stepped) return;
        stepped = false;
        if (store.get(KEY) === "on" && !on) play(false);
      }, 700);
    };
    soundBtn.addEventListener(
      "click",
      () => {
        stepped = false;
      },
      true,
    );
    // The display settings panel's volume slider sets the level here.
    window.__ambientVolume = (v) => {
      VOL = Math.min(1, Math.max(0, v));
      try {
        localStorage.setItem("ambient-vol", String(VOL));
      } catch (e) {
        /* private mode */
      }
      if (on && audio) {
        clearInterval(fadeTimer);
        setVol(VOL);
      }
      return VOL;
    };
    window.__ambientVolumeNow = () => VOL;
    const mark = (id, playing) => {
      if (playing) {
        loud.add(id);
        quiet();
      } else if (loud.delete(id)) back();
    };
    // Other parts of the site report their players with this event.
    document.addEventListener("ambient:media", (e) => mark(e.detail.id, e.detail.playing));
    // Videos and audio on the page (media events don't bubble, so listen in
    // the capture phase). The music's own player isn't in the page.
    const check = (e) => {
      const m = e.target;
      if (!(m instanceof HTMLMediaElement)) return;
      mark(m, !m.paused && !m.ended && !m.muted && m.volume > 0);
    };
    ["play", "playing", "pause", "ended", "volumechange", "emptied"].forEach((t) =>
      document.addEventListener(t, check, true),
    );
    // The SoundCloud player (in a chat answer) says what it's doing by
    // message. Ask it for its play and pause events once it's ready.
    const SC = "https://w.soundcloud.com";
    const frameOf = (win) => [...document.querySelectorAll("iframe")].find((f) => f.contentWindow === win);
    const listen = (f) => {
      if (!(f.src || "").startsWith(SC + "/") || !f.contentWindow) return;
      ["play", "pause", "finish"].forEach((v) =>
        f.contentWindow.postMessage(JSON.stringify({ method: "addEventListener", value: v }), SC),
      );
    };
    addEventListener("message", (e) => {
      if (e.origin !== SC) return;
      const f = frameOf(e.source);
      if (!f) return;
      let d = e.data;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch (err) {
          return;
        }
      }
      if (!d || typeof d !== "object") return;
      const ev = d.event || d.method;
      if (ev === "ready") listen(f);
      else if (ev === "play" || ev === "playing") mark(f, true);
      else if (ev === "pause" || ev === "finish" || ev === "error") mark(f, false);
    });
    // A player that's removed (or a chat answer that's cleared) stops counting.
    new MutationObserver(() =>
      loud.forEach((x) => {
        if (x.isConnected === false) {
          loud.delete(x);
          back();
        }
      }),
    ).observe(document.body, { childList: true, subtree: true });
  }

  // 11d) Home project cards: with a mouse, a tooltip follows the pointer
  //      over a card and says where a click goes ("Read case study", or
  //      "Unlock case study" for a locked one). It takes the card's own
  //      colours (its dark tag colour as the fill, its tint as the text), so
  //      they flip with the theme. Pops in with a short scale and fade.
  const tipStack = document.getElementById("projStack");
  if (tipStack && canHover) {
    const arrow =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
    const lock =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const tip = document.createElement("div");
    tip.className = "proj-tip";
    tip.setAttribute("aria-hidden", "true");
    tip.innerHTML = '<span class="proj-tip-in"></span>';
    document.body.appendChild(tip);
    const inner = tip.firstChild;
    let raf = 0,
      px = 0,
      py = 0,
      current = null;
    const move = () => {
      raf = 0;
      tip.style.transform = `translate(${px + 14}px, ${py + 18}px)`;
    };
    const show = (card) => {
      if (current === card) return;
      if (!current) {
        cancelAnimationFrame(raf);
        move();
      }
      current = card;
      const cs = getComputedStyle(card);
      // A sticker in the card's own colours: its deeper tint, its ink.
      tip.style.setProperty(
        "--tip-bg",
        `color-mix(in srgb, ${cs.getPropertyValue("--ink-tag").trim()} 18%, ${cs.getPropertyValue("--card").trim()})`,
      );
      tip.style.setProperty("--tip-ink", cs.getPropertyValue("--ink-tag").trim());
      inner.innerHTML = card.hasAttribute("data-locked") ? `${lock}Unlock case study` : `Read case study${arrow}`;
      tip.classList.add("is-on");
    };
    const hide = () => {
      current = null;
      tip.classList.remove("is-on");
    };
    tipStack.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const card = e.target.closest(".project");
      if (!card) {
        hide();
        return;
      }
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(move);
      show(card);
    });
    tipStack.addEventListener("pointerleave", hide);
    window.addEventListener(
      "scroll",
      () => {
        // The pile moves under a still pointer: re-check which card is there.
        if (!current) return;
        const el = document.elementFromPoint(px, py);
        const card = el && el.closest("#projStack .project");
        if (card) show(card);
        else hide();
      },
      { passive: true },
    );
  }

  // 11b) What I bring: a list of skills and one detail card. The list is a
  //      set of tabs; picking a skill shows its panel in the card (the panel
  //      rises in) and counts its result number up. The list moves on by
  //      itself: the thin line under the active skill is its timer (a CSS
  //      animation, so it can pause mid-way), and it pauses while the list has
  //      keyboard focus or is off screen (never on hover). Arrow keys, Home and End move between skills.
  const vx = document.querySelector(".vx");
  if (vx) {
    const items = Array.from(vx.querySelectorAll(".vx-item"));
    const tabs = items.map((it) => it.querySelector(".vx-trigger"));
    const panels = Array.from(vx.querySelectorAll(".vx-panel"));
    const card = vx.querySelector(".vx-card");
    let liveTimer = 0;
    const reduceV = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = 0;
    let countRun = 0;
    let started = false;
    let inView = false;
    let focused = false;

    const countUp = (el) => {
      const run = ++countRun;
      const to = Number(el.dataset.to);
      const suffix = el.dataset.suffix || "";
      const sign = el.dataset.to.startsWith("+") ? "+" : "";
      const show = (v) => {
        el.textContent = `${v > 0 ? sign : ""}${v === 0 ? 0 : v}${suffix}`;
      };
      if (reduceV.matches) {
        show(to);
        return;
      }
      const t0 = performance.now();
      const step = (now) => {
        if (run !== countRun) {
          show(to);
          return;
        }
        const p = Math.min(1, (now - t0) / 900);
        show(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      // If frames stall (background tab), never leave the number mid-count.
      setTimeout(() => {
        if (run === countRun) show(to);
      }, 1000);
    };

    // Phones: the cards are a row you can swipe, and the chip row follows
    // the cards as they move, frame by frame, so the chip of the card in
    // view slides to the left of its row (the row has room after the last
    // chip for that: --vx-tail, css/home-phone.css). The chip whose card is
    // nearest becomes the chosen one as soon as it is nearest. Picking a chip
    // scrolls the cards to its card, and the chips follow. Reduced motion or
    // Calm: the cards jump, and the chips with them.
    const phoneV = window.matchMedia("(max-width: 640px)");
    const list = vx.querySelector(".vx-list");
    const behave = () => (reduceV.matches ? "auto" : "smooth");
    const padOf = (el) => parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const sizeTail = () => {
      if (!phoneV.matches) {
        list.style.removeProperty("--vx-tail");
        return;
      }
      const last = items[items.length - 1];
      list.style.setProperty("--vx-tail", Math.max(0, list.clientWidth - last.offsetWidth - 2 * padOf(list)) + "px");
    };
    // Where each card and each chip sits when it is "in view" (scroll
    // positions; the last ones as far as each row can go).
    const stops = (row, els) => {
      const max = row.scrollWidth - row.clientWidth;
      return els.map((el) => Math.min(max, Math.max(0, el.offsetLeft - els[0].offsetLeft)));
    };
    // A picked chip: both rows glide from where they are now straight to it
    // (the chips in step with the cards), and the chip stays chosen all the
    // way, with no stop at the ones in between (follow, below).
    let aim = null;
    const cardInView = (i) => {
      const at = stops(card, panels)[i],
        chipAt = stops(list, items)[i];
      if (aim && aim.c1 === at) return; // already on its way (focus, then click)
      if (Math.abs(card.scrollLeft - at) <= 1) {
        if (Math.abs(list.scrollLeft - chipAt) > 1) list.scrollTo({ left: chipAt, behavior: behave() });
        return;
      }
      aim = { c0: card.scrollLeft, c1: at, l0: list.scrollLeft, l1: chipAt, until: performance.now() + 2000 };
      card.scrollTo({ left: at, behavior: behave() });
    };

    const open = (i, moveFocus, fromSwipe) => {
      current = i;
      if (phoneV.matches && !fromSwipe) cardInView(i);
      items.forEach((it, k) => {
        const on = k === i;
        it.classList.toggle("is-active", on);
        tabs[k].setAttribute("aria-pressed", String(on));
        panels[k].classList.toggle("is-on", on);
        if (on) panels[k].removeAttribute("aria-hidden");
        else panels[k].setAttribute("aria-hidden", "true");
      });
      const num = panels[i].querySelector(".value-num[data-to]");
      if (num) countUp(num);
      if (moveFocus) tabs[i].focus();
    };

    const syncPause = () => {
      vx.classList.toggle("is-paused", !inView || focused);
      // The AI card's colour pools stop only off screen, not while a chip has focus.
      vx.classList.toggle("is-away", !inView);
    };

    // Each option is a plain button in the Tab order. Reaching one shows its
    // card: Tab and Shift+Tab (or the arrow keys) move between them, a click
    // works too, and focus stays on the option. The card isn't a Tab stop;
    // screen readers hear which option is chosen and the card's new content.
    const choose = (k, fromSwipe) => {
      if (k === current) return;
      // Announce the new card only when someone chose it (not on the timer).
      card.setAttribute("aria-live", "polite");
      open(k, false, fromSwipe);
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => card.removeAttribute("aria-live"), 1500);
    };
    tabs.forEach((tab, k) => {
      tab.addEventListener("click", () => {
        // Phones: the chosen chip, tapped again, comes back to the left.
        if (k === current && phoneV.matches) cardInView(k);
        else choose(k);
      });
      tab.addEventListener("focus", () => choose(k));
      tab.addEventListener("keydown", (e) => {
        const last = tabs.length - 1;
        let next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = k === last ? 0 : k + 1;
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = k === 0 ? last : k - 1;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = last;
        if (next !== null) {
          e.preventDefault();
          tabs[next].focus();
        }
      });
    });
    items.forEach((it, k) => {
      it.querySelector(".vx-bar i").addEventListener("animationend", () => {
        if (k === current) open((current + 1) % items.length);
      });
    });
    // Pause for keyboard focus only. A mouse or touch click also focuses the
    // tab, and that focus lingers after the pointer leaves; counting it would
    // freeze the timer until the visitor clicked somewhere else on the page.
    // Keyboard focus is the kind that shows a focus ring (:focus-visible).
    // Focus that arrives right after a pointer press is treated as pointer
    // focus too, whatever the browser's own heuristics say.
    let lastPointerDown = -Infinity;
    const isKeyboardFocus = (el) => {
      if (performance.now() - lastPointerDown < 500) return false;
      try {
        return el.matches(":focus-visible");
      } catch (err) {
        return false;
      }
    };
    // A pointer press inside the section also ends any keyboard pause. Capture phase: runs before focus moves.
    vx.addEventListener(
      "pointerdown",
      () => {
        lastPointerDown = performance.now();
        if (focused) {
          focused = false;
          syncPause();
        }
      },
      true,
    );
    vx.addEventListener("focusin", (e) => {
      focused = isKeyboardFocus(e.target);
      syncPause();
    });
    vx.addEventListener("focusout", (e) => {
      if (!vx.contains(e.relatedTarget)) {
        focused = false;
        syncPause();
      }
    });

    // Phones: as the cards move, the chips move with them (the same share of
    // the way between two chips as between two cards), and the nearest card
    // chooses its chip. If the chip row was swiped on its own, a new card
    // swipe starts from where the chips are and eases onto the card's place
    // over one card's width, so the row never snaps.
    let followRaf = 0,
      lastS = 0,
      lastT = 0,
      s0 = 0,
      bias = 0;
    const chipFor = (c, x, s) => {
      let i = 0;
      while (i < c.length - 2 && s > c[i + 1]) i++;
      const span = c[i + 1] - c[i];
      const t = span > 0 ? Math.min(1, Math.max(0, (s - c[i]) / span)) : 0;
      return { at: x[i] + (x[i + 1] - x[i]) * t, near: t < 0.5 ? i : i + 1 };
    };
    const follow = () => {
      followRaf = 0;
      if (!phoneV.matches) return;
      const c = stops(card, panels),
        x = stops(list, items),
        s = card.scrollLeft,
        now = performance.now();
      if (aim && now > aim.until) aim = null;
      if (aim) {
        const d = aim.c1 - aim.c0,
          t = d ? Math.min(1, Math.max(0, (s - aim.c0) / d)) : 1;
        list.scrollLeft = aim.l0 + (aim.l1 - aim.l0) * t;
        if (Math.abs(s - aim.c1) <= 1) aim = null;
        lastS = s0 = s;
        lastT = now;
        bias = 0;
        return;
      }
      // A new movement (the cards were still): note how far the chips are
      // from where the cards would put them.
      if (now - lastT > 150) {
        s0 = lastS;
        bias = list.scrollLeft - chipFor(c, x, s0).at;
      }
      lastS = s;
      lastT = now;
      const f = chipFor(c, x, s),
        fade = Math.max(0, 1 - Math.abs(s - s0) / (c[1] - c[0] || 1));
      list.scrollLeft = f.at + bias * fade;
      if (!fade) bias = 0;
      if (f.near !== current) choose(f.near, true);
    };
    card.addEventListener(
      "scroll",
      () => {
        if (!followRaf) followRaf = requestAnimationFrame(follow);
      },
      { passive: true },
    );
    // A finger on the cards takes over from a picked chip's glide.
    card.addEventListener(
      "pointerdown",
      () => {
        if (aim) {
          aim = null;
          lastT = 0;
        }
      },
      { passive: true },
    );
    sizeTail();
    addEventListener("resize", sizeTail);
    phoneV.addEventListener("change", sizeTail);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeTail);

    if (!reduceV.matches && "IntersectionObserver" in window) {
      syncPause();
      new IntersectionObserver(
        (entries) => {
          inView = entries.some((e) => e.isIntersecting);
          if (inView && !started) {
            started = true;
            vx.classList.add("is-playing");
            const num = panels[current].querySelector(".value-num[data-to]");
            if (num) countUp(num);
          }
          syncPause();
        },
        { threshold: 0.35 },
      ).observe(vx);
    }
  }
  // 11c) Locked case studies (Home cards, Works cards and "Next project").
  //      A locked link opens the password dialog instead of navigating; the
  //      lock card on a locked case study's page opens it too.
  //      The password is checked by the Cloudflare Worker (portfolio-auth) at
  //      /api/unlock, against the PORTFOLIO_PASSWORD secret; it is never in
  //      this site. A right password makes the Worker set a signed cookie
  //      (ends when the browser closes, 2 hours at most), and the Worker then
  //      serves the full locked pages instead of the placeholders in works/.
  //      To change the password: Cloudflare -> Workers & Pages ->
  //      portfolio-auth -> Settings -> Variables and secrets.
  const lockDialog = document.getElementById("lockDialog");
  if (lockDialog && typeof lockDialog.showModal === "function") {
    const lockForm = document.getElementById("lockForm");
    const lockInput = document.getElementById("lockInput");
    const lockError = document.getElementById("lockError");
    const submitBtn = lockForm.querySelector("button[type=submit]");
    // A note for this tab only, so locked links can skip the dialog once
    // unlocked. The real check is the Worker's cookie; if that has expired,
    // the page shows its lock card again (and case.js clears this note).
    const unlockedKey = "caseStudiesUnlocked";
    let pendingHref = "";

    const isUnlocked = () => {
      try {
        return sessionStorage.getItem(unlockedKey) === "1";
      } catch (e) {
        return false;
      }
    };
    const setError = (msg) => {
      lockError.textContent = msg;
      lockInput.setAttribute("aria-invalid", msg ? "true" : "false");
    };
    const shake = () => {
      lockInput.classList.remove("is-wrong");
      void lockInput.offsetWidth;
      lockInput.classList.add("is-wrong");
      lockInput.select();
    };

    const askForPassword = (href) => {
      pendingHref = href;
      lockInput.value = "";
      setError("");
      lockDialog.showModal();
      lockInput.focus();
    };
    // Locked links: home cards, Works cards, and the case study's "Next project".
    document
      .querySelectorAll(".project[data-locked] .project-link, .wk-item[data-locked] .wk-card, .cs-next[data-locked]")
      .forEach((link) => {
        link.addEventListener("click", (e) => {
          if (isUnlocked()) return;
          e.preventDefault();
          askForPassword(link.getAttribute("href"));
        });
      });
    // The lock card on a locked case study: unlock, then reload this page.
    document.querySelectorAll("[data-lock-open]").forEach((btn) => {
      btn.addEventListener("click", () => askForPassword(""));
    });

    document.getElementById("lockCancel").addEventListener("click", () => lockDialog.close());
    // Click on the dimmed backdrop (outside the form) closes it too.
    lockDialog.addEventListener("click", (e) => {
      if (e.target === lockDialog) lockDialog.close();
    });

    lockForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const value = lockInput.value;
      if (!value) {
        setError("Enter the password to continue.");
        shake();
        lockInput.focus();
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch("/api/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ password: value }),
        });
        if (res.status === 401) {
          // Clear first, so a repeat of the same message is read out again.
          setError("");
          requestAnimationFrame(() => setError("That password didn't work. Check it and try again."));
          shake();
          return;
        }
        if (!res.ok) throw new Error("status " + res.status);
        try {
          sessionStorage.setItem(unlockedKey, "1");
        } catch (err) {
          /* private mode */
        }
        lockDialog.close();
        // Go to the locked case study, or reload this one so the Worker sends
        // the full page.
        if (pendingHref) window.location.href = pendingHref;
        else window.location.reload();
      } catch (err) {
        setError("Couldn't check the password just now. Try again in a moment.");
        shake();
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
    lockInput.addEventListener("input", () => {
      if (lockError.textContent) setError("");
    });
  }

  // 11b) The password field on a locked case study's page (.gate-card): the
  //      same check as the dialog, in place. Right password: the page reloads
  //      and the Worker sends the full case study.
  document.querySelectorAll("[data-gate-form]").forEach((form) => {
    const input = form.querySelector(".gate-input");
    const error = form.querySelector(".gate-error");
    const go = form.querySelector(".gate-go");
    const setError = (msg) => {
      error.textContent = msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
    };
    const shake = () => {
      input.classList.remove("is-wrong");
      void input.offsetWidth;
      input.classList.add("is-wrong");
      input.select();
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const value = input.value;
      if (!value) {
        setError("Enter the password to continue.");
        shake();
        input.focus();
        return;
      }
      go.disabled = true;
      try {
        const res = await fetch("/api/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ password: value }),
        });
        if (res.status === 401) {
          setError("");
          requestAnimationFrame(() => setError("That password didn't work. Check it and try again."));
          shake();
          return;
        }
        if (!res.ok) throw new Error("status " + res.status);
        try {
          sessionStorage.setItem("caseStudiesUnlocked", "1");
        } catch (err) {
          /* private mode */
        }
        window.location.reload();
      } catch (err) {
        setError("Couldn't check the password just now. Try again in a moment.");
        shake();
      } finally {
        go.disabled = false;
      }
    });
    input.addEventListener("input", () => {
      if (error.textContent) setError("");
    });
  });

  // 12) Copy email: copies the address, swaps the icon to a check and shows a
  //     short "Copied" note for a moment. Falls back to a hidden textarea.
  const copyBtn = document.querySelector(".copy-mail");
  const copyNote = document.querySelector(".copy-note");
  if (copyBtn) {
    let timer;
    const done = (ok) => {
      copyBtn.classList.toggle("is-copied", ok);
      if (copyNote) {
        copyNote.textContent = ok ? "Copied" : "Press Ctrl+C to copy";
        copyNote.classList.add("is-on");
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        copyBtn.classList.remove("is-copied");
        copyNote?.classList.remove("is-on");
      }, 1800);
    };
    copyBtn.addEventListener("click", async () => {
      const text = copyBtn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        done(true);
      } catch (err) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch (e) {
          ok = false;
        }
        ta.remove();
        done(ok);
      }
    });
  }

  // 14b) About "Now": stamp it with the current month, so it never reads stale.
  document.querySelectorAll("[data-now-month]").forEach((t) => {
    const d = new Date();
    t.textContent = d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    t.setAttribute("datetime", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  });

  // 15d) Works intro: who's reading? Pick a role and the big sentence
  //      describes the work in that reader's terms, with the two case studies
  //      to start with (in their project tints). The choice is kept for the
  //      visit. Everything said here is already true elsewhere on the site.
  const rdRoles = document.getElementById("rdRoles");
  const rdLines = document.getElementById("rdLines");
  const rdStart = document.getElementById("rdStart");
  if (rdRoles && rdLines && rdStart) {
    // Each line answers the question that reader is really asking:
    // recruiter, "is he experienced and available?"; design lead, "will he hold
    // the bar?"; product manager, "will he move a number, quickly?";
    // engineer, "will his handoff hurt?"; founder, "can he take this from
    // zero on his own?". Every claim is stated elsewhere on the site.
    const READERS = [
      [
        "anyone",
        "For anyone",
        "I make complicated products feel obvious, and I stay with them until they ship.",
        ["wave", "wealthbasket"],
      ],
      [
        "recruiters",
        "Recruiters",
        "UX designer, five years in. Open to senior roles, remote or in New Delhi, and ready to start in about 30 days.",
        ["wave", "wealthbasket"],
      ],
      [
        "leads",
        "Design leads",
        "Evidence before anyone opens Figma, rough work shared early, and a bar on detail that holds all the way to launch.",
        ["atlasdesignsystem", "wave"],
      ],
      [
        "pms",
        "Product managers",
        "A one-page brief we both sign, clickable prototypes in the first couple of weeks, and a clear way to know it worked.",
        ["supplychainmap", "wealthbasket"],
      ],
      [
        "engineers",
        "Engineers",
        "Every state drawn, edge cases caught in a code prototype first, and someone who can read your pull request and suggest the CSS fix.",
        ["atlasdesignsystem", "supplychainmap"],
      ],
      [
        "founders",
        "Founders",
        "Bring the idea and the deadline. I'll talk to your users, design what matters first and put something real in front of people fast.",
        ["barefootnomads", "zacksinsight"],
      ],
    ];
    const projects = window.CASE_STUDIES || [];
    const lockIc =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const chip = (slug, i) => {
      const p = projects.find((x) => x.slug === slug);
      if (!p) return "";
      const label = p.locked ? `${p.name} (password protected)` : p.name;
      return `<a class="rd-chip" href="/works/${p.slug}" style="--c-bg: var(--${p.tint}-bg); --c-ink: var(--${p.tint}-ink); --i: ${i}" aria-label="${label}">${p.locked ? lockIc : ""}${p.name}</a>`;
    };
    const words = (text) =>
      text
        .split(" ")
        .map((w, i) => `<span class="rd-w" style="--i: ${i}">${w}</span>`)
        .join(" ");
    rdRoles.innerHTML = READERS.map(
      ([key, label]) =>
        `<button class="rd-role" type="button" data-role="${key}" data-label="${label}" aria-pressed="false">${label}</button>`,
    ).join("");
    rdLines.innerHTML = READERS.map(([key, , text]) => `<p class="rd-line" data-role="${key}">${words(text)}</p>`).join(
      "",
    );
    // The sentences share one spot, as tall as the longest of them, so the
    // page below never moves when the reader changes; each sits centred in it.
    const rdTrig = document.getElementById("rdTrig");
    const rdTrigTxt = rdTrig ? rdTrig.querySelector(".rd-trig-txt") : null;
    // Each sentence gets the width that sets it on exactly three lines
    // (the narrowest that still does), so all six read as the same shape.
    // Where even the full width needs more (narrow phones), it uses it all.
    function threeLines(l) {
      const lh = parseFloat(getComputedStyle(l).lineHeight);
      const full = rdLines.clientWidth;
      const lines = () => Math.round(l.offsetHeight / lh);
      l.style.maxWidth = `${full}px`;
      if (lines() > 3) return;
      let lo = 120,
        hi = full;
      while (hi - lo > 2) {
        const mid = (lo + hi) / 2;
        l.style.maxWidth = `${mid}px`;
        if (lines() <= 3) hi = mid;
        else lo = mid;
      }
      l.style.maxWidth = `${Math.ceil(hi) + 1}px`;
    }
    function fitLines() {
      // Not laid out yet (hidden, or a page being restored from the back
      // cache): measuring now would squeeze the sentence to a sliver.
      if (rdLines.clientWidth < 200) return;
      rdLines.querySelectorAll(".rd-line").forEach(threeLines);
      // Phones: the box fits the sentence showing (a short sentence leaves no
      // gap); it eases to the new height when the reader changes. Wider
      // screens: as tall as the longest, so the page below never moves.
      const on = rdLines.querySelector(".rd-line.is-on");
      // As tall as the longest sentence on every screen, so changing the
      // reader never moves the page. Wider screens: the box holds that
      // height. Phones: the box fits the sentence showing, so "Start with"
      // follows it closely, and the difference is kept as space under the
      // chips instead (--rd-spare), which keeps the switcher still.
      const longest = Math.max(...Array.from(rdLines.querySelectorAll(".rd-line"), (l) => l.offsetHeight));
      const reader = rdLines.closest(".wk-reader");
      if (longest > 0) {
        if (matchMedia("(max-width: 640px)").matches && on) {
          rdLines.style.minHeight = "";
          rdLines.style.height = `${on.offsetHeight}px`;
          reader?.style.setProperty("--rd-spare", `${longest - on.offsetHeight}px`);
        } else {
          rdLines.style.height = "";
          rdLines.style.minHeight = `${longest}px`;
          reader?.style.removeProperty("--rd-spare");
        }
      }
    }
    window.addEventListener("resize", () => fitLines());
    let lastW = 0;
    if ("ResizeObserver" in window)
      new ResizeObserver(() => {
        const w = rdLines.clientWidth;
        if (w !== lastW) {
          lastW = w;
          fitLines();
        }
      }).observe(rdLines);
    window.addEventListener("pageshow", () => requestAnimationFrame(() => requestAnimationFrame(fitLines)));
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) requestAnimationFrame(fitLines);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitLines());
    // And again when the display settings change how text is set (easier
    // reading, text size, plain): the lines grow, so the box must too.
    new MutationObserver(() => requestAnimationFrame(fitLines)).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-read", "data-text", "data-text-small", "data-plain", "data-focus", "style"],
    });
    const show = (key, animate) => {
      const r = READERS.find((x) => x[0] === key) || READERS[0];
      rdRoles
        .querySelectorAll(".rd-role")
        .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.role === r[0])));
      rdLines.querySelectorAll(".rd-line").forEach((l) => {
        const on = l.dataset.role === r[0];
        l.classList.toggle("is-on", on);
        l.setAttribute("aria-hidden", String(!on));
        l.classList.remove("is-in");
        if (on && animate) {
          void l.offsetWidth;
          l.classList.add("is-in");
        }
      });
      rdStart.innerHTML = '<span class="rd-start-label">Start with</span> ' + r[3].map(chip).join(" ");
      rdStart.classList.remove("is-in");
      if (animate) {
        void rdStart.offsetWidth;
        rdStart.classList.add("is-in");
      }
      try {
        sessionStorage.setItem("reader", r[0]);
      } catch (e) {
        /* private mode */
      }
      placeRole(animate);
      fitLines();
      if (rdTrigTxt) rdTrigTxt.textContent = r[1].replace(/^For /, "").toLowerCase();
    };

    // Phones: the roles become one row you swipe sideways (CSS). An ink
    // underline slides to the chosen role, which glides to the middle of
    // the row; the edges fade only where there are more roles to see.
    const rdInd = document.createElement("span");
    rdInd.className = "rd-ind";
    rdInd.setAttribute("aria-hidden", "true");
    rdRoles.append(rdInd);
    const phone = window.matchMedia("(max-width: 640px)");
    const fadeEdges = () => {
      const max = rdRoles.scrollWidth - rdRoles.clientWidth;
      rdRoles.classList.toggle("is-more-l", rdRoles.scrollLeft > 2);
      rdRoles.classList.toggle("is-more-r", rdRoles.scrollLeft < max - 2);
    };
    // Wider screens: the underline sits just under the chosen role (the
    // roles can wrap onto two rows, so it moves down as well as across).
    function placeRole(animate) {
      const b = rdRoles.querySelector('.rd-role[aria-pressed="true"]');
      if (!b) return;
      rdInd.style.width = `${b.offsetWidth}px`;
      // Phones: an underline on the swipeable row. Wider screens: a pill
      // that sits behind the chosen role (CSS gives it its look).
      rdInd.style.height = phone.matches ? "" : `${b.offsetHeight}px`;
      rdInd.style.transform = phone.matches
        ? `translateX(${b.offsetLeft}px)`
        : `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
      if (!phone.matches) return;
      rdRoles.scrollTo({
        left: b.offsetLeft - (rdRoles.clientWidth - b.offsetWidth) / 2,
        behavior: animate && !reduce.matches ? "smooth" : "auto",
      });
      fadeEdges();
    }
    rdRoles.addEventListener("scroll", fadeEdges, { passive: true });

    // A cue that the row slides: once per visit, it peeks a little to the
    // left when it first comes into view.
    let hinted = false;
    try {
      hinted = sessionStorage.getItem("rdHint") === "1";
    } catch (e) {
      /* private mode */
    }
    if (!hinted && !reduce.matches && "IntersectionObserver" in window) {
      const hintIo = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting || !phone.matches) return;
          hintIo.disconnect();
          if (!rdRoles.classList.contains("is-more-r")) return;
          try {
            sessionStorage.setItem("rdHint", "1");
          } catch (e) {
            /* private mode */
          }
          const from = rdRoles.scrollLeft;
          setTimeout(() => {
            rdRoles.scrollTo({ left: from + 56, behavior: "smooth" });
            setTimeout(() => rdRoles.scrollTo({ left: from, behavior: "smooth" }), 650);
          }, 900);
        },
        { threshold: 1 },
      );
      // Not while the loading screen is still up.
      if (document.documentElement.classList.contains("is-preloading"))
        document.addEventListener("preloader:done", () => hintIo.observe(rdRoles), { once: true });
      else hintIo.observe(rdRoles);
    }
    const replace = () => placeRole(false);
    if (phone.addEventListener) phone.addEventListener("change", replace);
    window.addEventListener("resize", replace);
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(() => {
        replace();
        requestAnimationFrame(() => rdRoles.classList.add("is-ready"));
      });
    else rdRoles.classList.add("is-ready");

    let saved = "anyone";
    try {
      saved = sessionStorage.getItem("reader") || "anyone";
    } catch (e) {
      /* private mode */
    }
    show(saved, false);
    // The reader picker: the last word of "The work, explained for …" opens
    // the list; choosing, Escape or a click elsewhere closes it.
    if (rdTrig) {
      const roleBtns = () => Array.from(rdRoles.querySelectorAll(".rd-role"));
      const openMenu = () => {
        rdRoles.hidden = false;
        rdTrig.setAttribute("aria-expanded", "true");
        requestAnimationFrame(() => rdRoles.classList.add("is-open"));
        (rdRoles.querySelector('.rd-role[aria-pressed="true"]') || roleBtns()[0]).focus();
      };
      const closeMenu = (focus) => {
        if (rdRoles.hidden) return;
        rdTrig.setAttribute("aria-expanded", "false");
        rdRoles.classList.remove("is-open");
        rdRoles.hidden = true;
        if (focus) giveBack(rdTrig);
      };
      rdTrig.addEventListener("click", () => (rdRoles.hidden ? openMenu() : closeMenu(false)));
      rdRoles.addEventListener("click", (e) => {
        if (e.target.closest(".rd-role")) closeMenu(true);
      });
      rdRoles.addEventListener("keydown", (e) => {
        const list = roleBtns();
        const i = list.indexOf(document.activeElement);
        if (e.key === "Escape") {
          e.preventDefault();
          closeMenu(true);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          list[(i + 1) % list.length].focus();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          list[(i - 1 + list.length) % list.length].focus();
        } else if (e.key === "Tab") closeMenu(false);
      });
      document.addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".rd-pick-at")) closeMenu(false);
      });
    }
    rdRoles.addEventListener("click", (e) => {
      const b = e.target.closest(".rd-role");
      if (b && b.getAttribute("aria-pressed") !== "true") show(b.dataset.role, true);
    });

    // Swipe the sentence sideways for the next or previous reader (touch).
    // It follows the finger a little, with growing resistance, and a quick
    // flick counts as much as a long drag.
    const step = (dir) => {
      const i = READERS.findIndex((x) => x[0] === rdRoles.querySelector('.rd-role[aria-pressed="true"]').dataset.role);
      const next = READERS[i + dir];
      if (next) show(next[0], true);
      return !!next;
    };
    let sw = null;
    const settle = () => {
      rdLines.style.transition =
        "transform 0.3s cubic-bezier(0.23, 1, 0.32, 1), height 0.3s cubic-bezier(0.23, 1, 0.32, 1)";
      rdLines.style.transform = "";
    };
    rdLines.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || sw) return;
      sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0 };
      rdLines.style.transition = "none";
    });
    rdLines.addEventListener("pointermove", (e) => {
      if (!sw || e.pointerId !== sw.id) return;
      sw.dx = e.clientX - sw.x;
      if (!reduce.matches) {
        const w = rdLines.clientWidth;
        const pull = (sw.dx * w * 0.35) / (w + 0.35 * Math.abs(sw.dx));
        rdLines.style.transform = `translateX(${pull}px)`;
      }
    });
    const endSwipe = (e) => {
      if (!sw || e.pointerId !== sw.id) return;
      const { dx } = sw;
      const v = Math.abs(dx) / Math.max(1, performance.now() - sw.t);
      const dy = Math.abs(e.clientY - sw.y);
      sw = null;
      settle();
      if (e.type === "pointerup" && Math.abs(dx) > dy * 1.5 && (Math.abs(dx) > 56 || (Math.abs(dx) > 20 && v > 0.3)))
        step(dx < 0 ? 1 : -1);
    };
    rdLines.addEventListener("pointerup", endSwipe);
    rdLines.addEventListener("pointercancel", endSwipe);
  }

  // 15a) About: the looping animations (the career path's pulsing ring, the
  //      music card, the book shelf) pause while their section is off
  //      screen, so they cost nothing while you read elsewhere. CSS:
  //      .is-offscreen.
  const loops = document.querySelectorAll(".ab-path, .off-music, .off-books, .ab-life");
  if (loops.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => en.target.classList.toggle("is-offscreen", !en.isIntersecting));
      },
      { rootMargin: "100px 0px" },
    );
    loops.forEach((el) => io.observe(el));
  }

  // 15b) About books: a random order on every visit, and "Right now"
  //      changes every two weeks. Each two-week
  //      period since 5 Jan 2026 picks a book from the shelf (stepping by 7
  //      through the list, so it jumps around and every book comes up before
  //      any repeats), and everyone sees the same one. The pick gets the
  //      "Reading" tag on the shelf.
  const shelf = document.querySelector(".bm-track");
  // The shelf is in a random order on every visit. It holds the books twice
  // (the second set loops the scroll), so both sets get the same order.
  if (shelf) {
    const all = Array.from(shelf.querySelectorAll(".bcv[data-book]"));
    const half = all.length / 2;
    const order = Array.from({ length: half }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [order[i], order[k]] = [order[k], order[i]];
    }
    const frag = document.createDocumentFragment();
    [0, 1].forEach((set) =>
      order.forEach((i) => {
        if (set) all[set * half + i].classList.add("is-loop");
        frag.appendChild(all[set * half + i]);
      }),
    );
    shelf.appendChild(frag);
    // Books are not all one height: each gets its own size (the same in
    // both sets, so the loop stays seamless).
    const SIZES = [1, 0.92, 0.97, 0.89, 0.95];
    all.forEach((b) => b.style.setProperty("--s", String(SIZES[Number(b.dataset.book) % SIZES.length])));
  }
  // The book being read now is marked on the shelf (a new pick every two weeks).
  if (shelf) {
    const covers = Array.from(shelf.querySelectorAll(".bcv[data-book]"));
    const n = covers.length / 2;
    const period = Math.floor((Date.now() - Date.UTC(2026, 0, 5)) / (14 * 864e5));
    const pick = (((period * 7 + 3) % n) + n) % n;
    covers.forEach((cv) => {
      const on = Number(cv.dataset.book) === pick;
      cv.classList.toggle("is-reading", on);
      const tag = cv.querySelector(".bcv-tag");
      if (on && !tag) cv.insertAdjacentHTML("beforeend", '<span class="bcv-tag">Now reading</span>');
      if (!on && tag) tag.remove();
    });
  }

  // Stickers (.hs) on headings: the heading gets .is-in the first time it
  //    is on screen, so its sticker pops on then (CSS).
  const stickerHosts = Array.from(
    new Set(
      Array.from(document.querySelectorAll(".hs"))
        .map((el) => el.closest("h1, h2"))
        .filter(Boolean),
    ),
  );
  if (stickerHosts.length && "IntersectionObserver" in window) {
    const stickIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            stickIo.unobserve(en.target);
          }
        });
      },
      { threshold: 0.6 },
    );
    stickerHosts.forEach((el) => stickIo.observe(el));
  } else stickerHosts.forEach((el) => el.classList.add("is-in"));

  // About, "On this page": shows once the opening spread has scrolled away,
  // and highlights the section you're reading (as on the case studies).
  const abSide = document.querySelector(".ab-side");
  if (abSide) {
    const hero = document.querySelector(".ab-hero");
    const links = Array.from(abSide.querySelectorAll(".cs-toc a"));
    const secs = links.map((l) => document.getElementById(l.getAttribute("href").slice(1)));
    const shell = document.getElementById("shellScroll");
    let ticking = false;
    const render = () => {
      ticking = false;
      const mark = window.innerHeight * 0.45;
      abSide.classList.toggle("is-shown", !hero || hero.getBoundingClientRect().bottom < mark);
      let active = -1;
      secs.forEach((sec, i) => {
        if (sec && sec.getBoundingClientRect().top < mark) active = i;
      });
      // Short last sections never reach the mark, so the page bottom selects the last one.
      const doc = document.documentElement;
      const atBottom =
        shell && shell.scrollHeight > shell.clientHeight + 1
          ? shell.scrollTop + shell.clientHeight >= shell.scrollHeight - 2
          : window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
      if (atBottom && active >= 0) active = secs.length - 1;
      links.forEach((l, i) => {
        const on = i === Math.max(0, active);
        l.classList.toggle("is-active", on);
        if (on) l.setAttribute("aria-current", "true");
        else l.removeAttribute("aria-current");
      });
    };
    const request = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(render);
      }
    };
    render();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    if (shell) shell.addEventListener("scroll", request, { passive: true });
  }

  // Project cards with a clip (projects.js "video"): it plays, silent and
  // looping, only while the card is on screen and the tab is in front. It is
  // fetched the first time its card comes near. With motion reduced or in
  // Calm it stays on its still frame.
  const cardVids = Array.from(document.querySelectorAll("video[data-card-video]"));
  if (cardVids.length && "IntersectionObserver" in window) {
    const seen = new Set();
    const sync = (v) => {
      if (seen.has(v) && !document.hidden && !reduce.matches) {
        if (v.preload === "none") {
          v.preload = "auto";
          v.load();
        }
        v.muted = true;
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } else v.pause();
    };
    const vidIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) seen.add(en.target);
          else seen.delete(en.target);
          sync(en.target);
        });
      },
      { rootMargin: "200px 0px" },
    );
    cardVids.forEach((v) => vidIo.observe(v));
    document.addEventListener("visibilitychange", () => cardVids.forEach(sync));
    reduce.addEventListener("change", () => cardVids.forEach(sync));
  }

  // "Life, lately" on About: an endless row that runs slowly on its own and
  // can be dragged or swiped either way; a fling carries on and eases back
  // to the slow run. The pictures are listed twice, so wrapping the position
  // by the width of one set never shows a seam. Hovering slows it, it stops
  // off screen, and with reduced motion it only moves when dragged. The left
  // and right arrow keys move it by one picture.
  const lfRow = document.querySelector(".lf-row");
  const lfTrack = lfRow && lfRow.querySelector(".lf-track");
  if (lfTrack) {
    const section = lfRow.closest(".ab-life");
    // A new order on every visit; the hidden second set follows the same
    // order, so the loop still has no seam.
    {
      const cards = Array.from(lfTrack.children);
      const half = cards.length / 2;
      const order = Array.from({ length: half }, (_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      const frag = document.createDocumentFragment();
      [0, 1].forEach((set) => order.forEach((i) => frag.appendChild(cards[set * half + i])));
      lfTrack.appendChild(frag);
    }
    // The videos in the strip play silently, each only while its card is on
    // screen (the strip moves, so they start and stop as cards pass), and
    // load only then. Reduced motion (or Calm) leaves them on their still.
    const lfVideos = Array.from(lfTrack.querySelectorAll("video[data-life-video]"));
    // Their stills (data-poster) load as the strip comes near, not with the
    // page: the strip is far down, and they'd hold up everything above it.
    const stills = () =>
      lfVideos.forEach((vid) => {
        if (vid.dataset.poster) {
          vid.poster = vid.dataset.poster;
          delete vid.dataset.poster;
        }
      });
    if (section && "IntersectionObserver" in window) {
      const near = new IntersectionObserver(
        (en) => {
          if (en[0].isIntersecting) {
            stills();
            near.disconnect();
          }
        },
        { rootMargin: "1000px 0px" },
      );
      near.observe(section);
    } else stills();
    if (lfVideos.length && "IntersectionObserver" in window) {
      const lfSeen = new Set();
      const lfSync = (vid) => {
        if (lfSeen.has(vid) && !reduce.matches) {
          vid.muted = true;
          vid.play().catch(() => {});
        } else if (!vid.paused) vid.pause();
      };
      const lfIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) lfSeen.add(en.target);
            else lfSeen.delete(en.target);
            lfSync(en.target);
          });
        },
        { rootMargin: "0px 160px" },
      );
      lfVideos.forEach((vid) => lfIo.observe(vid));
      if (reduce.addEventListener) reduce.addEventListener("change", () => lfVideos.forEach(lfSync));
    }
    const BASE = 0.045; // px per ms, the slow run
    let x = 0; // distance moved to the left, in px
    let v = reduce.matches ? 0 : BASE; // current speed
    let setW = 0;
    let hover = false;
    let drag = null;
    let last = 0;
    const measure = () => {
      const cards = lfTrack.children;
      const half = cards[cards.length / 2];
      setW = half ? half.offsetLeft - cards[0].offsetLeft : lfTrack.scrollWidth / 2;
    };
    const wrap = () => {
      if (setW) x = ((x % setW) + setW) % setW;
    };
    const draw = () => {
      lfTrack.style.transform = "translate3d(" + -x + "px, 0, 0)";
    };
    // The run only ticks while it can move: on screen, the tab in view, and
    // not Calm (reduced motion), where it stays put unless dragged (drag and
    // the arrow keys draw it themselves).
    let raf = 0,
      inView = true;
    const live = () => inView && !document.hidden && !reduce.matches;
    const frame = (now) => {
      raf = 0;
      if (!live()) return;
      const dt = Math.min(48, now - (last || now));
      last = now;
      if (!drag) {
        const want = hover ? BASE * 0.35 : BASE;
        v += (want - v) * Math.min(1, dt / 420); // eases back to the slow run
        x += v * dt;
        wrap();
        draw();
      }
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && live()) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    measure();
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(lfTrack);
    if (section && "IntersectionObserver" in window)
      new IntersectionObserver(
        (en) => {
          inView = en[0].isIntersecting;
          run();
        },
        { rootMargin: "100px 0px" },
      ).observe(section);
    document.addEventListener("visibilitychange", run);
    if (reduce.addEventListener)
      reduce.addEventListener("change", () => {
        if (reduce.matches) v = 0;
        run();
      });
    run();
    lfRow.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") hover = true;
    });
    lfRow.addEventListener("pointerleave", () => {
      hover = false;
    });

    let justDragged = false;
    lfRow.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: x, on: false, hist: [[e.clientX, e.timeStamp]] };
    });
    lfRow.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      const dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        } // a vertical swipe scrolls the page
        drag.on = true;
        drag.from = x + dx;
        lfRow.setPointerCapture(e.pointerId);
        lfRow.classList.add("is-dragging");
      }
      x = drag.from - dx;
      wrap();
      draw();
      drag.hist.push([e.clientX, e.timeStamp]);
      if (drag.hist.length > 5) drag.hist.shift();
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!d.on) return;
      lfRow.classList.remove("is-dragging");
      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 0);
      const a = d.hist[0];
      const b = d.hist[d.hist.length - 1];
      const fling = b[1] > a[1] ? -(b[0] - a[0]) / (b[1] - a[1]) : 0;
      v = reduce.matches ? 0 : Math.max(-3, Math.min(3, fling)); // carries on, then eases back
      last = 0;
    };
    lfRow.addEventListener("pointerup", endDrag);
    lfRow.addEventListener("pointercancel", endDrag);
    lfRow.addEventListener(
      "click",
      (e) => {
        if (justDragged) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
    lfRow.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const card = lfTrack.children[1];
      const step = card ? card.offsetLeft - lfTrack.children[0].offsetLeft : 240;
      x += e.key === "ArrowRight" ? step : -step;
      wrap();
      draw();
    });
  }

  // Names you can hear: "Pallav" in the About title and "Pallav Bhatnagar"
  // above the Home title. Clicking one plays its recording (data-say), from
  // the start each time. It loads when the pointer comes near or the name
  // gets focus, so it's ready by the click. It plays even with "Quiet
  // sounds" on, since it only ever plays when someone asks for it.
  document.querySelectorAll("button.say[data-say]").forEach((sayBtn) => {
    let say = null;
    const ready = () => {
      if (!say) {
        say = new Audio(sayBtn.dataset.say);
        say.preload = "auto";
      }
      return say;
    };
    sayBtn.addEventListener("pointerenter", ready, { once: true });
    sayBtn.addEventListener("focus", ready, { once: true });
    sayBtn.addEventListener("click", () => {
      const a = ready();
      a.pause();
      a.currentTime = 0;
      a.play().catch(() => {});
    });
  });

  // 15) About hero, "the table": the snapshots drop onto the table one
  //     after another once the page shows (after the loader). CSS does the
  //     motion; reduced motion shows them already in place.
  const table = document.querySelector(".ab-table");
  if (table) {
    // At a glance, just under the numbers, comes in on the same beat when
    // any of it is on screen, rather than waiting to be scrolled further in.
    const glance = document.querySelector(".ab-glance");
    const drop = () =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          table.classList.add("is-in");
          if (glance && glance.getBoundingClientRect().top < window.innerHeight)
            glance.querySelectorAll(".ab-r, .ab-facts").forEach((el) => el.classList.add("is-in"));
        }),
      );
    if (document.documentElement.classList.contains("is-preloading"))
      document.addEventListener("preloader:leaving", drop, { once: true });
    else drop();

    // Tablets and phones: the snapshots run as an endless strip that drifts
    // on its own and can be pulled along by hand (it keeps the flick's
    // speed, then eases back to the drift). A copy of the set follows the
    // set, so the loop never shows a seam. Pauses off screen and while the
    // tab is hidden; reduced motion: no drift, still draggable.
    const pile = table.querySelector(".ab-pile");
    const narrow = window.matchMedia("(max-width: 1023px)");
    if (pile) {
      // A new arrangement on every visit: the snapshots swap places at
      // random (the spots stay clear of the words), each a little off its
      // spot and turned its own way; the strip on phones gets the new order.
      const snaps = Array.from(pile.querySelectorAll(".ab-snap"));
      for (let i = snaps.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [snaps[i], snaps[j]] = [snaps[j], snaps[i]];
      }
      // Real photos always make the table: a photo that lands among the
      // spares (see below) swaps with a drawn card that's on the table.
      const SHOWN = 8;
      const isPhoto = (el) => !!el.querySelector(".ab-snap-pic img");
      for (let i = SHOWN; i < snaps.length; i++) {
        if (!isPhoto(snaps[i])) continue;
        const drawn = snaps
          .slice(0, SHOWN)
          .map((el, k) => (isPhoto(el) ? -1 : k))
          .filter((k) => k >= 0);
        if (!drawn.length) break;
        const j = drawn[Math.floor(Math.random() * drawn.length)];
        [snaps[i], snaps[j]] = [snaps[j], snaps[i]];
      }
      const jitter = (n) => (Math.random() * 2 - 1) * n;
      snaps.forEach((el, i) => {
        el.dataset.jy = jitter(1).toFixed(3);
        el.style.setProperty("--r", ((i % 2 ? 1 : -1) * (3 + Math.random() * 6)).toFixed(1));
        el.style.setProperty("--i", String(i));
        // Eight fit around the words on the table; any more show only in
        // the strip on phones.
        el.classList.toggle("is-spare", i >= SHOWN);
        pile.append(el);
      });
      // On the table (tablets and desktops) the snapshots hug the words: two
      // staggered columns on each side, sized to the room there, a small gap
      // from the text, a little vertical jitter. Recomputed on resize.
      const copyEl = table.querySelector(".ab-table-copy");
      const hug = () => {
        if (narrow.matches || !copyEl) return;
        const pr = pile.getBoundingClientRect();
        // With the Ask panel open beside the page the column is narrow, so
        // the snapshots hug the words' real edges (the longest line, not the
        // box: a wrapped line leaves its box wider than the text in it).
        const cr = !document.body.classList.contains("ask-open")
          ? copyEl.getBoundingClientRect()
          : (() => {
              let l = Infinity,
                r = -Infinity;
              const tw = document.createTreeWalker(copyEl, NodeFilter.SHOW_TEXT);
              const rg = document.createRange();
              for (let n = tw.nextNode(); n; n = tw.nextNode()) {
                if (!n.textContent.trim() || n.parentElement.closest(".say-tip")) continue;
                rg.selectNodeContents(n);
                for (const q of rg.getClientRects()) {
                  if (q.width > 1) {
                    l = Math.min(l, q.left);
                    r = Math.max(r, q.right);
                  }
                }
              }
              return l < r ? { left: l, right: r } : copyEl.getBoundingClientRect();
            })();
        const H = pr.height;
        const side = cr.left - pr.left;
        const gap = 28;
        // Panel open beside the page: the two columns on each side overlap
        // more (a messier pile), so the snapshots stay big in the narrow column.
        const open = document.body.classList.contains("ask-open");
        const spread = open ? 0.58 : 0.94;
        const w = Math.max(70, Math.min(148, (side - gap) / (1 + spread)));
        const h = w * 1.24;
        pile.style.setProperty("--w", `${w}px`);
        pile.classList.toggle("is-tight", w < 124);
        const innerL = cr.left - pr.left - gap - w;
        const innerR = cr.right - pr.left + gap;
        const step = w * spread;
        // [x, y as a share of the free height] for the 8 spots.
        const free = Math.max(0, H - h);
        const spotsXY = [
          [innerL - step, 0.02],
          [innerL, 0.3],
          [innerL - step, 0.62],
          [innerL, 0.94],
          [innerR + step, 0.04],
          [innerR, 0.32],
          [innerR + step, 0.64],
          [innerR, 0.94],
        ];
        Array.from(pile.querySelectorAll(".ab-snap:not(.is-copy):not(.is-spare)")).forEach((el, i) => {
          const [x, f] = spotsXY[i % spotsXY.length];
          const y = Math.max(0, Math.min(free, free * f + Number(el.dataset.jy || 0) * h * 0.12));
          el.style.left = `${Math.round(Math.max(w * 0.12, Math.min(pr.width - w * 1.12, x)))}px`;
          el.style.top = `${Math.round(y)}px`;
        });
      };
      // Touch screens on the spread (iPad landscape): a tap straightens a
      // snapshot, brings it to the top and opens its line, as hovering does
      // with a mouse; tapping it again, or anywhere else, closes it.
      let tapAt = null;
      pile.addEventListener("pointerdown", (e) => {
        tapAt = e.pointerType === "mouse" || narrow.matches ? null : [e.clientX, e.clientY];
      });
      pile.addEventListener("pointerup", (e) => {
        if (!tapAt || narrow.matches) return;
        const moved = Math.hypot(e.clientX - tapAt[0], e.clientY - tapAt[1]) > 10;
        tapAt = null;
        const el = e.target.closest(".ab-snap");
        if (moved || !el) return;
        const wasOpen = el.classList.contains("is-open");
        pile.querySelectorAll(".ab-snap.is-open").forEach((x) => x.classList.remove("is-open"));
        if (!wasOpen) el.classList.add("is-open");
      });
      document.addEventListener("pointerdown", (e) => {
        if (narrow.matches || e.pointerType === "mouse" || e.target.closest(".ab-pile .ab-snap")) return;
        pile.querySelectorAll(".ab-snap.is-open").forEach((x) => x.classList.remove("is-open"));
      });
      const track = document.createElement("div");
      track.className = "ab-track";
      Array.from(pile.children).forEach((el) => track.append(el));
      Array.from(track.children).forEach((el) => {
        const copy = el.cloneNode(true);
        copy.classList.add("is-copy");
        copy.setAttribute("aria-hidden", "true");
        track.append(copy);
      });
      pile.append(track);
      const DRIFT = 0.03; // px per ms
      let pos = 0,
        vel = -DRIFT,
        last = 0,
        raf = 0,
        setW = 0,
        drag = null,
        inView = true,
        held = false;
      // A tap on a snapshot straightens it and opens its line, and the strip
      // stops; a second tap closes it and the strip runs on.
      // While one is open the strip keeps its closed height (.is-held lets
      // the taller card hang below it), so the section, and the clouds
      // drawn to its size, never stretch; it lets go once the card has
      // closed again.
      let unholdT = 0;
      const closeOpen = () => {
        const had = !!track.querySelector(".ab-snap.is-open");
        track.querySelectorAll(".ab-snap.is-open").forEach((x) => x.classList.remove("is-open"));
        held = false;
        clearTimeout(unholdT);
        if (!had) return;
        unholdT = setTimeout(() => {
          pile.classList.remove("is-held");
          pile.style.height = "";
        }, 450);
      };
      const tapSnap = (el) => {
        if (!el || el.classList.contains("is-open")) {
          closeOpen();
          return;
        }
        closeOpen();
        clearTimeout(unholdT);
        if (!pile.classList.contains("is-held")) {
          pile.style.height = `${pile.offsetHeight}px`;
          pile.classList.add("is-held");
        }
        el.classList.add("is-open");
        held = true;
      };
      const measure = () => {
        setW = track.scrollWidth / 2;
      };
      const wrap = () => {
        if (setW) {
          pos %= setW;
          if (pos > 0) pos -= setW;
        }
      };
      const frame = (now) => {
        const dt = Math.min(48, now - (last || now));
        last = now;
        // Calm: no movement at all, so no loop either (a drag still moves it).
        if (reduce.matches) {
          vel = 0;
          raf = 0;
          return;
        }
        if (!drag) {
          const target = held ? 0 : -DRIFT;
          vel += (target - vel) * Math.min(1, dt / 600);
          pos += vel * dt;
          wrap();
          track.style.transform = `translate3d(${pos}px, 0, 0)`;
        }
        raf = requestAnimationFrame(frame);
      };
      const run = () => {
        if (!raf && narrow.matches && inView && !document.hidden && !reduce.matches) {
          last = 0;
          raf = requestAnimationFrame(frame);
        }
      };
      const halt = () => {
        cancelAnimationFrame(raf);
        raf = 0;
      };
      const reset = () => {
        halt();
        closeOpen();
        track.style.transform = "";
        pos = 0;
        if (narrow.matches) {
          measure();
          run();
        }
      };
      track.addEventListener("pointerdown", (e) => {
        if (!narrow.matches || drag) return;
        dragged = false;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p: pos, t: performance.now(), lx: e.clientX, on: false };
      });
      track.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!drag.on) {
          if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
            drag = null;
            return;
          }
          if (Math.abs(dx) < 6) return;
          drag.on = true;
          dragged = true;
          closeOpen();
          track.setPointerCapture(e.pointerId);
        }
        const now = performance.now();
        vel = (e.clientX - drag.lx) / Math.max(1, now - drag.t);
        drag.t = now;
        drag.lx = e.clientX;
        pos = drag.p + dx;
        wrap();
        if (pos !== drag.p + dx) drag.p = pos - dx;
        track.style.transform = `translate3d(${pos}px, 0, 0)`;
      });
      const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const wasDrag = drag.on;
        drag = null;
        if (wasDrag && !held) vel = vel || -DRIFT;
      };
      track.addEventListener("pointerup", end);
      track.addEventListener("pointercancel", end);
      // A tap opens or closes a snapshot, read from the click: phones send
      // no click for a touch that only stops the page scrolling (or a
      // scroll that starts on the strip), so scrolling past the strip never
      // opens and closes them. Ignored after a sideways pull, and while the
      // page is still moving from a scroll.
      let dragged = false,
        scrolledAt = 0;
      addEventListener("scroll", () => (scrolledAt = performance.now()), { passive: true });
      track.addEventListener("click", (e) => {
        if (!narrow.matches) return;
        if (dragged || performance.now() - scrolledAt < 250) {
          dragged = false;
          return;
        }
        vel = 0;
        tapSnap(e.target.closest(".ab-snap"));
      });
      document.addEventListener("visibilitychange", () => (document.hidden ? halt() : run()));
      if (reduce.addEventListener) reduce.addEventListener("change", run);
      if ("IntersectionObserver" in window)
        new IntersectionObserver(([en]) => {
          inView = en.isIntersecting;
          inView ? run() : halt();
        }).observe(pile);
      narrow.addEventListener("change", () => {
        reset();
        if (!narrow.matches) hug();
        else
          pile.querySelectorAll(".ab-snap").forEach((el) => {
            el.style.left = "";
            el.style.top = "";
          });
      });
      window.addEventListener("resize", () => {
        if (narrow.matches) measure();
        else hug();
      });
      // The table's width also changes when the Ask panel opens or closes
      // beside the page (no window resize then): lay the snapshots out
      // again, and let them slide there (css: .ab-pile.is-refit).
      if ("ResizeObserver" in window) {
        let pw = 0,
          refitT = 0;
        new ResizeObserver(([en]) => {
          const nw = Math.round(en.contentRect.width);
          if (nw === pw) return;
          const first = !pw;
          pw = nw;
          if (first || narrow.matches) return;
          pile.classList.add("is-refit");
          clearTimeout(refitT);
          refitT = setTimeout(() => pile.classList.remove("is-refit"), 450);
          hug();
        }).observe(pile);
      }
      if (document.fonts && document.fonts.ready)
        document.fonts.ready.then(() => {
          measure();
          hug();
        });
      reset();
      hug();
    }
  }

  // 15b) About "Where I've been" on phones: the jobs are cards you swipe
  //      sideways; the dots under them show which one is in view and jump
  //      to a card when tapped.
  const pathGrid = document.querySelector(".path-grid");
  if (pathGrid) {
    const jobs = Array.from(pathGrid.children);
    const dots = document.createElement("div");
    dots.className = "path-dots";
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = jobs.map(() => "<i></i>").join("");
    pathGrid.after(dots);
    const marks = Array.from(dots.children);
    marks.forEach((m, i) =>
      m.addEventListener("click", () =>
        pathGrid.scrollTo({
          left: jobs[i].offsetLeft - pathGrid.offsetLeft - parseFloat(getComputedStyle(pathGrid).paddingLeft),
          behavior: reduce.matches ? "auto" : "smooth",
        }),
      ),
    );
    const mark = () => {
      const mid = pathGrid.scrollLeft + pathGrid.clientWidth / 2;
      let best = 0,
        bestD = Infinity;
      jobs.forEach((j, i) => {
        const d = Math.abs(j.offsetLeft - pathGrid.offsetLeft + j.offsetWidth / 2 - mid);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      marks.forEach((m, i) => m.classList.toggle("is-on", i === best));
    };
    pathGrid.addEventListener("scroll", mark, { passive: true });
    // Keyboard: while the row scrolls sideways (phones) it takes focus, so
    // the arrow keys can move it; where it doesn't scroll, no extra stop.
    const reach = () => {
      if (pathGrid.scrollWidth > pathGrid.clientWidth + 1) {
        pathGrid.tabIndex = 0;
        pathGrid.setAttribute("aria-label", "Where I've been: swipe, or use the arrow keys to move through the jobs");
      } else {
        pathGrid.removeAttribute("tabindex");
        pathGrid.removeAttribute("aria-label");
      }
    };
    window.addEventListener("resize", () => {
      mark();
      reach();
    });
    mark();
    reach();
  }

  // 18) About, music: the sound video. Like the Home testimonial video, it
  //     plays silently on a loop while on screen (never on its own for
  //     reduced motion), with play / pause and sound buttons in the corner.
  //     Turning the sound on the first time starts it from the beginning;
  //     clicking the silent video turns the sound on too. Without the file,
  //     a placeholder shows instead.
  const omVid = document.querySelector(".om-vid");
  if (omVid) {
    const box = omVid.closest(".om-video");
    const playBtn = box.querySelector(".tplay");
    const muteBtn = box.querySelector(".tmute");
    const src = omVid.querySelector("source");
    (src || omVid).addEventListener("error", () => box.classList.add("is-empty"));
    let seen = false,
      userPaused = false,
      heard = false;
    // It streams as it plays (preload stays "none" and play() fetches what
    // it needs). It used to be switched to preload="auto", which pulled the
    // whole 10-16MB scene at once and held up every picture below it.
    const start = () => {
      if (!seen || userPaused || reduce.matches) return;
      omVid.play().catch(() => {});
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        ([en]) => {
          seen = en.isIntersecting;
          seen ? start() : omVid.pause();
        },
        { threshold: 0.5 },
      ).observe(omVid);
    }
    const syncMute = () => {
      muteBtn.setAttribute("aria-pressed", String(omVid.muted));
      muteBtn.setAttribute("aria-label", omVid.muted ? "Unmute" : "Mute");
    };
    const soundOn = () => {
      omVid.muted = false;
      if (!heard) {
        heard = true;
        omVid.currentTime = 0;
      }
      if (omVid.paused) {
        userPaused = false;
        omVid.play().catch(() => {});
      }
    };
    muteBtn.addEventListener("click", () => {
      if (omVid.muted) soundOn();
      else omVid.muted = true;
    });
    omVid.addEventListener("click", () => {
      if (omVid.muted) soundOn();
    });
    omVid.addEventListener("volumechange", syncMute);
    syncMute();
    const syncPlay = () => {
      const playing = !omVid.paused && !omVid.ended;
      box.classList.toggle("is-playing", playing);
      playBtn.setAttribute("aria-label", playing ? "Pause video" : "Play video");
    };
    playBtn.addEventListener("click", () => {
      // While it plays silently, the first press means "let me hear it".
      if (omVid.muted && !heard) {
        soundOn();
        return;
      }
      userPaused = !omVid.paused;
      if (omVid.paused) {
        omVid.play().catch(() => {});
      } else omVid.pause();
    });
    omVid.addEventListener("play", syncPlay);
    omVid.addEventListener("pause", syncPlay);
    syncPlay();

    // More than one video (.om-list): the arrows, a sideways swipe on the
    // video, or the arrow keys move to the next or previous one, wrapping
    // round. The arrows sit in the controls (previous, play, next, sound).
    // The new one picks up where the card was: playing (silently, or with
    // sound if it was on) or paused. The caption ("1 / 3", title) follows.
    const items = Array.from(box.querySelectorAll(".om-list li"));
    if (items.length > 1) {
      const screen = box.querySelector(".om-screen");
      const tag = box.querySelector(".om-vid-tag");
      const prev = box.querySelector(".om-prev");
      const next = box.querySelector(".om-next");
      box.classList.add("has-list");
      prev.hidden = false;
      next.hidden = false;
      let at = 0;
      // The caption: "2 / 3" above the title and credit.
      const showTag = () => {
        tag.innerHTML = `<span class="om-count">${at + 1} / ${items.length}</span>` + items[at].innerHTML;
      };
      showTag();
      const go = (step) => {
        at = (at + step + items.length) % items.length;
        const it = items[at];
        const wasPlaying = !omVid.paused;
        box.classList.remove("is-empty");
        omVid.poster = it.dataset.poster || "";
        omVid.setAttribute("aria-label", it.dataset.label || "");
        if (src) src.src = it.dataset.src;
        else omVid.src = it.dataset.src;
        omVid.preload = "metadata"; // the new scene streams as it plays, not all at once
        omVid.load();
        showTag();
        if (wasPlaying || (!omVid.muted && !userPaused)) omVid.play().catch(() => {});
        syncPlay();
      };
      prev.addEventListener("click", () => go(-1));
      next.addEventListener("click", () => go(1));
      screen.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(1);
        }
      });
      // Swipe: a mostly sideways drag of 40px or more on a touch screen.
      let sx = 0,
        sy = 0,
        tracking = false,
        swiped = false;
      screen.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" || e.target.closest("button")) return;
        tracking = true;
        swiped = false;
        sx = e.clientX;
        sy = e.clientY;
      });
      screen.addEventListener("pointerup", (e) => {
        if (!tracking) return;
        tracking = false;
        const dx = e.clientX - sx,
          dy = e.clientY - sy;
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          swiped = true;
          go(dx < 0 ? 1 : -1);
        }
      });
      // The tap that ends a swipe is not a "turn the sound on" tap.
      omVid.addEventListener(
        "click",
        (e) => {
          if (swiped) {
            swiped = false;
            e.stopImmediatePropagation();
          }
        },
        true,
      );
      screen.addEventListener("pointercancel", () => {
        tracking = false;
      });
    }
  }

  // 20) Works page.
  //     a) Filter: a segmented control (All / Case studies / Explorations).
  //        The dark thumb slides to the chosen option. Cards that no longer
  //        match fade out, the cards that stay glide to their new places
  //        (FLIP: measure, change, then animate from the old spot), and newly
  //        shown cards rise in. A second click mid-animation takes over.
  //     b) Reveal: each card reveals once as it scrolls into view (CSS does
  //        the motion; this only adds .is-shown).
  const wkList = document.querySelector(".wk-list");
  const wkItems = wkList ? Array.from(wkList.querySelectorAll(".wk-item")) : [];
  if (wkList && wkItems.length) {
    const filterEl = document.querySelector(".wk-filter");
    const segs = filterEl ? Array.from(filterEl.querySelectorAll(".wk-seg")) : [];
    const thumb = filterEl ? filterEl.querySelector(".wk-filter-thumb") : null;
    const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
    const EASE_IO = "cubic-bezier(0.77, 0, 0.175, 1)";

    // Counts next to each option.
    if (filterEl) {
      filterEl.querySelectorAll("[data-count]").forEach((el) => {
        const key = el.dataset.count;
        el.textContent = String(key === "all" ? wkItems.length : wkItems.filter((it) => it.dataset.cat === key).length);
      });
    }

    // The chosen filter lives in the address (/works?filter=case), so going
    // back to Works from a case study, a refresh or a shared link shows the
    // same view. Restored here before anything is drawn, with no animation.
    const startKey = new URLSearchParams(location.search).get("filter");
    const startSeg = segs.find((b) => b.dataset.filter === startKey);
    if (startSeg && startKey !== "all") {
      segs.forEach((b) => b.setAttribute("aria-pressed", String(b === startSeg)));
      wkItems.forEach((it) => {
        it.hidden = it.dataset.cat !== startKey;
      });
    }

    const placeThumb = () => {
      const on = segs.find((b) => b.getAttribute("aria-pressed") === "true");
      if (!on || !thumb) return;
      thumb.style.width = `${on.offsetWidth}px`;
      thumb.style.transform = `translateX(${on.offsetLeft}px)`;
    };
    if (filterEl && thumb) {
      placeThumb();
      requestAnimationFrame(() => filterEl.classList.add("is-ready"));
      window.addEventListener("resize", placeThumb);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeThumb);
    }

    let filterRun = 0;
    const applyFilter = async (key) => {
      const run = ++filterRun;
      const matches = (it) => key === "all" || it.dataset.cat === key;
      wkItems.forEach((it) => it.getAnimations().forEach((an) => an.cancel()));
      const leaving = wkItems.filter((it) => !it.hidden && !matches(it));
      const staying = wkItems.filter((it) => !it.hidden && matches(it));
      const entering = wkItems.filter((it) => it.hidden && matches(it));

      if (reduce.matches || typeof Element.prototype.animate !== "function") {
        wkItems.forEach((it) => {
          it.hidden = !matches(it);
        });
        return;
      }
      if (leaving.length) {
        const fades = Promise.all(
          leaving.map((it) =>
            it
              .animate(
                [
                  { opacity: 1, transform: "none" },
                  { opacity: 0, transform: "scale(0.97)" },
                ],
                { duration: 200, easing: EASE_OUT, fill: "forwards" },
              )
              .finished.catch(() => {}),
          ),
        );
        // Never wait longer than the fade itself, even if an animation stalls.
        await Promise.race([fades, new Promise((r) => setTimeout(r, 260))]);
        if (run !== filterRun) return;
      }
      const before = new Map(staying.map((it) => [it, it.getBoundingClientRect().top]));
      leaving.forEach((it) => {
        it.hidden = true;
        it.getAnimations().forEach((an) => an.cancel());
      });
      entering.forEach((it) => {
        it.hidden = false;
      });
      staying.forEach((it) => {
        const dy = before.get(it) - it.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) {
          it.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 450, easing: EASE_IO });
        }
      });
      entering.forEach((it, k) => {
        it.animate(
          [
            { opacity: 0, transform: "translateY(0.875rem)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 450, delay: 120 + k * 60, easing: EASE_OUT, fill: "backwards" },
        );
      });
    };

    segs.forEach((seg) => {
      seg.addEventListener("click", () => {
        if (seg.getAttribute("aria-pressed") === "true") return;
        segs.forEach((b) => b.setAttribute("aria-pressed", String(b === seg)));
        placeThumb();
        applyFilter(seg.dataset.filter);
        const key = seg.dataset.filter;
        try {
          history.replaceState(
            history.state,
            "",
            key === "all" ? location.pathname + location.hash : `?filter=${encodeURIComponent(key)}${location.hash}`,
          );
        } catch (e) {
          /* file:// or sandboxed */
        }
      });
    });

    // b) Reveal once on entering the view.
    if ("IntersectionObserver" in window && !reduce.matches) {
      const revealIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-shown");
              revealIo.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.2 },
      );
      // Cards already on screen when the page opens come in together, at
      // once, instead of waiting for the observer (which showed empty
      // tinted frames for a moment).
      const vh = window.innerHeight;
      wkItems.forEach((it, i) => {
        const r = it.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) {
          it.style.setProperty("--rv", String(i));
          it.classList.add("is-shown");
        } else revealIo.observe(it);
      });
    } else {
      wkItems.forEach((it) => it.classList.add("is-shown"));
    }
  }

  // 21) Chat answers for the "Talk to my Work" panel (block 23): scripted
  //     topics, each a short reply plus an optional rich card (projects,
  //     work history, contact, music, books). A case study answers its own
  //     questions first (window.pageAnswer in case.js). Swap match() for a
  //     live model later and the panel keeps working unchanged.
  // Project cards come from js/projects.js (the Home page's featured
  // projects, in the same order), and the contact email from js/content.js.
  const SITE_EMAIL = (window.SITE && window.SITE.email) || "bhatnagarpallav@outlook.com";
  const PROJECTS = (window.CASE_STUDIES || [])
    .filter((p) => p.home)
    .sort((a, b) => (a.home.order || 0) - (b.home.order || 0))
    .map((p) => {
      // The card's first metric.
      const [label, value] = (p.home.metrics && p.home.metrics[0]) || ["", ""];
      return {
        id: p.slug,
        name: p.name,
        tint: p.tint,
        desc: p.home.text,
        short: p.home.short,
        thumb: p.thumbnail,
        cat: p.category,
        year: p.year,
        locked: p.locked,
        metric: value,
        metricLabel: label,
      };
    });
  const EXTRA_KEYWORDS = {
    wealthbasket: ["paytm", "paytm money", "investing", "portfolio", "sip", "stocks"],
    atlasdesignsystem: ["design system", "tokens", "components", "library"],
    supplychainmap: ["supply chain", "supplier", "risk", "map", "resilinc"],
    ainamenormalization: [
      "name normalization",
      "normalisation",
      "data operations",
      "supplier",
      "human in the loop",
      "enterprise",
      "resilinc",
    ],
    askresilinc: [
      "humanizing",
      "in-house ai",
      "ai assistant",
      "chatbot",
      "conversation",
      "humanize",
      "llm",
      "ux research",
    ],
    dotadrafter: ["dota", "dota 2", "game", "gaming", "counter", "items", "pwa", "side project"],
    barefootnomads: ["travel", "trip", "booking", "community"],
    zacksinsight: ["ai", "investing", "stocks", "stock research", "zacks", "landing page", "contract"],
  };
  // Work history, newest first. Keep it in step with "Where I've been" on
  // the About page.
  const EXPERIENCE = [
    { co: "Resilinc", role: "UX designer", years: "2022 – now", tint: "mint" },
    { co: "THEM Consulting", role: "UX designer", years: "2020 – 2021", tint: "lilac" },
    { co: "Rajasthan Patrika", role: "Visual designer", years: "2018 – 2020", tint: "rose" },
    { co: "JECRC University", role: "Design intern", years: "2016 – 2017", tint: "sky" },
  ];

  // Projects in the chat: one tidy row each (picture, name, what it is,
  // where and when), so a list of four reads at a glance. A single project
  // also gets its headline number.
  const lockSvg =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const goSvg =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const projectCardHtml = (p, solo) =>
    `<a class="ag-card${solo ? " ag-card-one" : ""}" href="/works/${p.id}" style="--tint: var(--${p.tint}-bg); --tint-ink: var(--${p.tint}-ink)">` +
    `<span class="ag-card-pic"><img src="${p.thumb}" alt="" loading="lazy" decoding="async"></span>` +
    `<span class="ag-card-text"><b>${p.name}${p.locked ? `<span class="ag-card-lock" title="Password protected">${lockSvg}<span class="sr-only"> (password protected)</span></span>` : ""}</b>` +
    `<span class="ag-card-desc">${p.short}</span><span class="ag-card-meta">${p.cat}, ${p.year}</span>` +
    (solo && p.metric ? `<span class="ag-card-metric"><b>${p.metric}</b> ${p.metricLabel}</span>` : "") +
    `</span><span class="ag-card-go" aria-hidden="true">${goSvg}</span></a>`;
  const renderProjectsGrid = () =>
    `<div class="ag-cards">${PROJECTS.map((p) => projectCardHtml(p, false)).join("")}</div>`;
  const renderProjectCard = (id) => {
    const p = PROJECTS.find((x) => x.id === id);
    return p ? `<div class="ag-cards">${projectCardHtml(p, true)}</div>` : "";
  };
  const renderExperience = () =>
    `<div class="ag-xp">${EXPERIENCE.map((e) => `<div class="ag-xp-row"><span class="ag-xp-dot" style="background:var(--${e.tint}-ink)"></span><b>${e.co}</b><span>${e.role}</span><em>${e.years}</em></div>`).join("")}</div>`;
  const renderContactCard = () =>
    `<div class="ag-info"><span><b><a href="mailto:${SITE_EMAIL}">${SITE_EMAIL}</a></b><span>Usually replies within two days</span></span></div>`;
  const renderBooksCard = () =>
    '<div class="ag-info"><span><b>The Design of Everyday Things</b><span>Currently reading — also into Saga, Watchmen and Sandman</span></span></div>';
  const renderMusicCard = () => {
    const params = new URLSearchParams({
      url: "https://api.soundcloud.com/playlists/1589234278",
      auto_play: "false",
      hide_related: "true",
      show_comments: "false",
      show_user: "false",
      show_reposts: "false",
      show_playcount: "false",
      visual: "true",
      color: "#b6e37b",
    });
    return `<iframe class="ag-embed" src="https://w.soundcloud.com/player/?${params.toString()}" title="Sketches and scores on SoundCloud" width="100%" height="166" style="border:0;border-radius:0.4375rem;display:block" allow="autoplay"></iframe>`;
  };

  // Touch screens have no keyboard to cast Lumos with, and phone-sized windows
  // (640px or less) don't get it either (lumos.js is off there).
  // Nor is it there with motion reduced or in Calm, so the chat doesn't offer it then.
  const touchy = window.matchMedia("(hover: none), (pointer: coarse), (max-width: 640px)").matches;
  const noSpell = () => touchy || reduce.matches;
  const topics = [
    {
      // How he uses AI. First, so these phrases aren't taken by a project.
      k: [
        "use ai",
        "using ai",
        "ai tool",
        "ai in your",
        "with ai",
        "ai user",
        "ai workflow",
        "claude",
        "chatgpt",
        "copilot",
        "vibe cod",
        "llm",
      ],
      text: "Yes, every day, and on purpose. He writes the spec and designs in Figma first, then directs Claude as his engineer to turn it into working code. He keeps the rules readable, turns every bug into a test and reviews every release himself. That's how he built Dota Drafter solo in about three weeks, and this site is built with AI too.",
      next: ["How do you work?", "What have you shipped?", "Are you available to hire?"],
    },
    {
      k: ["shipped", "projects", "portfolio", "what have you built", "case stud", "worked on"],
      text: "Here are four recent projects. Tap one to open its case study.",
      render: renderProjectsGrid,
      next: [
        `Tell me about ${PROJECTS[0] ? PROJECTS[0].name : "Wave 2.0"}`,
        "How do you work?",
        "Where have you worked?",
      ],
    },
    // One answer per featured project, from js/projects.js. Extra words
    // people might use for a project go in EXTRA_KEYWORDS.
    ...PROJECTS.map((p) => ({
      k: [p.id, p.name.toLowerCase(), ...(EXTRA_KEYWORDS[p.id] || [])],
      text: `${p.name}: ${p.desc}`,
      render: () => renderProjectCard(p.id),
      // The other projects, with how he works after the first two.
      next: (() => {
        const o = PROJECTS.filter((x) => x.id !== p.id).map((x) => `Tell me about ${x.name}`);
        return [...o.slice(0, 2), "How do you work?", ...o.slice(2)];
      })(),
    })),
    {
      k: ["how do you work", "process", "approach", "sketch", "method"],
      text: 'He sketches on paper before opening Figma, says "I don’t know yet" out loud rather than guessing, and keeps a running list of small interface details worth stealing from. Short version: research first, prototype fast, measure what shipped.',
      next: ["How do you use AI?", "What have you shipped?", "Where have you worked?"],
    },
    {
      k: ["worked", "experience", "companies", "career", "history", "resume", "cv"],
      text: "Four teams since 2016, from a design internship at JECRC University to UX designer at Resilinc:",
      render: renderExperience,
      next: ["What have you shipped?", "How do you work?", "Are you available to hire?"],
    },
    {
      k: ["freelance", "hire", "available", "open to work", "full-time", "contract"],
      text: "Open to full-time roles and selected freelance projects — he usually replies within two days.",
      render: renderContactCard,
      next: ["How can I reach you?", "Where have you worked?", "What have you shipped?"],
    },
    {
      k: ["contact", "email", "reach", "get in touch", "talk to"],
      text: "Here's the best way in:",
      render: renderContactCard,
      next: ["Are you available to hire?", "What have you shipped?", "What do you do outside work?"],
    },
    {
      k: ["music", "soundcloud", "compose", "song", "track", "film score"],
      text: "Away from the desk he composes for films as a hobby, and experiments with sound: synths, strings and found noises.",
      render: renderMusicCard,
      next: ["What are you reading?", "Any fun facts?", "What have you shipped?"],
    },
    {
      k: ["book", "reading", "comic"],
      text: "Currently reading The Design of Everyday Things, and a regular comics reader.",
      render: renderBooksCard,
      next: ["Do you make music?", "Any fun facts?", "How do you work?"],
    },
    {
      k: ["outside work", "hobby", "hobbies", "free time", "off the clock"],
      get text() {
        return noSpell()
          ? "Film scores, comics and books, mostly (and Harry Potter):"
          : "Film scores, comics and books, mostly (and Harry Potter: try typing lumos anywhere on the site):";
      },
      render: () => renderMusicCard() + renderBooksCard(),
      next: ["Any fun facts?", "How do you work?", "What have you shipped?"],
    },
    // The Lumos easter egg (lumos.js). Sending just "lumos" here casts it.
    {
      k: ["harry potter", "hogwarts", "wizard", "lumos", "spell", "easter egg", "fun fact", "something fun", "secret"],
      get text() {
        return noSpell()
          ? "He's a big Harry Potter fan. There's a photo of the grand staircase in the life strip on his About page."
          : "He's a big Harry Potter fan. Try typing lumos anywhere on this site (or send just that here) and see what happens. Nox puts it out.";
      },
      next: ["What do you do outside work?", "Do you make music?", "What have you shipped?"],
    },
    // Greetings and "who are you" last, so a specific topic wins ("tell me
    // about your music" is about music, not about you).
    {
      k: ["hello", "hi there", " hi ", "hey", "who are you", "about you", "who is pallav", "yourself"],
      text: "I'm a scripted guide to Pallav's portfolio, not Pallav himself. He's a UX builder who studied computer science and now designs supply chain software at Resilinc. Ask about a project, how he works, or how to reach him.",
      next: ["What have you shipped?", "How do you work?", "How can I reach you?"],
    },
  ];
  const fallback = {
    text: "I don't have a scripted answer for that one yet. Try a question about a project, how Pallav works, or reach him directly:",
    render: renderContactCard,
    next: ["What have you shipped?", "How do you work?", "Where have you worked?"],
  };
  // On a case study the page answers questions about its own project
  // (case.js); its follow-ups walk through the rest of that story.
  // When an answer's own follow-ups run out (already asked), these top it
  // back up to three, so every answer offers somewhere to go next.
  const MORE_NEXT = [
    "What have you shipped?",
    "How do you work?",
    "How do you use AI?",
    "Where have you worked?",
    "Are you available to hire?",
    "How can I reach you?",
    "What do you do outside work?",
    ...PROJECTS.map((p) => `Tell me about ${p.name}`),
    "Do you make music?",
    "What are you reading?",
    "Any fun facts?",
  ];
  const CASE_NEXT = [
    "What was the problem?",
    "What did the research find?",
    "What were the key decisions?",
    "What was the result?",
    "What tools did you use?",
  ];

  const match = (text) => {
    const q = ` ${text.toLowerCase()} `;
    return topics.find((topic) => topic.k.some((k) => q.includes(k))) || fallback;
  };

  // 23) Ask AI panel ("Talk to my Work"): a side panel on Home, About, Works and
  //     the case studies, answering from the topics above. Opening it on a
  //     desktop also pulls the whole page back
  //     into a rounded card and slides it left (a class on <body>, picked
  //     up by .site-shell in CSS), so the panel reads as part of the same
  //     surface rather than a dialog stacked on top of it.
  //     Any button with data-ask-trigger also opens it (the case study page has
  //     two); with data-ask="…" it asks that question as the panel opens, if
  //     the conversation is still empty. A page can answer its own questions
  //     first by setting window.pageAnswer(question) (the case study does).
  const askTriggers = Array.from(document.querySelectorAll("#askAiTrigger, [data-ask-trigger]"));
  let askTrigger = askTriggers[0] || null;
  const askPanel = document.getElementById("askPanel");
  if (askTrigger && askPanel) {
    const askClose = document.getElementById("askPanelClose");
    const askThread = document.getElementById("askPanelThread");
    const askSuggest = document.getElementById("askPanelSuggest");
    const askForm = document.getElementById("askPanelForm");
    const askInput = document.getElementById("askPanelInput");
    const askSend = askForm.querySelector(".ask-panel-send");
    const askScroll = document.getElementById("askPanelScroll");
    const scrollAsk = () => {
      if (askScroll) askScroll.scrollTop = askScroll.scrollHeight;
    };

    const addAskMessage = (role, content) => {
      const turn = document.createElement("div");
      turn.className = `ag-turn from-${role}`;
      if (role === "agent") {
        const who = document.createElement("span");
        who.className = "ag-who";
        who.textContent = "Guide";
        turn.appendChild(who);
        const body = document.createElement("div");
        body.className = "ag-content";
        const text = typeof content === "string" ? content : content.text;
        const extra = typeof content === "object" && content.render ? content.render() : "";
        const next =
          typeof content === "object" && content.next && content.next.length
            ? `<div class="ag-next" role="group" aria-label="Ask next">${content.next
                .slice(0, 1)
                .map((q) => `<button class="wk-chip" type="button">${q}</button>`)
                .join("")}</div>`
            : "";
        body.innerHTML = `<p>${text}</p>${extra}${next}`;
        turn.appendChild(body);
        streamReply(body);
      } else {
        const bubble = document.createElement("div");
        bubble.className = "ag-bubble";
        bubble.textContent = content;
        turn.appendChild(bubble);
      }
      askThread.appendChild(turn);
      scrollAsk();
      return turn;
    };
    // Thinking: the AI spark (its own copy of the Bloom gradient, as in 0)
    // beside a short line that fits the question (CSS .ag-think-*).
    const THINK_LINES = [
      // first match wins, so the specific questions come first
      [/worked|experience|career|years?|job|role|compan|resume|cv|where have you/i, "Checking the timeline"],
      [/how do you|process|approach|research|workflow|method/i, "Walking through the process"],
      [/contact|email|hire|available|reach|call|rate|salary/i, "Finding the best way to reach me"],
      [/music|film|book|comic|hobby|travel|life|outside/i, "Looking outside the brief"],
      [
        /case stud|project|work|portfolio|ship|built|wave|wealth|atlas|supply chain|ask resilinc|chatbot|barefoot|dota|zacks/i,
        "Opening the case studies",
      ],
    ];
    let thinkN = 0;
    // The AI diamond drawn as a 7 x 7 dot matrix: a faint grid, and the
    // four-point star lit in the AI colours, a pulse rippling from the centre
    // dot out to the tips (CSS .ag-dot, ring by ring: --r 0 to 3).
    const STAR = ["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."];
    const thinkSpark = () => {
      const id = `ag-think-grad-${thinkN++}`;
      let grid = "",
        star = "";
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++) {
          const cx = 1 + x * 2,
            cy = 1 + y * 2;
          if (STAR[y][x] === "#")
            star += `<circle class="ag-dot" style="--r:${Math.abs(x - 3) + Math.abs(y - 3)}" cx="${cx}" cy="${cy}" r="0.72"/>`;
          else grid += `<circle cx="${cx}" cy="${cy}" r="0.5"/>`;
        }
      return `<svg class="ag-think-spark" viewBox="0 0 14 14" aria-hidden="true"><defs><linearGradient class="ai-spark" id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="14" y2="14"><stop offset="0" stop-color="#3965fa"/><stop offset="0.4" stop-color="#8a62e0"/><stop offset="0.7" stop-color="#c454c4"/><stop offset="1" stop-color="#f2369a"/></linearGradient></defs><g class="ag-grid">${grid}</g><g fill="url(#${id})">${star}</g></svg>`;
    };
    // Answering: the reply's words arrive one after another (about 0.6s in
    // all, never slower than 28ms a word), then any cards follow. Only text
    // is split, so links keep working. Reduced motion (or Calm): at once.
    function streamReply(body) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const p = body.querySelector("p");
      if (!p) return;
      const texts = [];
      const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) texts.push(walk.currentNode);
      const count = texts.reduce((s, t) => s + (t.textContent.match(/\S+/g) || []).length, 0);
      const step = Math.min(28, 600 / Math.max(1, count));
      let i = 0;
      texts.forEach((t) => {
        const frag = document.createDocumentFragment();
        t.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
            return;
          }
          const w = document.createElement("span");
          w.className = "ag-w";
          w.style.animationDelay = `${Math.round(i++ * step)}ms`;
          w.textContent = part;
          frag.appendChild(w);
        });
        t.replaceWith(frag);
      });
      Array.from(body.children)
        .filter((el) => el !== p)
        .forEach((el, k) => {
          el.classList.add("ag-after");
          el.style.animationDelay = `${Math.round(i * step + 60 + k * 60)}ms`;
        });
    }
    const addAskTyping = (question) => {
      const turn = document.createElement("div");
      turn.className = "ag-turn from-agent ag-typing";
      const line = (THINK_LINES.find(([re]) => re.test(question || "")) || [null, "Thinking"])[1];
      turn.innerHTML = `<span class="ag-who">Guide</span><div class="ag-content" aria-hidden="true">${thinkSpark()}<span class="ag-think-label">${line}</span></div>`;
      askThread.appendChild(turn);
      scrollAsk();
      return turn;
    };

    // The AI glow (CSS .ask-glow): a soft halo of colour glows around the
    // chat box while the chat opens and while an answer is being written,
    // then fades. It stays at least a moment, so a quick answer still reads
    // as a glow, not a flicker.
    const askGlow = document.createElement("div");
    askGlow.className = "ask-glow";
    askGlow.setAttribute("aria-hidden", "true");
    askGlow.innerHTML = "<i></i>";
    askForm.prepend(askGlow);
    let glowTimer = 0,
      glowSince = 0;
    const glowOn = () => {
      clearTimeout(glowTimer);
      if (!askGlow.classList.contains("is-on")) glowSince = performance.now();
      askGlow.classList.add("is-on");
    };
    const glowOff = (atLeast) => {
      clearTimeout(glowTimer);
      const wait = Math.max(0, (atLeast || 0) - (performance.now() - glowSince));
      glowTimer = setTimeout(() => askGlow.classList.remove("is-on"), wait);
    };

    // Where focus goes in the chat. With a mouse or keyboard, into the box
    // to type in. On touch screens (iPad, phones) the box isn't focused for
    // you: Safari zooms and shifts the whole page when a text box gets
    // focus by itself (the whole screen seemed to blink as the chat opened),
    // and the keyboard would jump up unasked. There, on opening, focus goes
    // to the chat panel itself, so a screen reader starts in the chat
    // without the close button looking selected (on the close button, phones
    // sometimes drew its focus ring). After an answer it stays where it is.
    const touchOnly = window.matchMedia("(hover: none)");
    const focusAskInput = (opening) => {
      if (!touchOnly.matches) {
        askInput.focus({ preventScroll: true });
        return;
      }
      if (opening) {
        askPanel.tabIndex = -1;
        askPanel.focus({ preventScroll: true });
      }
    };

    let askBusy = false;
    const given = new Set(); // the answers given so far, so none is offered twice
    askThread.addEventListener("click", (e) => {
      const chip = e.target.closest(".ag-next .wk-chip");
      if (chip) askAsk(chip.textContent);
    });
    const askAsk = (text) => {
      const clean = text.trim();
      if (!clean || askBusy) return;
      askBusy = true;
      askSend.disabled = true;
      addAskMessage("user", clean);
      askInput.value = "";
      const typing = addAskTyping(clean);
      glowOn();
      const delay = reduce.matches ? 100 : 500 + Math.random() * 400;
      setTimeout(() => {
        typing.remove();
        const fromPage = typeof window.pageAnswer === "function" && window.pageAnswer(clean);
        const reply = fromPage || match(clean);
        // Follow-ups that fit the answer: three that lead to answers not yet
        // given in this chat (this one included), the answer's own first.
        given.add(reply.text);
        const answerTo = (q) => (typeof window.pageAnswer === "function" && window.pageAnswer(q)) || match(q);
        const pool = fromPage ? CASE_NEXT : reply.next || fallback.next;
        const fits = (q, list) => !list.includes(q) && !given.has(answerTo(q).text);
        const next = [];
        [...pool, ...MORE_NEXT].forEach((q) => {
          if (next.length < 3 && fits(q, next)) next.push(q);
        });
        askThread.querySelectorAll(".ag-next").forEach((el) => el.remove()); // only the latest answer offers them
        addAskMessage("agent", { ...reply, next });
        glowOff(1100);
        askSend.disabled = false;
        askBusy = false;
        focusAskInput();
      }, delay);
    };

    const autosizeAsk = () => {
      askInput.style.height = "auto";
      askInput.style.height = `${askInput.scrollHeight}px`;
      askSend.disabled = !askInput.value.trim();
    };
    askInput.addEventListener("input", autosizeAsk);
    askInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        // requestSubmit arrived in Safari 16; older Safari gets the same submit event.
        if (askForm.requestSubmit) askForm.requestSubmit();
        else askForm.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    });
    askForm.addEventListener("submit", (e) => {
      e.preventDefault();
      askAsk(askInput.value);
      autosizeAsk();
    });
    if (askSuggest) {
      askSuggest.addEventListener("click", (e) => {
        const chip = e.target.closest(".wk-chip");
        if (chip) askAsk(chip.dataset.q || chip.textContent);
      });
    }

    let askOpen = false;
    askPanel.inert = true;
    // Side by side, opening or closing moves the page into (or out of) its
    // own scroller and narrows or widens it, which would jump it to the top.
    // This keeps the pressed button at the same height on screen while the
    // panel slides. Call it before the change, then call what it returns.
    const holdInPlace = (el) => {
      if (!el || !el.isConnected) return () => {};
      const top = el.getBoundingClientRect().top;
      // At the very top of the page nothing is held: the page moves down the
      // few pixels of the card's margin with it. Holding it there scrolled the
      // page 10px down as the chat opened, so it read as scrolled (the nav
      // turned to its scrolled bar and the scroll bar moved off the top).
      const shellEl = inShellScroll() ? shellScroll : null;
      if (window.scrollY < 4 && (!shellEl || shellEl.scrollTop < 4)) return () => {};
      return () => {
        const until = performance.now() + 650;
        const step = () => {
          const scroller = inShellScroll() ? shellScroll : document.scrollingElement;
          const delta = el.getBoundingClientRect().top - top;
          if (Math.abs(delta) > 0.5) {
            scroller.style.scrollBehavior = "auto";
            scroller.scrollTop += delta;
            scroller.style.scrollBehavior = "";
          }
          if (performance.now() < until) requestAnimationFrame(step);
        };
        step();
      };
    };
    // Tablets and phones: the chat covers the page (a drawer, or full
    // screen), so the page behind is held where it is. Nothing about the
    // page's layout changes (it used to be fixed in place, which made Safari
    // lay out and redraw the whole page at once: the hero glow and videos
    // blinked as the chat opened on iPad). Nor is overflow: hidden used: on
    // iPad Safari it brings the address bar back and near the end of a page
    // the scroll snaps. Instead a swipe or wheel outside the chat is
    // stopped; inside the chat, its own lists still scroll.
    const coverMq = window.matchMedia("(max-width: 1299px)");
    let pinnedY = null;
    const scrollsInPanel = (target, dy) => {
      for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
        if (!askPanel.contains(el)) return false;
        const oy = getComputedStyle(el).overflowY;
        if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
          if (dy < 0 && el.scrollTop > 0) return true; // room to scroll up
          if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true; // room to scroll down
          if (dy === 0) return true;
        }
      }
      return false;
    };
    let touchY = 0;
    const onTouchStart = (e) => {
      touchY = e.touches[0] ? e.touches[0].clientY : 0;
    };
    const onTouchMove = (e) => {
      if (e.touches.length > 1) return; // leave pinch-zoom alone
      const y = e.touches[0] ? e.touches[0].clientY : touchY;
      if (!scrollsInPanel(e.target, touchY - y)) e.preventDefault();
    };
    const onWheel = (e) => {
      if (!scrollsInPanel(e.target, e.deltaY)) e.preventDefault();
    };
    const pinPage = (y) => {
      if (!coverMq.matches || pinnedY !== null) return;
      if (y != null && window.scrollY !== y) {
        const root = document.documentElement;
        root.style.scrollBehavior = "auto";
        window.scrollTo(0, y);
        root.style.scrollBehavior = "";
      }
      pinnedY = window.scrollY;
      document.documentElement.classList.add("ask-lock");
      document.addEventListener("touchstart", onTouchStart, { passive: true });
      document.addEventListener("touchmove", onTouchMove, { passive: false });
      document.addEventListener("wheel", onWheel, { passive: false });
    };
    const unpinPage = () => {
      if (pinnedY === null) return;
      const y = pinnedY;
      pinnedY = null;
      document.documentElement.classList.remove("ask-lock");
      // Phones: the full-screen chat takes the page's height away, so the
      // page is put back where it was (hidden under the chat, so unseen).
      if (Math.abs(window.scrollY - y) > 1) {
        const root = document.documentElement;
        root.style.scrollBehavior = "auto";
        requestAnimationFrame(() => {
          window.scrollTo(0, y);
          root.style.scrollBehavior = "";
        });
      }
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("wheel", onWheel);
    };
    // Runs fn once the panel's own slide (width on desktop, transform on
    // tablets and phones) has finished. Only the latest open or close counts:
    // a new one cancels the last one's pending step. Without this, closing
    // and quickly reopening left the close's "hide" waiting, and it hid the
    // panel while it was open, so the button seemed to stop working. Slides
    // inside the panel (buttons, chips) are ignored, and a timer covers the
    // case where no slide runs at all (reduced motion, Calm, already shut).
    let cancelSlide = null;
    const afterSlide = (fn) => {
      if (cancelSlide) cancelSlide();
      if (reduce.matches) {
        fn();
        return;
      }
      let timer = 0;
      const stop = () => {
        askPanel.removeEventListener("transitionend", onEnd);
        clearTimeout(timer);
        if (cancelSlide === stop) cancelSlide = null;
      };
      const finish = () => {
        stop();
        fn();
      };
      const onEnd = (e) => {
        if (e.target === askPanel && (e.propertyName === "width" || e.propertyName === "transform")) finish();
      };
      cancelSlide = stop;
      askPanel.addEventListener("transitionend", onEnd);
      timer = setTimeout(finish, 600);
    };
    // toTop (a case study's "Ask AI about this project"): the page goes back
    // to its top as the panel opens, so the project's cover sits beside the
    // chat about it.
    const openAsk = (toTop) => {
      if (askOpen) return;
      askOpen = true;
      // Side by side (desktop), the page keeps the pressed button in place;
      // covered (tablet, phone), the page is pinned instead.
      const hold = coverMq.matches || toTop ? () => {} : holdInPlace(askTrigger);
      pinPage(toTop ? 0 : null); // pinned at the top, and it stays there on close
      askPanel.hidden = false;
      askPanel.inert = false;
      document.body.classList.add("ask-open");
      // A frame after the panel appears, so the glow fades in rather than
      // starting at full strength (a hidden panel has nothing to fade from).
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (askOpen) {
            glowOn();
            glowOff(1400);
          }
        }),
      );
      hold();
      if (toTop && !coverMq.matches) {
        requestAnimationFrame(() => {
          const scroller = inShellScroll() ? shellScroll : document.scrollingElement;
          scroller.scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" });
        });
      }
      void askPanel.offsetWidth;
      askPanel.classList.add("is-open");
      askTriggers.forEach((t) => t.setAttribute("aria-expanded", "true"));
      afterSlide(() => focusAskInput(true));
    };
    // One sound, on opening only (sound-effects/apple_intelligence.mp3);
    // closing is silent.
    sfx.load("apple_intelligence.mp3");
    const closeAsk = () => {
      if (!askOpen) return;
      askOpen = false;
      const hold = pinnedY !== null ? () => {} : holdInPlace(askTrigger);
      askPanel.classList.remove("is-open");
      askPanel.inert = true;
      document.body.classList.remove("ask-open");
      glowOff(0);
      unpinPage();
      hold();
      askTriggers.forEach((t) => t.setAttribute("aria-expanded", "false"));
      afterSlide(() => {
        askPanel.hidden = true;
      });
      giveBack(askTrigger);
    };
    askTriggers.forEach((t) => t.setAttribute("aria-expanded", "false"));
    askTriggers.forEach((t) => {
      t.addEventListener("click", () => {
        askTrigger = t; // focus returns here when the panel closes
        if (askOpen) {
          closeAsk();
          return;
        }
        sfx.play("apple_intelligence.mp3");
        openAsk(t.classList.contains("cs-ask"));
        if (t.dataset.ask && !askThread.children.length) askAsk(t.dataset.ask);
      });
    });
    if (askClose) askClose.addEventListener("click", closeAsk);
    // Tablets: the chat is a drawer over a dimmed page (the dim layer is
    // #appRow's ::after, so a tap on it lands on #appRow itself). Tap to close.
    const appRow = document.getElementById("appRow");
    if (appRow)
      appRow.addEventListener("click", (e) => {
        if (e.target === appRow && askOpen) closeAsk();
      });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && askOpen) closeAsk();
    });
  }

  // 23a) About: "Where I've been". When it scrolls into view, the line draws
  //      from tangled to straight in one smooth ease-in-out (1.1s), and each
  //      stop and its job appear the moment the line reaches them; then the
  //      "now" ring starts to pulse. On phones (no line) the jobs appear one
  //      after another. With reduced motion or no scripts, all is shown.
  const abPath = document.querySelector(".ab-path");
  if (abPath && !reduce.matches && "IntersectionObserver" in window) {
    const svg = abPath.querySelector(".path-line");
    const line = abPath.querySelector(".pl-main");
    const nodes = Array.from(abPath.querySelectorAll(".pl-node"));
    const ring = abPath.querySelector(".pl-ring");
    const next = abPath.querySelector(".pl-next");
    const jobs = Array.from(abPath.querySelectorAll(".path-grid li"));
    const lit = (el) => {
      if (el) el.classList.add("is-lit");
    };
    const finish = () => {
      abPath.classList.add("is-done");
      abPath.classList.remove("is-armed");
      if (line) line.style.strokeDashoffset = "";
    };
    abPath.classList.add("is-armed");
    // How far along the line (0 to 1) each stop sits: the first sample at or
    // past its x, walking the line in order (the tangle doubles back, so x
    // alone isn't enough). Measuring a curve is slow, so it is done while the
    // page is idle, ahead of the scroll that needs it.
    let at = null;
    const measure = () => {
      if (at || !line) return;
      const N = 160,
        total = line.getTotalLength(),
        samples = [];
      for (let i = 0; i <= N; i++) samples.push(line.getPointAtLength((total * i) / N).x);
      at = nodes.map((n) => {
        const cx = Number(n.getAttribute("cx"));
        const i = samples.findIndex((sx) => sx >= cx - 0.5);
        return i < 0 ? 1 : i / N;
      });
    };
    addEventListener("load", () =>
      "requestIdleCallback" in window ? requestIdleCallback(measure, { timeout: 2500 }) : setTimeout(measure, 900),
    );
    const run = () => {
      // Calm (or reduced motion) chosen since the page loaded: show it all.
      if (reduce.matches) {
        [...nodes, ring, next, ...jobs].forEach(lit);
        finish();
        return;
      }
      if (!svg || !line || getComputedStyle(svg).display === "none") {
        jobs.forEach((li, i) => setTimeout(() => lit(li), 90 * i));
        setTimeout(finish, 90 * jobs.length + 500);
        return;
      }
      measure();
      const dur = 1100,
        t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / dur),
          p = ease(t);
        line.style.strokeDashoffset = String(1 - p);
        at.forEach((f, i) => {
          if (p >= f - 0.003) {
            lit(nodes[i]);
            lit(jobs[i]);
            if (i === nodes.length - 1) lit(ring);
          }
        });
        if (t < 1) requestAnimationFrame(frame);
        else {
          lit(next);
          setTimeout(finish, 500);
        }
      };
      requestAnimationFrame(frame);
    };
    const pathIo = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          pathIo.disconnect();
          run();
        }
      },
      { threshold: 0.25 },
    );
    pathIo.observe(abPath);
  }

  // 23c) About: "Questions people ask". One answer open at a time; each
  //      one slides open and shut (height and opacity: 280ms open, 200ms
  //      closed, strong ease-out), and a quick second click reverses it
  //      from where it is. Instant with reduced motion. Without scripts the
  //      answers still open and close on their own.
  const faqItems = Array.from(document.querySelectorAll(".faq-list details"));
  const faqSlide = (d, open) => {
    const body = d.querySelector(".faq-a");
    if (!body || reduce.matches || !body.animate) {
      d.open = open;
      d.classList.remove("is-closing");
      return;
    }
    const fromH = d.open ? body.getBoundingClientRect().height : 0;
    const fromO = d.open ? getComputedStyle(body).opacity : "0";
    if (d._slide) d._slide.cancel();
    d.open = true;
    d.classList.toggle("is-closing", !open);
    const toH = open ? body.scrollHeight : 0;
    const anim = body.animate(
      [
        { height: fromH + "px", opacity: fromO },
        { height: toH + "px", opacity: open ? 1 : 0 },
      ],
      { duration: open ? 280 : 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
    d._slide = anim;
    anim.onfinish = () => {
      d._slide = null;
      if (!open) {
        d.open = false;
        d.classList.remove("is-closing");
      }
    };
  };
  faqItems.forEach((d) => {
    d.querySelector("summary").addEventListener("click", (e) => {
      e.preventDefault();
      const opening = !d.open || d.classList.contains("is-closing");
      if (opening)
        faqItems.forEach((o) => {
          if (o !== d && o.open && !o.classList.contains("is-closing")) faqSlide(o, false);
        });
      faqSlide(d, opening);
    });
  });

  // 24) Theme toggle: flips data-theme on <html> between light and dark and
  //     remembers the choice. The initial theme is decided by an inline
  //     script in <head> (stored preference, else the OS setting) before
  //     first paint, so this only has to handle the click from here on.
  const themeToggle = document.querySelector(".theme-toggle");
  // The browser's own bars (address bar, status bar area: theme-color)
  // take the page colour of the theme; the head script sets it before the
  // first paint, and every switch sets it again (24b on touch screens, as
  // the circle starts).
  const barsMeta = document.querySelector('meta[name="theme-color"]');
  const paintBars = (colour) => {
    if (barsMeta) barsMeta.setAttribute("content", colour);
  };
  if (themeToggle) {
    const root = document.documentElement;
    const syncToggle = () => {
      const dark = root.getAttribute("data-theme") === "dark";
      themeToggle.setAttribute("aria-pressed", String(dark));
      themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    };
    syncToggle();
    const setDark = (d) => {
      if (d) root.setAttribute("data-theme", "dark");
      else root.removeAttribute("data-theme");
      paintBars(d ? "#141414" : "#ffffff");
    };
    const announce = () => document.dispatchEvent(new Event("theme:change"));
    themeToggle.addEventListener("click", () => {
      const dark = root.getAttribute("data-theme") === "dark";
      setDark(!dark);
      try {
        localStorage.setItem("theme", dark ? "light" : "dark");
      } catch (e) {
        /* private mode */
      }
      syncToggle();
      announce();
    });
    // The display settings panel can also pick light, dark, or "match my
    // device" (auto: nothing saved, and it follows the device as it changes).
    const darkMq = window.matchMedia("(prefers-color-scheme: dark)");
    window.__setTheme = (mode) => {
      try {
        if (mode === "auto") localStorage.removeItem("theme");
        else localStorage.setItem("theme", mode);
      } catch (e) {
        /* private mode */
      }
      setDark(mode === "auto" ? darkMq.matches : mode === "dark");
      syncToggle();
    };
    darkMq.addEventListener("change", () => {
      let saved = null;
      try {
        saved = localStorage.getItem("theme");
      } catch (e) {
        /* private mode */
      }
      if (!saved) {
        setDark(darkMq.matches);
        syncToggle();
        announce();
      }
    });
  }

  // 24a) Dark theme: a glowing caret in the chat's text box. The browser's
  //      own caret is hidden there and this one sits where it would be: a
  //      bright bar with a halo, a soft cone of warm light spilling ahead into
  //      the empty space, and a few sparks drifting through it. It blinks
  //      while you pause and holds solid while you type. Where it goes is
  //      found by laying the text up to the cursor out in a hidden copy of the
  //      box. Light theme: the plain caret. Reduced motion or Calm: no sparks
  //      or breathing.
  {
    const ta = document.getElementById("askPanelInput");
    const form = ta && ta.closest("form");
    if (ta && form) {
      const root = document.documentElement;
      const glow = document.createElement("span");
      glow.className = "ag-caret";
      glow.setAttribute("aria-hidden", "true");
      glow.innerHTML =
        '<span class="ag-beam"></span><span class="ag-bar"></span>' +
        [0, 1, 2, 3, 4].map((i) => `<i style="--k:${i}"></i>`).join("");
      form.appendChild(glow);
      form.classList.add("has-glow-caret");
      const mirror = document.createElement("div");
      mirror.setAttribute("aria-hidden", "true");
      mirror.style.cssText =
        "position:absolute;visibility:hidden;left:-9999px;top:0;white-space:pre-wrap;overflow-wrap:break-word;";
      document.body.appendChild(mirror);
      const COPY = [
        "boxSizing",
        "width",
        "paddingTop",
        "paddingRight",
        "paddingBottom",
        "paddingLeft",
        "borderTopWidth",
        "borderRightWidth",
        "borderBottomWidth",
        "borderLeftWidth",
        "fontFamily",
        "fontSize",
        "fontWeight",
        "fontStyle",
        "lineHeight",
        "letterSpacing",
        "wordSpacing",
        "textTransform",
        "textIndent",
        "tabSize",
      ];
      let raf = 0,
        typing = 0;
      const place = () => {
        raf = 0;
        const on =
          root.getAttribute("data-theme") === "dark" &&
          document.activeElement === ta &&
          ta.selectionStart === ta.selectionEnd;
        glow.classList.toggle("is-on", on);
        if (!on) return;
        const cs = getComputedStyle(ta);
        COPY.forEach((k) => {
          mirror.style[k] = cs[k];
        });
        mirror.style.width = ta.clientWidth + "px";
        mirror.textContent = ta.value.slice(0, ta.selectionStart);
        const mark = document.createElement("span");
        mark.textContent = "\u200b";
        mirror.appendChild(mark);
        const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.45;
        const x = ta.offsetLeft + mark.offsetLeft + 1.5,
          y = ta.offsetTop + mark.offsetTop - ta.scrollTop + line / 2;
        glow.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      };
      const ask = () => {
        if (!raf) raf = requestAnimationFrame(place);
      };
      // Solid while typing; back to blinking a moment after the last key.
      const busy = () => {
        glow.classList.add("is-typing");
        clearTimeout(typing);
        typing = setTimeout(() => glow.classList.remove("is-typing"), 500);
        ask();
      };
      ["input", "keydown", "keyup"].forEach((t) => ta.addEventListener(t, busy));
      ["click", "focus", "blur", "scroll", "select", "mouseup"].forEach((t) => ta.addEventListener(t, ask));
      document.addEventListener("selectionchange", () => {
        if (document.activeElement === ta) ask();
      });
      addEventListener("resize", ask);
      new MutationObserver(ask).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    }
  }

  // 24b) Theme switch: the new theme grows out of the theme button in a
  //      circle, the new page inside it and the old page outside, on every
  //      screen. Reduced motion or Calm, checked at the moment of the click:
  //      the theme simply switches at once.
  //
  //      Desktops (with View Transitions): the browser snapshots the page
  //      and the new snapshot grows in the circle (CSS:
  //      ::view-transition-new(root)).
  //
  //      Touch screens: a browser snapshot is placed against an area that
  //      includes the address bar, so on phones the page moved up and back.
  //      Instead, when the tap lands, the page makes a copy of itself in the
  //      new theme, in a frame laid over the screen, and the copy grows from
  //      the button as a circle. To match the page exactly:
  //      - every block on screen keeps the height and padding it has on the
  //        page (the frame has no address bar, so screen-height units would
  //        otherwise size it differently);
  //      - the page drives the copy every frame (rows that move, the dog,
  //        words typed by script, canvases), so nothing stops;
  //      - running animations start in the copy at the same moment;
  //      - the circle's layer reaches under the status bar and the bottom
  //        bar, in the new page colour, so no edge shows the old theme;
  //      - the browser's own bar colour (theme-color) switches with it.
  //      When the circle covers the screen, the page switches under it and
  //      the copy goes a frame later.
  //
  //      Whatever happens, the theme changes exactly once: if the copy is
  //      not ready in time, it simply switches.
  if (themeToggle) {
    const root = document.documentElement;
    const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasVT = typeof document.startViewTransition === "function";
    const touch = window.matchMedia("(hover: none), (pointer: coarse)");
    const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
    const GROW = 450;
    // How far the circle's layer reaches past the top and bottom of the
    // page's area, under the status bar and the browser's bars.
    const REACH = 160;
    let busy = false;

    // Runs the change once, whichever path gets there first.
    const once = (change) => {
      let ran = false;
      return () => {
        if (ran) return;
        ran = true;
        try {
          change();
        } catch (err) {
          /* the theme handler failed; nothing to undo */
        }
      };
    };

    // The circle starts at the button's centre and grows to reach the
    // farthest corner of the window.
    const geometry = (from) => {
      const el = from || document.querySelector(".theme-toggle");
      const b = el && el.getBoundingClientRect();
      const x = b && b.width ? b.left + b.width / 2 : innerWidth / 2;
      const y = b && b.height ? b.top + b.height / 2 : innerHeight / 2;
      return { x, y, r: Math.hypot(Math.max(x, innerWidth - x), Math.max(y + REACH, innerHeight + REACH - y)) + 2 };
    };

    // Desktops: the snapshot circle.
    const vtCircle = (run, from) => {
      const { x, y } = geometry(from);
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2;
      root.style.setProperty("--tx", x + "px");
      root.style.setProperty("--ty", y + "px");
      root.style.setProperty("--tr", r + "px");
      root.classList.add("theme-fading");
      const end = () => root.classList.remove("theme-fading");
      setTimeout(run, 1200);
      try {
        document.startViewTransition(run).finished.finally(end);
      } catch (err) {
        run();
        end();
      }
    };

    // Touch screens: the copy.
    const prepare = (toDark) => {
      const W = innerWidth;
      const H = innerHeight;
      const sy = scrollY;
      const job = {
        W,
        H,
        layer: null,
        frame: null,
        ready: false,
        done: false,
        pairs: [],
        videos: [],
        onReady: null,
        bg: "",
      };
      try {
        // 1) Measure everything first (marking between two measurements
        //    would make the browser lay the page out again).
        const near = (b, m) => b.bottom > -m && b.top < H + m;
        const inView = (b) => b.width > 0 && b.height > 0 && near(b, 40) && b.right > -40 && b.left < W + 40;
        // Every block entirely off screen goes in as an empty box of the
        // same height (the outermost one; what is inside goes with it), so
        // nothing out of view can lay out differently in the copy and push
        // what is on screen. (Samsung Internet sizes the screen-height units
        // differently in the copy's frame while its toolbar is hidden: a
        // first screen far up the page came out taller and the page's bottom
        // edge sat higher, showing more footer until the circle landed.)
        // Cards well off to the side in sliding rows, likewise.
        const away = [];
        const scan = (parent) => {
          for (let el = parent.firstElementChild; el; el = el.nextElementSibling) {
            if (/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || el.classList.contains("theme-clone"))
              continue;
            const b = el.getBoundingClientRect();
            if (b.height > 0 && !near(b, 100)) {
              // Things placed on their own (fixed, absolute) don't push the
              // page; they stay as they are.
              if (!/^(fixed|absolute)$/.test(getComputedStyle(el).position)) away.push({ el, h: b.height });
              continue;
            }
            scan(el);
          }
        };
        scan(document.body);
        const isAway = (el) => away.some((o) => o.el.contains(el));
        const hollow = [];
        document.querySelectorAll(".lf-card, .bcv, .tq-card, .ab-snap, .wk-item").forEach((el) => {
          if (isAway(el)) return;
          const b = el.getBoundingClientRect();
          if (b.width > 0 && (b.right < -W * 0.6 || b.left > W * 1.6 || !near(b, 100)))
            hollow.push({ el, w: b.width, h: b.height });
        });
        const isHollow = (el) => hollow.some((o) => o.el.contains(el));
        // What the page will drive, and the blocks whose size is kept.
        const driven = [];
        const pins = [];
        document.querySelectorAll("body *").forEach((el) => {
          if (el.classList.contains("theme-clone") || isAway(el) || isHollow(el)) return;
          const b = el.getBoundingClientRect();
          if (inView(b)) {
            const scrolls = el.scrollWidth > el.clientWidth + 1 || el.scrollLeft || el.scrollTop;
            const words =
              !el.firstElementChild &&
              el.textContent.trim() !== "" &&
              !/^(SCRIPT|STYLE|TITLE|OPTION)$/.test(el.tagName);
            if (el.hasAttribute("style") || scrolls || words || el.tagName === "CANVAS") driven.push(el);
          }
          // Kept exactly as on the page (browsers can size text differently
          // inside the copy's frame, for example Android's text zoom, and a
          // word would wrap differently): the font size of everything (lengths
          // in em follow it), the rest of the text measurements where there are
          // words, the size of icons and pictures, and each block's height,
          // padding, gaps and margins. (Not block widths: they follow from
          // the rest, and a width read back rounded can come out a hair
          // narrower and wrap a line.)
          if (b.height > 0 && near(b, H)) {
            const cs = getComputedStyle(el);
            const hasText = Array.prototype.some.call(
              el.childNodes,
              (n) => n.nodeType === 3 && n.nodeValue.trim() !== "",
            );
            let css = `;font-size:${cs.fontSize}!important;`;
            if (hasText)
              css += `line-height:${cs.lineHeight}!important;letter-spacing:${cs.letterSpacing}!important;word-spacing:${cs.wordSpacing}!important;`;
            if (/^(svg|img|video|canvas|picture)$/i.test(el.tagName))
              css += `width:${cs.width}!important;height:${cs.height}!important;`;
            else if (cs.display !== "inline" && cs.display !== "contents" && cs.display !== "none") {
              css += `height:${cs.height}!important;min-height:0!important;max-height:none!important;padding:${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}!important;`;
              if (cs.rowGap !== "normal" || cs.columnGap !== "normal")
                css += `row-gap:${cs.rowGap}!important;column-gap:${cs.columnGap}!important;`;
              // (The page's own top-level wrappers keep their margins: the first
              // one places the copy at your scroll position.)
              // A side margin that reads 0 is left to the page's own rules: a
              // block centred with auto margins can read 0 while it sits in
              // the middle, and pinning that slid it to the left in the copy.
              if (el.parentElement !== document.body) {
                css += `margin-top:${cs.marginTop}!important;margin-bottom:${cs.marginBottom}!important;`;
                if (parseFloat(cs.marginLeft)) css += `margin-left:${cs.marginLeft}!important;`;
                if (parseFloat(cs.marginRight)) css += `margin-right:${cs.marginRight}!important;`;
              }
            }
            pins.push({ el, css });
          }
        });
        // Where every line of text on screen breaks. The copy breaks in the
        // same places (and nowhere else), so no word ever moves to another
        // line while the circle grows, however the browser sizes text in the
        // copy's frame (Samsung Internet's and Android's own text sizes).
        const styleOf = new Map();
        const cs1 = (el) => {
          let c = styleOf.get(el);
          if (!c) {
            c = getComputedStyle(el);
            styleOf.set(el, c);
          }
          return c;
        };
        const blocks = new Map();
        const rg = document.createRange();
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          const par = n.parentElement;
          if (
            !par ||
            !/\S/.test(n.nodeValue) ||
            par.closest("script, style, noscript, textarea, option, title, svg, .theme-clone") ||
            isAway(par) ||
            isHollow(par)
          )
            continue;
          // The block the words flow in (inline parts belong to it).
          let blk = par;
          while (blk !== document.body && /^(inline|contents)$/.test(cs1(blk).display)) blk = blk.parentElement;
          if (blk === document.body) continue;
          let rec = blocks.get(blk);
          if (rec === undefined) {
            const bb = blk.getBoundingClientRect();
            rec =
              bb.width > 0 && near(bb, 40) && bb.height < H * 3 && cs1(blk).whiteSpace === "normal"
                ? { cuts: [], top: null, h: 0 }
                : null;
            blocks.set(blk, rec);
          }
          if (!rec) continue;
          let i = 0;
          for (let s = n.previousSibling; s; s = s.previousSibling) if (s.nodeType === 3) i++;
          const re = /\S+/g;
          let m;
          while ((m = re.exec(n.nodeValue))) {
            rg.setStart(n, m.index);
            rg.setEnd(n, m.index + 1);
            const r = rg.getBoundingClientRect();
            if (!r.height) continue;
            // A word lower by more than half a line starts a new line.
            if (rec.top !== null && r.top > rec.top + rec.h * 0.6) rec.cuts.push({ par, i, at: m.index });
            rec.top = r.top;
            rec.h = r.height;
          }
        }
        const anims = [];
        (document.getAnimations ? document.getAnimations() : []).forEach((a) => {
          const t = a.effect && a.effect.target;
          // Running ones carry on from the same moment; finished ones (an
          // entrance that has played, like a case study's title and cover)
          // stay finished; paused ones stay paused where they are.
          if (t && a.animationName && a.playState !== "idle" && inView(t.getBoundingClientRect()))
            anims.push({
              t,
              name: a.animationName,
              pseudo: a.effect.pseudoElement || "",
              time: a.currentTime,
              state: a.playState,
            });
        });
        const vids = Array.from(document.querySelectorAll("video")).filter(
          (v) => v.readyState >= 2 && inView(v.getBoundingClientRect()),
        );
        // Past the page's ends the root shows a colour painted on it (the
        // footer's near the bottom, the chat panel's grey while it is open).
        // Which one, so the copy can take the new theme's.
        const painted = document.body.style.backgroundColor;
        const footEl = document.querySelector(".site-footer");
        const rowEl = document.querySelector(".app-row");
        const rootPaint = !painted
          ? null
          : footEl && painted === getComputedStyle(footEl).backgroundColor
            ? ".site-footer"
            : rowEl && painted === getComputedStyle(rowEl).backgroundColor
              ? ".app-row"
              : null;
        const kids = Array.from(document.body.children);
        const flowAt = kids.findIndex((el) => {
          const p = getComputedStyle(el).position;
          return (p === "static" || p === "relative") && el.getBoundingClientRect().height > 0;
        });
        const flowTop = flowAt >= 0 ? parseFloat(getComputedStyle(kids[flowAt]).marginTop) || 0 : 0;
        // What is glued to the screen (sticky or fixed: the footer, the nav,
        // the back-to-top button), and the blocks on screen in the page flow.
        // Once the copy is laid out, each is moved to where it sits on the
        // page: on phones the browser's sliding bars can make the copy's
        // screen bottom differ from the page's, and the sticky footer at the
        // end of a page then sat a few pixels off and jumped when the circle
        // landed.
        const glued = [];
        // The blocks in the page flow that sit whole on screen. The copy is
        // lined up by the shift most of them agree on: one alone can be
        // moving on its own (a sliding row, a playing card) and on an iPhone
        // that once threw the whole copy 181px down.
        let flowRefs = [];
        const gluedUp = (el) => {
          for (let n = el.parentElement; n && n !== document.body; n = n.parentElement)
            if (/^(sticky|fixed)$/.test(cs1(n).position)) return true;
          return false;
        };
        pins.forEach(({ el }) => {
          const b = el.getBoundingClientRect();
          if (!inView(b) || el.parentElement === document.body) return;
          const pos = cs1(el).position;
          if (/^(sticky|fixed)$/.test(pos)) {
            if (!gluedUp(el)) glued.push(el);
          } else if (b.top >= 0 && b.bottom <= H && b.height > 16 && !gluedUp(el)) flowRefs.push(el);
        });
        if (flowRefs.length > 40) {
          const step = flowRefs.length / 40;
          flowRefs = Array.from({ length: 40 }, (_, i) => flowRefs[Math.floor(i * step)]);
        }

        // 2) Mark what the copy has to find (data-tc).
        const ids = new Map();
        const mark = (el) => {
          let id = ids.get(el);
          if (id === undefined) {
            id = String(ids.size);
            ids.set(el, id);
            el.setAttribute("data-tc", id);
          }
          return id;
        };
        anims.forEach((a) => mark(a.t));
        const pinCss = new Map(pins.map((p) => [mark(p.el), p.css]));
        // Text blocks: their lines break only where the page's do (with the
        // kept size, so the page's own updates never undo it).
        const lineIds = [];
        blocks.forEach((rec, blk) => {
          if (!rec) return;
          const id = mark(blk);
          pinCss.set(id, (pinCss.get(id) || "") + ";white-space:nowrap!important;");
          lineIds.push(rec.cuts.map((c) => ({ pid: mark(c.par), i: c.i, at: c.at })));
        });
        const drivenIds = driven.map((el) => ({ id: mark(el), el }));
        const gluedIds = glued.map((el) => ({ id: mark(el), el }));
        const flowRefIds = flowRefs.map((el) => ({ id: mark(el), el }));
        const flowId = flowAt >= 0 ? mark(kids[flowAt]) : null;
        const awayIds = away.map((o) => ({ id: mark(o.el), h: o.h }));
        const hollowIds = hollow.map((o) => ({ id: mark(o.el), w: o.w, h: o.h }));
        const fits = vids.map((v) => getComputedStyle(v).objectFit || "fill");
        const stills = [];
        const videoIds = [];
        vids.forEach((v, i) => {
          videoIds.push({ id: mark(v), v, fit: fits[i] });
          try {
            const k = Math.min(1, 280 / (v.videoWidth || 280));
            const cv = document.createElement("canvas");
            cv.width = Math.round((v.videoWidth || 280) * k);
            cv.height = Math.round((v.videoHeight || 160) * k);
            cv.getContext("2d").drawImage(v, 0, 0, cv.width, cv.height);
            stills.push({ id: mark(v), url: cv.toDataURL("image/jpeg", 0.72) });
          } catch (err) {
            /* this one keeps the video's own still */
          }
        });

        // 3) The copy: the page as it is now, without its scripts, in the
        //    new theme.
        const copy = root.cloneNode(true);
        ids.forEach((id, el) => el.removeAttribute("data-tc"));
        const inCopy = (id) => copy.querySelector(`[data-tc="${id}"]`);
        if (toDark) copy.setAttribute("data-theme", "dark");
        else copy.removeAttribute("data-theme");
        copy.classList.remove("theme-fading", "theme-swap");
        // Marks the real copy: until it is parsed, the frame holds an empty
        // placeholder page that must not be taken for it.
        copy.setAttribute("data-tc-copy", "");
        copy
          .querySelectorAll("script, .theme-clone, noscript, audio, iframe")
          .forEach((n) => n.parentNode.removeChild(n));
        copy.querySelectorAll("video").forEach((v) => {
          v.removeAttribute("autoplay");
          v.removeAttribute("src");
          v.setAttribute("preload", "none");
          v.querySelectorAll("source").forEach((s) => s.parentNode.removeChild(s));
        });
        stills.forEach((s) => {
          const v = inCopy(s.id);
          if (v) v.setAttribute("poster", s.url);
        });
        hollowIds.forEach((o) => {
          const el = inCopy(o.id);
          if (!el) return;
          while (el.firstChild) el.removeChild(el.firstChild);
          el.style.cssText += `;box-sizing:border-box;width:${o.w}px;height:${o.h}px;min-width:0;min-height:0;flex:none;`;
        });
        awayIds.forEach((o) => {
          const el = inCopy(o.id);
          if (!el) return;
          while (el.firstChild) el.removeChild(el.firstChild);
          el.style.cssText += `;box-sizing:border-box;height:${o.h}px;min-height:0;max-height:none;flex:0 0 auto;padding-top:0;padding-bottom:0;border-top-width:0;border-bottom-width:0;overflow:hidden;`;
        });
        pinCss.forEach((css, id) => {
          const el = inCopy(id);
          if (el) el.style.cssText += css;
        });
        // A line break in the copy wherever the page starts a new line (the
        // last one in a text first, so the earlier places stay where they are).
        lineIds.forEach((cuts) => {
          for (let j = cuts.length - 1; j >= 0; j--) {
            const c = cuts[j],
              par = inCopy(c.pid);
            if (!par) continue;
            let k = -1,
              t = null;
            for (const ch of par.childNodes)
              if (ch.nodeType === 3 && ++k === c.i) {
                t = ch;
                break;
              }
            if (t && c.at <= t.nodeValue.length) par.insertBefore(document.createElement("br"), t.splitText(c.at));
          }
        });
        // Where you are on the page: the first block in the page flow starts
        // that far up (fixed things like the header stay put), so the copy
        // never has to scroll.
        const copyBody = copy.querySelector("body");
        const flowEl = copyBody && flowAt >= 0 ? copyBody.children[flowAt] : null;
        if (flowEl) flowEl.style.setProperty("margin-top", flowTop - sy + "px", "important");
        const head = copy.querySelector("head") || copy;
        const base = document.createElement("base");
        base.href = location.href;
        head.insertBefore(base, head.firstChild);
        const calm = document.createElement("style");
        calm.textContent =
          "html{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important}html,body{overflow:hidden!important}*,*::before,*::after{transition:none!important;scroll-behavior:auto!important;scroll-snap-type:none!important}";
        head.appendChild(calm);
        const liveFields = document.querySelectorAll("input, textarea");
        const copyFields = copy.querySelectorAll("input, textarea");
        liveFields.forEach((f, i) => {
          if (copyFields[i] && f.value) copyFields[i].setAttribute("value", f.value);
        });

        // 4) The layer: reaches past the top and bottom (under the bars) in
        //    the new page colour; the copy sits in it where the page is.
        const layer = document.createElement("div");
        layer.className = "theme-clone";
        layer.setAttribute("aria-hidden", "true");
        layer.setAttribute(
          "style",
          `position:fixed;left:0;top:${-REACH}px;width:${W}px;height:${H + REACH * 2}px;z-index:2147483000;pointer-events:none;clip-path:circle(0px at 0px 0px)`,
        );
        const frame = document.createElement("iframe");
        frame.setAttribute("tabindex", "-1");
        frame.setAttribute(
          "style",
          `position:absolute;left:0;top:${REACH}px;width:${W}px;height:${H}px;border:0;margin:0;padding:0;background:transparent`,
        );
        layer.appendChild(frame);
        job.layer = layer;
        job.frame = frame;

        // 5) Ready once the real copy is parsed and its stylesheets are in
        //    (its load event would wait for every picture on the page).
        const t0 = performance.now();
        const check = () => {
          if (job.done) return;
          const d = frame.contentDocument;
          const parsed = d && d.documentElement && d.documentElement.hasAttribute("data-tc-copy");
          const styled =
            parsed &&
            d.readyState !== "loading" &&
            d.body &&
            Array.from(d.querySelectorAll('link[rel="stylesheet"]')).every((l) => l.sheet);
          if (!(styled || (parsed && performance.now() - t0 > 700))) {
            requestAnimationFrame(check);
            return;
          }
          try {
            // The new page colour, for the layer's reach under the bars. At
            // the end of the page that is the new footer colour (the copy came
            // with the old one painted on its root).
            const src = rootPaint && d.querySelector(rootPaint);
            if (src) {
              const c = d.defaultView.getComputedStyle(src).backgroundColor;
              d.documentElement.style.backgroundColor = c;
              d.body.style.backgroundColor = c;
            }
            job.bg = getComputedStyle(d.body).backgroundColor;
            layer.style.background = job.bg;
            // Line the copy up with the page as it is on screen right now:
            // first the page flow (by the blocks on screen), then each thing
            // glued to the screen. The fixes go in the kept styles too, so the
            // page's own updates never undo them.
            const inCopyDoc = (id) => (id == null ? null : d.querySelector(`[data-tc="${id}"]`));
            const shift = (real, c) => real.getBoundingClientRect().top - c.getBoundingClientRect().top;
            const moved = new Map();
            job.align = () => {
              const flowC = inCopyDoc(flowId);
              const dys = [];
              flowRefIds.forEach((r) => {
                const c = inCopyDoc(r.id);
                if (c) dys.push(shift(r.el, c));
              });
              if (flowC && dys.length) {
                dys.sort((a, b) => a - b);
                const dy = dys[Math.floor(dys.length / 2)];
                if (Math.abs(dy) > 0.5) {
                  const m = (parseFloat(d.defaultView.getComputedStyle(flowC).marginTop) || 0) + dy;
                  flowC.style.setProperty("margin-top", m + "px", "important");
                  pinCss.set(flowId, (pinCss.get(flowId) || "") + `;margin-top:${m}px!important;`);
                }
              }
              gluedIds.forEach((g) => {
                const c = inCopyDoc(g.id);
                if (!c) return;
                const was = moved.get(g.id);
                if (was === undefined && d.defaultView.getComputedStyle(c).translate !== "none") return;
                const dy = shift(g.el, c);
                if (Math.abs(dy) <= 0.5) return;
                const to = (was || 0) + dy;
                moved.set(g.id, to);
                c.style.setProperty("translate", `0 ${to}px`, "important");
                pinCss.set(g.id, (pinCss.get(g.id) || "") + `;translate:0 ${to}px!important;`);
              });
            };
            job.align();
            // Running animations at the same moment as on the page. The copy
            // can start some a little later (as its styles settle, or when the
            // page moves on to its next step), so this runs again every frame
            // for any it has not seen yet, matched to the page's own one as it
            // is right now. One the page no longer has has already played there
            // (an entrance whose end isn't kept, like a card's text rising in):
            // it ends at once in the copy too, or the text would sit a few
            // pixels off and settle back when the circle lands.
            const realOf = new Map();
            ids.forEach((id, el) => realOf.set(id, el));
            const seen = new WeakSet();
            job.sync = () => {
              (d.getAnimations ? d.getAnimations() : []).forEach((a) => {
                if (seen.has(a)) return;
                seen.add(a);
                const t = a.effect && a.effect.target;
                if (!t || !a.animationName) return;
                const id = t.getAttribute && t.getAttribute("data-tc");
                const el = id != null ? realOf.get(id) : null;
                const pseudo = a.effect.pseudoElement || "";
                const live =
                  el &&
                  el
                    .getAnimations({ subtree: true })
                    .find(
                      (r) =>
                        r.effect &&
                        r.effect.target === el &&
                        r.animationName === a.animationName &&
                        (r.effect.pseudoElement || "") === pseudo,
                    );
                try {
                  if (!live || live.playState === "finished") a.finish();
                  else if (live.playState === "paused") {
                    a.pause();
                    a.currentTime = live.currentTime;
                  } else if (live.currentTime != null) a.currentTime = live.currentTime;
                } catch (err) {
                  /* an endless one the page doesn't show keeps running */
                }
              });
            };
            job.sync();
            // Videos keep playing: a canvas over each one in the copy, drawn
            // from the live video every frame (mirror).
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            videoIds.forEach((o) => {
              const c = d.querySelector(`[data-tc="${o.id}"]`);
              if (!c || !c.parentNode) return;
              const cs = d.defaultView.getComputedStyle(c);
              const cv = d.createElement("canvas");
              const w = c.offsetWidth,
                h = c.offsetHeight;
              cv.width = Math.max(1, Math.round(w * dpr));
              cv.height = Math.max(1, Math.round(h * dpr));
              cv.setAttribute(
                "style",
                `position:absolute;left:${c.offsetLeft}px;top:${c.offsetTop}px;width:${w}px;height:${h}px;border-radius:${cs.borderRadius};z-index:${cs.zIndex === "auto" ? "auto" : cs.zIndex};pointer-events:none;margin:0`,
              );
              c.parentNode.insertBefore(cv, c.nextSibling);
              cv.style.transformOrigin = cs.transformOrigin;
              job.videos.push({ v: o.v, cv, c, fit: o.fit, tf: null });
            });
            // What the page will drive.
            drivenIds.forEach((p) => {
              const c = d.querySelector(`[data-tc="${p.id}"]`);
              if (c)
                job.pairs.push({
                  el: p.el,
                  c,
                  pin: pinCss.get(p.id) || "",
                  style: null,
                  cls: null,
                  text: p.el.firstElementChild ? null : p.el.textContent,
                });
            });
          } catch (err) {
            /* the copy stays as it is */
          }
          // The pictures on screen and the fonts, briefly.
          const imgs = Array.from(d.images).filter((im) => {
            const b = im.getBoundingClientRect();
            return b.bottom > 0 && b.top < H && !im.complete;
          });
          imgs.forEach((im) => {
            im.loading = "eager";
          });
          // The copy's fonts (a separate document loads them again): text in
          // the stand-in font would re-wrap inside the circle when they arrive.
          const fonts = d.fonts && d.fonts.status !== "loaded" ? d.fonts.ready : null;
          const pics = Promise.all([fonts].concat(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : null))));
          Promise.race([pics, new Promise((res) => setTimeout(res, 350))]).then(() => {
            // Once more, now fonts and pictures are in.
            try {
              if (job.align) job.align();
            } catch (err) {
              /* the copy stays where it is */
            }
            job.ready = true;
            if (job.onReady) job.onReady();
          });
        };
        frame.srcdoc = "<!doctype html>" + copy.outerHTML;
        document.body.appendChild(layer);
        requestAnimationFrame(check);
      } catch (err) {
        job.failed = true;
      }
      return job;
    };
    const drop = (job) => {
      if (!job) return;
      job.done = true;
      if (job.layer && job.layer.parentNode) job.layer.parentNode.removeChild(job.layer);
    };
    // The page drives the copy every frame: video frames, styles (the kept
    // size on top), classes, words typed by script, sideways scroll and
    // canvases.
    // A video frame into a canvas, cropped as the video is shown.
    const paintVideo = (o) => {
      // The video's own movement (a slow zoom or drift) carries over too.
      const tf = o.c.ownerDocument.defaultView.getComputedStyle(o.c).transform;
      if (tf !== o.tf) {
        o.tf = tf;
        o.cv.style.transform = tf === "none" ? "" : tf;
      }
      const v = o.v,
        cv = o.cv;
      const vw = v.videoWidth,
        vh = v.videoHeight;
      if (!vw || !vh || v.readyState < 2) return;
      const g = cv.getContext("2d");
      const W = cv.width,
        H = cv.height;
      if (o.fit === "cover" || o.fit === "contain") {
        const s = o.fit === "cover" ? Math.max(W / vw, H / vh) : Math.min(W / vw, H / vh);
        const dw = vw * s,
          dh = vh * s;
        g.clearRect(0, 0, W, H);
        g.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else g.drawImage(v, 0, 0, W, H);
    };
    const mirror = (job) => {
      if (job.sync)
        try {
          job.sync();
        } catch (err) {
          /* the copy's animations stay as they are */
        }
      job.videos.forEach((o) => {
        try {
          paintVideo(o);
        } catch (err) {
          /* this one keeps its still */
        }
      });
      job.pairs.forEach((p) => {
        const s = p.el.getAttribute("style") || "";
        if (s !== p.style) {
          p.style = s;
          p.c.setAttribute("style", s + p.pin);
        }
        const k = p.el.getAttribute("class") || "";
        if (k !== p.cls) {
          p.cls = k;
          p.c.setAttribute("class", k);
        }
        if (p.text !== null && !p.el.firstElementChild) {
          const t = p.el.textContent;
          if (t !== p.text) {
            p.text = t;
            p.c.textContent = t;
          }
        }
        if (p.c.scrollLeft !== p.el.scrollLeft) p.c.scrollLeft = p.el.scrollLeft;
        if (p.c.scrollTop !== p.el.scrollTop) p.c.scrollTop = p.el.scrollTop;
        if (p.el.tagName === "CANVAS" && p.c.getContext) {
          try {
            if (p.c.width !== p.el.width || p.c.height !== p.el.height) {
              p.c.width = p.el.width;
              p.c.height = p.el.height;
            }
            const g = p.c.getContext("2d");
            g.clearRect(0, 0, p.c.width, p.c.height);
            g.drawImage(p.el, 0, 0);
          } catch (err) {
            /* skip this drawing */
          }
        }
      });
    };
    const copyCircle = (run, from, toDark) => {
      if (busy) {
        run();
        return;
      }
      busy = true;
      const job = prepare(toDark);
      if (job.failed) {
        drop(job);
        busy = false;
        run();
        return;
      }
      const { x, y, r } = geometry(from);
      let started = false;
      let landed = false;
      let raf = 0;
      const finish = () => {
        cancelAnimationFrame(raf);
        drop(job);
        busy = false;
        requestAnimationFrame(() => root.classList.remove("theme-swap"));
      };
      // The circle covers the screen: the page switches under it (its own
      // colour transitions held: theme-swap), then the copy goes once the
      // page has drawn in its new colours.
      const land = () => {
        if (landed) return;
        landed = true;
        root.classList.add("theme-swap");
        run();
        requestAnimationFrame(() => requestAnimationFrame(finish));
        setTimeout(finish, 150);
      };
      // Not ready in time: just switch.
      const late = setTimeout(() => {
        if (!started) {
          finish();
          run();
        }
      }, 1400);
      const go = () => {
        if (started || job.done) return;
        started = true;
        clearTimeout(late);
        paintBars(toDark ? "#141414" : "#ffffff");
        mirror(job);
        const loop = () => {
          mirror(job);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        setTimeout(land, GROW + 450);
        // The circle, in the layer's coordinates (it starts REACH above).
        const cy = y + REACH;
        let anim = null;
        try {
          anim = job.layer.animate(
            [{ clipPath: `circle(0px at ${x}px ${cy}px)` }, { clipPath: `circle(${r}px at ${x}px ${cy}px)` }],
            { duration: GROW, easing: EASE, fill: "forwards" },
          );
        } catch (err) {
          anim = null;
        }
        if (anim && anim.finished) anim.finished.then(land, land);
        else land();
      };
      if (job.ready) go();
      else job.onReady = go;
    };

    const fade = (change, toDark, from) => {
      const run = once(change);
      if (still()) {
        run();
        return;
      }
      if (touch.matches || !hasVT) {
        copyCircle(run, from, toDark);
        return;
      }
      vtCircle(run, from);
    };
    // Catch the toggle's click first, then let its own handler run inside the switch.
    let passing = false;
    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest && e.target.closest(".theme-toggle");
        if (!btn || passing || still()) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        fade(
          () => {
            passing = true;
            btn.click();
            passing = false;
          },
          root.getAttribute("data-theme") !== "dark",
          btn,
        );
      },
      true,
    );
    const setTheme = window.__setTheme;
    window.__setTheme = (mode) => {
      const after =
        mode === "dark" || (mode === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches)
          ? "dark"
          : null;
      if (root.getAttribute("data-theme") === after) {
        setTheme(mode);
        return;
      }
      fade(() => setTheme(mode), after === "dark");
    };
  }

  // Display settings, "Make it comfortable": the accessibility figure in
  // the nav opens a compact panel. Three one-line choices (text size,
  // motion, click sounds), six toggles in a grid with one shared line explaining
  // whichever is pointed at or focused, and the background music. Choices
  // are attributes on <html> (the head script applies saved ones before the
  // page paints) and are saved in localStorage under "display". Motion
  // starts from the device's own setting. Click sounds are off until
  // chosen.
  const ctrls = document.querySelector(".nav-ctrls");
  if (ctrls) {
    const html = document.documentElement;
    const KEY = "display";
    const load = () => {
      try {
        return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
      } catch (e) {
        return {};
      }
    };
    const save = (o) => {
      try {
        if (Object.keys(o).length) localStorage.setItem(KEY, JSON.stringify(o));
        else localStorage.removeItem(KEY);
      } catch (e) {
        /* private mode */
      }
    };
    let prefs = load();
    delete prefs.quiet; // the old "Quiet sounds" option, since replaced
    try {
      if (localStorage.getItem("saber") === "1") prefs.saber = 1;
      localStorage.removeItem("saber");
    } catch (e) {
      /* private mode */
    }
    // Text size has three steps: smaller (-1), default (0, the middle) and
    // larger (1), on every device. Only a different choice is saved. An old
    // saved "2" (the former largest step) becomes the new largest, 1.
    const textDefault = 0;
    if (prefs.text != null) prefs.text = Math.max(-1, Math.min(1, Number(prefs.text) || 0));
    const textNow = () => (prefs.text != null ? prefs.text : textDefault);
    const deviceCalm = () => {
      const m = html.getAttribute("data-motion");
      html.removeAttribute("data-motion");
      const r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (m) html.setAttribute("data-motion", m);
      return r;
    };
    const ic = (d, extra = "") =>
      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
    const TOGGLES = [
      [
        "read",
        "Easier reading",
        "More room between lines, letters and words.",
        ic('<path d="M4 6h16M4 12h11M4 18h14"/>'),
      ],
      [
        "contrast",
        "More contrast",
        "Darker text and firmer edges on cards.",
        ic(
          '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none"/>',
        ),
      ],
      [
        "links",
        "Underline links",
        "Every link underlined, so links never hide in the text.",
        ic(
          '<path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-.8.8M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l.8-.8"/><path d="M4 21.5h16"/>',
        ),
      ],
      [
        "focus",
        "Bold focus",
        "Press Tab to move around; a thick, bright outline shows where you are.",
        ic(
          '<rect x="7" y="7" width="10" height="10" rx="2"/><rect x="3" y="3" width="18" height="18" rx="4.5" stroke-width="2.6"/>',
        ),
      ],
      [
        "plain",
        "Hide extras",
        "Hides stickers, doodles, the dog and the reading line. Just the words and the work.",
        ic(
          '<path d="M14.5 3.5H6A2.5 2.5 0 0 0 3.5 6v12A2.5 2.5 0 0 0 6 20.5h12a2.5 2.5 0 0 0 2.5-2.5V9.5z"/><path d="M14.5 3.5v4a2 2 0 0 0 2 2h4M4 4l16 16"/>',
        ),
      ],
      [
        "saber",
        "Lightsaber",
        "Turns the reading line along the top into a red lightsaber. Lively motion only.",
        ic(
          '<g stroke-width="1.6"><path d="M4.3 9.7V8.3C4.3 4.4 7.6 1.3 12 1.3s7.7 3.1 7.7 7v1.4l3.1 10.4c.2.6-.2 1.1-.8 1.2-3.2.8-6.6 1.2-10 1.2s-6.8-.4-10-1.2c-.6-.1-1-.6-.8-1.2z"/><path d="M12 1.3v8.4"/><path d="M2.5 21.3L5.8 12c.6-1.6 2-2.6 3.7-2.6.9 0 1.7.2 2.5.7.8-.5 1.6-.7 2.5-.7 1.7 0 3.1 1 3.7 2.6l3.3 9.3"/><path d="M7.3 13.6c.3-1.1 1.2-1.8 2.3-1.8h.6c.6 0 1 .4 1 1v.2c0 .6-.4 1-1 1H8c-.5 0-.8-.2-.7-.4zM16.7 13.6c-.3-1.1-1.2-1.8-2.3-1.8h-.6c-.6 0-1 .4-1 1v.2c0 .6.4 1 1 1H16c.5 0 .8-.2.7-.4z" fill="currentColor" stroke-width="1"/><path d="M12 15.2l-3.6 4.4h7.2z"/><path d="M8.4 19.6l3.6 2.6 3.6-2.6M5.8 16.4l2.4 3.4M18.2 16.4l-2.4 3.4"/></g>',
        ),
      ],
    ];
    // On touch screens there's nothing to point with, so the prompt says tap.
    const HINT = window.matchMedia("(hover: none)").matches
      ? "Tap an option to see what it does."
      : "Point at an option to see what it does.";
    const figure =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><g class="dsp-fig"><circle cx="12" cy="7.1" r="1.55" fill="currentColor" stroke="none"/><path d="M7.4 8.6 12 11l4.6-2.4M12 11v3.2M12 14.2l-2.4 4M12 14.2l2.4 4"/></g></svg>';
    const btn = document.createElement("button");
    btn.className = "dsp-toggle";
    btn.type = "button";
    btn.setAttribute("aria-label", "Display settings");
    btn.setAttribute("title", "Display settings");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "dsp");
    btn.innerHTML = figure;
    ctrls.insertBefore(btn, ctrls.querySelector(".theme-toggle"));
    document.documentElement.classList.add("dsp-ready"); // its slot in the nav no longer needs holding

    // A row: a label, then a small segmented choice (radio buttons).
    const seg = (name, label, hint, opts) => `
      <div class="dsp-line" role="radiogroup" aria-label="${label}" data-hint="${hint}">
        <span class="dsp-line-label" aria-hidden="true">${label}</span>
        <div class="dsp-seg">${opts.map(([v, inner, aria]) => `<label class="dsp-opt" title="${aria}"><input type="radio" name="${name}" value="${v}" aria-label="${aria}">${inner}</label>`).join("")}</div>
      </div>`;
    const panel = document.createElement("div");
    panel.className = "dsp";
    panel.id = "dsp";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-labelledby", "dsp-title");
    panel.innerHTML = `
      <span class="dsp-grab" aria-hidden="true"></span>
      <div class="dsp-head">
        <div class="dsp-head-text">
          <h2 class="dsp-title" id="dsp-title">Make it comfortable</h2>
          <p class="dsp-sub">Change how this site looks and moves.</p>
        </div>
        <button class="dsp-reset" type="button" hidden>Reset</button>
        <button class="dsp-close" type="button" aria-label="Close">${ic('<path d="M6 6l12 12M18 6L6 18"/>', ' stroke-width="2"')}</button>
      </div>
      <div class="dsp-lines">
        ${seg("dsp-text", "Text size", "Makes every word on the site smaller or bigger, the panel too.", [
          ["-1", '<span class="dsp-a dsp-a0">A</span>', "Smaller text"],
          ["0", '<span class="dsp-a dsp-a1">A</span>', "Default text size"],
          ["1", '<span class="dsp-a dsp-a2">A</span>', "Larger text"],
        ])}
        ${seg("dsp-motion", "Motion", "", [
          [
            "lively",
            ic(
              '<path class="dsp-spark dsp-spark-a" d="M10 6.5l1.5 4.6 4.6 1.5-4.6 1.5L10 18.7l-1.5-4.6-4.6-1.5 4.6-1.5z"/><path class="dsp-spark dsp-spark-b" d="M18 3l.7 2.1 2.1.7-2.1.7L18 8.6l-.7-2.1-2.1-.7 2.1-.7z"/>',
            ) + "<span>Lively</span>",
            "Lively motion",
          ],
          [
            "calm",
            ic(
              '<ellipse cx="12" cy="18.2" rx="7.2" ry="2.6"/><ellipse cx="12" cy="12.7" rx="5" ry="2.3"/><ellipse cx="12" cy="7.9" rx="3" ry="1.8"/>',
            ) + "<span>Calm</span>",
            "Calm motion",
          ],
        ])}
        ${seg("dsp-clicks", "Click sounds", "A soft click whenever you press something on the site.", [
          ["off", "<span>Off</span>", "Click sounds off"],
          ["on", "<span>On</span>", "Click sounds on"],
        ])}
      </div>
      <div class="dsp-chips">
        ${TOGGLES.map(([k, name, hint, icon]) => `<button class="dsp-chip" type="button" aria-pressed="false" data-key="${k}" data-hint="${hint}" aria-describedby="dsp-d-${k}">${icon}<span>${name}</span><span class="sr-only" id="dsp-d-${k}">${hint}</span></button>`).join("")}
      </div>
      <p class="dsp-hint" aria-hidden="true">${HINT}</p>
      <div class="dsp-music" hidden data-hint="A quiet track for reading the work.">
        <div class="dsp-music-slot"></div>
        <div class="dsp-music-text"><span class="dsp-music-name">Background music</span><span class="dsp-music-state" aria-live="polite"></span></div>
        <input class="dsp-vol-range" type="range" min="0" max="100" step="5" aria-label="Music volume">
      </div>`;
    document.body.appendChild(panel);

    // The shared hint line: what the option under the pointer (or with
    // focus) does; back to the prompt when nothing is.
    const hintEl = panel.querySelector(".dsp-hint");
    const motionHint = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? prefs.motion
          ? "Calm: carousels, pop-ins and videos stay still until you press them."
          : "Your device asks for less motion, so the site keeps still."
        : "Lively: carousels drift, stickers pop in and videos play on their own.";
    // Pointing at Lively or Calm itself describes that choice.
    const MOTION_HINTS = {
      lively: "Lively: carousels drift, stickers pop in and videos play on their own.",
      calm: "Calm is reduced motion: carousels, pop-ins and videos keep still.",
    };
    const hintFor = (el) => {
      const opt = el && el.closest(".dsp-opt");
      const motionInput = opt && opt.querySelector('input[name="dsp-motion"]');
      if (motionInput) return MOTION_HINTS[motionInput.value];
      const host = el && el.closest("[data-hint]");
      if (!host) return HINT;
      if (host.dataset.key === "saber" && html.hasAttribute("data-plain"))
        return "Needs the reading line: Hide extras hides it.";
      if (host.dataset.key === "saber" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return "Needs Lively motion: Calm hides the reading line.";
      return host.querySelector('input[name="dsp-motion"]') ? motionHint() : host.dataset.hint;
    };
    // The line shows the prompt whenever nothing is being pointed at,
    // focused with the keyboard or just tapped. Pointing shows an option's
    // line while the pointer is on it; a tap shows it for a few seconds;
    // keyboard focus shows it while the option has focus.
    let hintTimer = 0;
    let lastTouch = false;
    const showHint = (el) => {
      clearTimeout(hintTimer);
      hintEl.textContent = hintFor(el);
    };
    const kbFocus = () => {
      const a = document.activeElement;
      if (!a || !panel.contains(a)) return null;
      try {
        return a.matches(":focus-visible") ? a : null;
      } catch (x) {
        return null;
      }
    };
    const restHint = (ms) => {
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        hintEl.textContent = hintFor(kbFocus());
      }, ms);
    };
    panel.addEventListener("pointerover", (e) => {
      if (e.pointerType === "mouse" || e.pointerType === "pen") showHint(e.target);
    });
    panel.addEventListener("pointerdown", (e) => {
      lastTouch = e.pointerType === "touch";
      if (lastTouch) {
        showHint(e.target);
        if (!e.target.closest("[data-hint]")) restHint(0);
        else restHint(3000);
      }
    });
    panel.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" || e.pointerType === "pen") restHint(120);
    });
    panel.addEventListener("focusin", () => {
      const a = kbFocus();
      if (a) showHint(a);
    });
    panel.addEventListener("focusout", () => {
      if (!lastTouch) restHint(0);
    });

    // Background music: the music button moves into the panel as a round
    // play button, with a line saying what it's doing and a volume slider.
    const music = panel.querySelector(".dsp-music");
    const sndBtn = document.querySelector(".sound-toggle");
    if (sndBtn) {
      panel.querySelector(".dsp-music-slot").appendChild(sndBtn);
      const state = panel.querySelector(".dsp-music-state");
      const range = panel.querySelector(".dsp-vol-range");
      const syncMusic = () => {
        music.hidden = sndBtn.hidden;
        const playing = sndBtn.getAttribute("aria-pressed") === "true";
        const label = sndBtn.getAttribute("aria-label") || "";
        state.textContent = playing
          ? "Playing, across pages"
          : /media plays/.test(label)
            ? "Paused while a video plays"
            : sndBtn.classList.contains("is-held")
              ? "Tap anywhere to carry on"
              : "Click to play";
        btn.classList.toggle("is-music", playing);
      };
      // The whole row plays (or pauses) the music, not just the round button;
      // the volume slider keeps to itself.
      music.addEventListener("click", (e) => {
        if (e.target.closest(".sound-toggle, .dsp-vol-range")) return;
        sndBtn.click();
      });
      new MutationObserver(syncMusic).observe(sndBtn, {
        attributes: true,
        attributeFilter: ["aria-pressed", "aria-label", "class", "hidden"],
      });
      syncMusic();
      const fill = () => range.style.setProperty("--v", range.value + "%");
      if (window.__ambientVolumeNow) range.value = String(Math.round(window.__ambientVolumeNow() * 100));
      fill();
      range.addEventListener("input", () => {
        fill();
        if (window.__ambientVolume) window.__ambientVolume(Number(range.value) / 100);
      });
    }

    const PRESSABLE =
      "a[href], button, [role='button'], summary, label, input[type='checkbox'], input[type='radio'], .project, .wk-card, .tq-card, .bcv, .ab-snap";
    // (Not on the names you can hear: their recording plays instead. On
    // desktop widths, not on the About book covers, the hero polaroids or
    // the Home testimonial cards either: there they only react to the
    // pointer; phones keep the tap. Buttons and links inside them, like a
    // video's play and sound buttons, still click.)
    const wideMq = window.matchMedia("(min-width: 641px)");
    const silent = (el) => {
      if (el.closest(".say")) return true;
      const hit = el.closest(PRESSABLE);
      return wideMq.matches && !!hit && hit.matches(".bcv, .ab-snap, .tq-card");
    };
    const clickSound = (e) => {
      if (prefs.clicks && window.siteSfx && !(e && e.target.closest && silent(e.target)))
        window.siteSfx.play("click.mp3", 0.5);
    };
    // Mouse and pen: on press, so it lands with the click. Touch: on the tap
    // itself, because iPhone and iPad Safari only allow sound to start from a
    // completed tap. Keyboard presses (Enter, Space) arrive as clicks too.
    let lastPointer = "mouse";
    document.addEventListener(
      "pointerdown",
      (e) => {
        lastPointer = e.pointerType;
        if (e.pointerType !== "touch" && e.button === 0 && e.target.closest && e.target.closest(PRESSABLE))
          clickSound(e);
      },
      true,
    );
    document.addEventListener(
      "click",
      (e) => {
        const keyboard = e.detail === 0;
        if ((keyboard || lastPointer === "touch") && e.target.closest && e.target.closest(PRESSABLE)) clickSound(e);
      },
      true,
    );
    if (prefs.clicks && window.siteSfx) window.siteSfx.load("click.mp3");
    document.addEventListener("click", (e) => {
      if (!prefs.clicks || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return; // same page
      e.preventDefault();
      setTimeout(() => {
        location.href = url.href;
      }, 130);
    });
    const resetBtn = panel.querySelector(".dsp-reset");
    const apply = () => {
      if (textNow() > 0) html.setAttribute("data-text", "1");
      else html.removeAttribute("data-text");
      if (textNow() < 0) html.setAttribute("data-text-small", "");
      else html.removeAttribute("data-text-small");
      TOGGLES.forEach(([k]) => {
        if (prefs[k]) html.setAttribute("data-" + k, "");
        else html.removeAttribute("data-" + k);
      });
      const before = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefs.motion) html.setAttribute("data-motion", prefs.motion);
      else html.removeAttribute("data-motion");
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches !== before) {
        (window.__motionHooks || []).forEach((f) => f());
        // Switching motion turns the page's entrance animations back on, and
        // they would all play again (the nav, this panel, the cards). They
        // end at once instead. Loops, scroll-linked drifts and timers (the
        // skills' countdown line) carry on as they are.
        document.getAnimations().forEach((a) => {
          const t = a.effect && a.effect.getTiming();
          if (!t || t.iterations === Infinity || a.timeline !== document.timeline || a.animationName === "vx-fill")
            return;
          try {
            a.finish();
          } catch (e) {
            /* not finishable */
          }
        });
      }
      // Reflect the state in the panel.
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      panel.querySelectorAll('input[name="dsp-text"]').forEach((r) => {
        r.checked = r.value === String(textNow());
      });
      panel.querySelectorAll('input[name="dsp-motion"]').forEach((r) => {
        r.checked = r.value === (calm ? "calm" : "lively");
      });
      panel.querySelectorAll('input[name="dsp-clicks"]').forEach((r) => {
        r.checked = r.value === (prefs.clicks ? "on" : "off");
      });
      panel
        .querySelectorAll(".dsp-chip")
        .forEach((c) => c.setAttribute("aria-pressed", String(!!prefs[c.dataset.key])));
      // The lightsaber is a style of the reading line, which Calm and Hide
      // extras both hide: off limits then (its choice is kept for later).
      const saberChip = panel.querySelector('.dsp-chip[data-key="saber"]');
      if (saberChip) {
        if (calm || prefs.plain) saberChip.setAttribute("aria-disabled", "true");
        else saberChip.removeAttribute("aria-disabled");
      }
      const custom = Object.keys(prefs).length > 0;
      btn.classList.toggle("is-custom", custom);
      resetBtn.hidden = !custom;
      save(prefs);
    };
    panel.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "dsp-text") {
        if (Number(t.value) === textDefault) delete prefs.text;
        else prefs.text = Number(t.value);
      } else if (t.name === "dsp-motion") {
        // Only remember a choice that differs from what the device asks for.
        if ((t.value === "calm") === deviceCalm()) delete prefs.motion;
        else prefs.motion = t.value;
      } else if (t.name === "dsp-clicks") {
        if (t.value === "on") {
          prefs.clicks = 1;
          if (window.siteSfx) window.siteSfx.load("click.mp3");
        } else delete prefs.clicks;
      }
      apply();
      // The motion line changes with the choice; a tap's line still fades back.
      if (t.name === "dsp-motion") {
        showHint(t);
        if (lastTouch) restHint(3000);
      }
    });
    panel.querySelectorAll(".dsp-chip").forEach((c) =>
      c.addEventListener("click", () => {
        const k = c.dataset.key;
        if (c.getAttribute("aria-disabled") === "true") {
          showHint(c);
          return;
        }
        if (prefs[k]) delete prefs[k];
        else prefs[k] = 1;
        apply();
      }),
    );
    resetBtn.addEventListener("click", () => {
      prefs = {};
      apply();
      panel.querySelector('input[name="dsp-text"]:checked').focus();
    });

    // Open under the button (a sheet from the bottom on phones); close with
    // Escape, the close button, or a click outside. Focus goes in and back.
    let spot = null; // where the panel was moved to (iPad and desktop), kept while on the page
    const keepIn = ([x, y]) => [
      Math.round(Math.min(Math.max(8, x), innerWidth - panel.offsetWidth - 8)),
      Math.round(Math.min(Math.max(8, y), innerHeight - panel.offsetHeight - 8)),
    ];
    const putAt = ([x, y]) => {
      panel.style.left = x + "px";
      panel.style.top = y + "px";
      panel.style.right = "auto";
    };
    const place = () => {
      if (spot && !window.matchMedia("(max-width: 640px)").matches) {
        spot = keepIn(spot);
        putAt(spot);
        return;
      }
      const r = btn.getBoundingClientRect();
      panel.style.top = Math.round(r.bottom + 12) + "px";
      panel.style.right = Math.max(8, Math.round(window.innerWidth - r.right - 10)) + "px";
      panel.style.left = "auto";
    };
    const open = () => {
      apply();
      showHint(null);
      panel.hidden = false;
      place();
      panel.classList.remove("is-opening");
      void panel.offsetWidth;
      panel.classList.add("is-opening");
      btn.setAttribute("aria-expanded", "true");
      panel.querySelector('input[name="dsp-text"]:checked').focus({ preventScroll: true });
    };
    const close = (back) => {
      if (panel.hidden) return;
      panel.hidden = true;
      panel.classList.remove("is-dragging", "is-settling");
      panel.style.transform = "";
      btn.setAttribute("aria-expanded", "false");
      if (back) giveBack(btn);
    };
    btn.addEventListener("click", () => (panel.hidden ? open() : close(true)));
    panel.querySelector(".dsp-close").addEventListener("click", () => close(true));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        e.preventDefault();
        close(true);
      }
    });
    // A click or tap outside closes it. On touch, only a tap does: a swipe
    // above the sheet just scrolls the page, and the sheet stays open.
    let outsideAt = null;
    document.addEventListener("pointerdown", (e) => {
      if (panel.hidden || panel.contains(e.target) || btn.contains(e.target)) {
        outsideAt = null;
        return;
      }
      if (e.pointerType === "touch") outsideAt = [e.clientX, e.clientY];
      else close(false);
    });
    document.addEventListener("pointerup", (e) => {
      if (!outsideAt) return;
      const moved = Math.hypot(e.clientX - outsideAt[0], e.clientY - outsideAt[1]);
      outsideAt = null;
      if (moved < 10) close(false);
    });
    document.addEventListener("pointercancel", () => {
      outsideAt = null;
    });
    // Phones: drag the sheet by its grab line (or heading). Down past a
    // third of its height, or a quick flick, and it closes; otherwise it
    // springs back. Upward it only gives a little.
    let drag = null;
    const sheet = () => window.matchMedia("(max-width: 640px)").matches;
    panel.addEventListener("pointerdown", (e) => {
      if (!sheet() || !e.target.closest(".dsp-grab, .dsp-head") || e.target.closest("button")) return;
      drag = {
        y: e.clientY,
        t: performance.now(),
        dy: 0,
        id: e.pointerId,
        lastY: e.clientY,
        lastT: performance.now(),
        v: 0,
      };
      panel.classList.remove("is-settling");
      panel.classList.add("is-dragging");
      try {
        panel.setPointerCapture(e.pointerId);
      } catch (err) {
        /* not capturable */
      }
    });
    panel.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      drag.v = (e.clientY - drag.lastY) / Math.max(1, now - drag.lastT);
      drag.lastY = e.clientY;
      drag.lastT = now;
      const raw = e.clientY - drag.y;
      drag.dy = raw > 0 ? raw : -Math.sqrt(-raw) * 2.2; // resists going up
      panel.style.transform = `translateY(${drag.dy.toFixed(1)}px)`;
    });
    const endDrag = (e) => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const { dy, v } = drag;
      drag = null;
      panel.classList.remove("is-dragging");
      panel.classList.add("is-settling");
      if (dy > panel.offsetHeight / 3 || (v > 0.5 && dy > 24)) {
        panel.style.transform = "translateY(100%)";
        const done = () => {
          panel.removeEventListener("transitionend", done);
          close(true);
        };
        panel.addEventListener("transitionend", done);
        setTimeout(done, 400);
      } else {
        panel.style.transform = "";
        setTimeout(() => panel.classList.remove("is-settling"), 300);
      }
    };
    panel.addEventListener("pointerup", endDrag);
    panel.addEventListener("pointercancel", endDrag);
    // iPad and desktop: hold the grab line and the panel moves with the
    // pointer, kept on screen. It stays there until the page is left.
    let moving = null;
    panel.addEventListener("pointerdown", (e) => {
      if (sheet() || e.button !== 0 || !e.target.closest(".dsp-grab")) return;
      e.preventDefault();
      const r = panel.getBoundingClientRect();
      moving = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
      html.classList.add("dsp-moving");
      try {
        panel.setPointerCapture(e.pointerId);
      } catch (err) {
        /* not capturable */
      }
    });
    panel.addEventListener("pointermove", (e) => {
      if (!moving || e.pointerId !== moving.id) return;
      spot = keepIn([e.clientX - moving.dx, e.clientY - moving.dy]);
      putAt(spot);
    });
    const endMove = (e) => {
      if (!moving || e.pointerId !== moving.id) return;
      moving = null;
      html.classList.remove("dsp-moving");
    };
    panel.addEventListener("pointerup", endMove);
    panel.addEventListener("pointercancel", endMove);
    window.addEventListener("resize", () => {
      if (!panel.hidden) place();
    });
    let touchY = 0;
    panel.addEventListener(
      "touchstart",
      (e) => {
        touchY = e.touches[0].clientY;
      },
      { passive: true },
    );
    panel.addEventListener(
      "touchmove",
      (e) => {
        if (e.target.closest(".dsp-vol-range")) return; // the volume slider drags sideways
        const dy = e.touches[0].clientY - touchY;
        const canScroll = panel.scrollHeight > panel.clientHeight + 1;
        const atTop = panel.scrollTop <= 0,
          atEnd = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1;
        if (!canScroll || (dy > 0 && atTop) || (dy < 0 && atEnd)) e.preventDefault();
      },
      { passive: false },
    );
    panel.addEventListener(
      "wheel",
      (e) => {
        const canScroll = panel.scrollHeight > panel.clientHeight + 1;
        if (!canScroll) e.preventDefault();
      },
      { passive: false },
    );
    apply();
  }

  // 25c) Home's closing chapter: the "Now at" badge drifts against the
  //      scroll as the section passes, a gentle parallax. Calm: still.
  const nextBadge = document.querySelector("[data-next-badge]");
  if (nextBadge) {
    let nbQueued = false;
    const nbDraw = () => {
      nbQueued = false;
      if (reduce.matches) {
        nextBadge.style.translate = "";
        return;
      }
      const r = nextBadge.parentElement.getBoundingClientRect(),
        vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const off = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      nextBadge.style.translate = `${(off * -18).toFixed(1)}px ${(off * 46).toFixed(1)}px`;
    };
    const nbQueue = () => {
      if (!nbQueued) {
        nbQueued = true;
        requestAnimationFrame(nbDraw);
      }
    };
    window.addEventListener("scroll", nbQueue, { passive: true });
    window.addEventListener("resize", nbQueue);
    nbDraw();
  }

  // 26) Scroll line and hero depth (Home, Works, About and the case studies).
  //     A thin line along the top of the window fills as you read down the
  //     page. Leaving the top of Home, the hero stickers float up at their
  //     own speeds and turn; on About (1024px and up) the snapshots do the
  //     same, each at its own speed, so they lead and the words follow. The
  //     hero words stay put. Reduced motion (or Calm): no line, and the hero
  //     holds still.
  if (document.querySelector(".hero.hc, .wk-hero, .ab-table, main.cs")) {
    const line = document.createElement("div");
    line.className = "scroll-line";
    line.setAttribute("aria-hidden", "true");
    // A lightsaber (Vader's: D-ring, black grip bands, the clamp with its
    // control box, a flared emitter): the hilt waits at the left edge and
    // the blade fills out of its emitter as you read down the page.
    line.innerHTML = `<svg class="sb-hilt" viewBox="0 0 96 16"><defs><linearGradient id="sbChrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#dfe3e7"/><stop offset=".55" stop-color="#8b9299"/><stop offset=".78" stop-color="#c9ced3"/><stop offset="1" stop-color="#565c63"/></linearGradient><linearGradient id="sbSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa0a7"/><stop offset=".5" stop-color="#4a4f55"/><stop offset="1" stop-color="#23262a"/></linearGradient><linearGradient id="sbBlack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55595f"/><stop offset=".35" stop-color="#1c1e21"/><stop offset="1" stop-color="#08090a"/></linearGradient></defs><circle cx="2.4" cy="8" r="1.9" fill="none" stroke="#7d838a" stroke-width=".9"/><g stroke="rgba(0,0,0,.35)" stroke-width=".35"><rect x="3.8" y="3.6" width="7" height="8.8" rx="1" fill="url(#sbChrome)"/><rect x="10.8" y="4.1" width="29" height="7.8" fill="url(#sbChrome)"/><g fill="url(#sbBlack)"><rect x="12.6" y="3.4" width="2.3" height="9.2" rx=".5"/><rect x="16.6" y="3.4" width="2.3" height="9.2" rx=".5"/><rect x="20.6" y="3.4" width="2.3" height="9.2" rx=".5"/><rect x="24.6" y="3.4" width="2.3" height="9.2" rx=".5"/><rect x="28.6" y="3.4" width="2.3" height="9.2" rx=".5"/><rect x="32.6" y="3.4" width="2.3" height="9.2" rx=".5"/><rect x="36.6" y="3.4" width="2.3" height="9.2" rx=".5"/></g><rect x="39.8" y="3.3" width="18" height="9.4" rx=".6" fill="url(#sbChrome)"/><rect x="43" y="1" width="11.6" height="3.4" rx=".7" fill="url(#sbBlack)"/><rect x="45" y="12.6" width="8" height="1.6" rx=".5" fill="url(#sbSteel)"/><rect x="57.8" y="5" width="3" height="6" fill="url(#sbSteel)"/><path d="M60.8 4.2h3l1-1.4h15.4l2.6 -.8v12l-2.6-.8H64.8l-1-1.4h-3z" fill="url(#sbChrome)"/><rect x="82.6" y="2.6" width="1.8" height="10.8" rx=".4" fill="url(#sbBlack)"/></g><rect x="44.6" y="1.8" width="2.6" height="1.6" rx=".4" fill="#e0453a"/><circle cx="49.6" cy="2.6" r=".75" fill="#d7dade"/><circle cx="52.4" cy="2.6" r=".75" fill="#d7dade"/><path d="M41.8 3.6v8.8M55.8 3.6v8.8" stroke="rgba(0,0,0,.28)" stroke-width=".45"/><path d="M66.5 3.4v9.2M69.5 3.4v9.2M77.5 3.2v9.6" stroke="rgba(0,0,0,.35)" stroke-width=".5"/><path d="M64.8 3.6h15.4" stroke="rgba(255,255,255,.75)" stroke-width=".45"/><path d="M5.8 3.8v8.4M8.6 3.8v8.4" stroke="rgba(0,0,0,.28)" stroke-width=".5"/></svg><span class="sb-track"><span class="sb-blade"></span></span>`;
    const blade = line.querySelector(".sb-blade");
    // The ignition sound is fetched early (when the settings button is
    // reached, or once the page settles if the saber is already on), so it
    // plays the moment the saber lights instead of after a download.
    const SABER = "lightsaber.mp3";
    const ignite_ = () => {
      sfx.load(SABER).then(() => {
        if (line.classList.contains("is-saber")) sfx.play(SABER, 0.6);
      });
    };
    const dspBtn = document.querySelector(".dsp-toggle");
    if (dspBtn)
      ["pointerenter", "pointerdown", "focus"].forEach((ev) =>
        dspBtn.addEventListener(ev, () => sfx.load(SABER), { once: true }),
      );
    if (document.documentElement.hasAttribute("data-saber"))
      (window.requestIdleCallback || setTimeout)(() => sfx.load(SABER));
    // Pressing the hilt plays it again.
    line.querySelector(".sb-hilt").addEventListener("click", ignite_);
    // A plain line by default; "Lightsaber" in the display settings lights
    // the saber (html[data-saber]), with its ignition sound
    // (sound-effects/lightsaber.mp3) as it lights, not on page load.
    const syncSaber = (ignite) => {
      const on = document.documentElement.hasAttribute("data-saber");
      if (on === line.classList.contains("is-saber")) return;
      line.classList.toggle("is-saber", on);
      if (on && ignite) ignite_();
    };
    syncSaber(false);
    // (Redrawn on a switch: the stub is longer with the saber on. It shows
    // straight away and stays a good 5 seconds before it rests; switching
    // back to the plain line rests at the usual pace.)
    new MutationObserver(() => {
      syncSaber(true);
      queue();
      wake(line.classList.contains("is-saber") ? 5000 : 1500);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-saber"] });
    document.body.appendChild(line);
    // The saber's light on the page: a red wash under the lit part of the
    // blade that the content scrolls through. Its own layer on <body>, so
    // its blend reaches the page (inside the line it would only blend with
    // the line). Only with the saber on; it rests and wakes with the line.
    const spill = document.createElement("div");
    spill.className = "sb-spill";
    spill.setAttribute("aria-hidden", "true");
    document.body.appendChild(spill);
    const heroStickers = Array.from(document.querySelectorAll(".hero.hc .hs"));
    const pile = document.querySelector(".ab-pile");
    const wideDepth = window.matchMedia("(min-width: 1024px)");
    const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
    let queued = false;
    // Where the page is scrolled to, wherever it scrolls: in its own frame
    // while the chat sits beside it, at the pinned offset while the chat
    // covers it, otherwise the window. Reading the window alone, opening
    // the chat sent the line back to nothing and jolted the stickers.
    const readScroll = () => {
      const vh = window.innerHeight;
      if (inShellScroll())
        return { y: shellScroll.scrollTop, max: shellScroll.scrollHeight - shellScroll.clientHeight };
      if (document.body.style.position === "fixed")
        return { y: -parseFloat(document.body.style.top) || 0, max: document.body.scrollHeight - vh };
      return { y: window.scrollY, max: document.documentElement.scrollHeight - vh };
    };
    const draw = () => {
      queued = false;
      const vh = window.innerHeight;
      const { y, max } = readScroll();
      const still = reduce.matches;
      line.hidden = still;
      const fill = clampN(max > 0 ? y / max : 0, 0, 1);
      // With the saber on, the blade is never quite empty: a short lit stub
      // out of the emitter (longer on phones, where the screen's rounded
      // corner sits close by). The plain line starts empty.
      const stub = line.classList.contains("is-saber") ? 24 + (window.innerWidth <= 640 ? 12 : 0) : 0;
      const shown = Math.max(fill, Math.min(1, stub / (blade.offsetWidth || 1)));
      blade.style.transform = `translateX(${((shown - 1) * 100).toFixed(2)}%)`;
      blade.style.setProperty("--sb-power", fill.toFixed(3)); // the dark theme's bloom grows with the blade
      const lit = line.classList.contains("is-saber") && !still;
      spill.hidden = !lit;
      if (lit) {
        const lr = line.getBoundingClientRect(),
          br = blade.getBoundingClientRect();
        spill.style.transform = `scaleX(${clampN((br.right - lr.left) / (lr.width || 1), 0, 1).toFixed(4)})`;
        spill.style.setProperty("--sb-p", (0.25 + fill * 0.75).toFixed(3));
      }
      line.classList.toggle("is-lit", fill > 0.002);
      if (y > vh * 1.4 && !still) return; // the hero is long gone
      heroStickers.forEach((el, i) => {
        const depth = 0.5 + (i % 3) * 0.25,
          turn = (i % 2 ? 1 : -1) * (0.06 + (i % 3) * 0.03);
        el.style.translate = still ? "" : `0 ${(-y * depth).toFixed(1)}px`;
        el.style.rotate = still ? "" : `calc(var(--hr, 0deg) + ${(y * turn).toFixed(2)}deg)`; // on top of its own tilt
      });
      if (pile) {
        const on = !still && wideDepth.matches;
        pile.querySelectorAll(".ab-snap:not(.is-spare):not(.is-copy)").forEach((el, i) => {
          el.style.translate = on ? `0 ${(-y * (0.45 + ((i * 37) % 5) * 0.12)).toFixed(1)}px` : "";
        });
      }
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(draw);
      }
    };
    // It shows while the page moves and fades away a moment after it stops.
    // The plain line stays put at the very top of the page (where it is
    // empty anyway); the saber fades there too.
    let idleTimer = 0;
    const wake = (stay = 1500) => {
      line.classList.remove("is-idle");
      spill.classList.remove("is-idle");
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (readScroll().y > 4 || line.classList.contains("is-saber")) {
          line.classList.add("is-idle");
          spill.classList.add("is-idle");
        }
      }, stay);
    };
    const onScroll = () => {
      queue();
      wake();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    if (shellScroll) shellScroll.addEventListener("scroll", onScroll, { passive: true });
    wake();
    window.addEventListener("resize", queue);
    if (reduce.addEventListener) reduce.addEventListener("change", queue);
    draw();
  }
})();

/* Pause loops while they're off screen (CSS .is-away): the About footer's
   leaves and the "Currently" dot. Nothing visible changes; the browser just stops
   drawing frames for them while you're elsewhere on the page. */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (list) => list.forEach((e) => e.target.classList.toggle("is-away", !e.isIntersecting)),
    { rootMargin: "100px 0px" },
  );
  document.querySelectorAll(".next-ch, .px-land, .px-clouds").forEach((el) => {
    el.classList.add("is-away");
    io.observe(el);
  });
})();

/* The bounce past the page's ends (pulling past the top or bottom on a Mac
   trackpad or an iPhone) shows the root's background colour. Near the
   bottom it takes the footer's colour (black by day, blue at night), so
   stretching past the footer shows more footer; near the top it stays the
   page colour. The footer's own computed colour is used, so the theme and
   contrast settings carry over. Pages too short to scroll keep the page
   colour, as their top is always in view. While the chat panel is open the
   page is a card on the panel's grey, so the stretch shows that grey. */
(() => {
  const foot = document.querySelector(".site-footer");
  if (!foot) return;
  const root = document.documentElement;
  const frame = document.querySelector(".app-row");
  let mode = null;
  const paint = (force) => {
    const max = root.scrollHeight - innerHeight;
    const y = scrollY;
    // Safari reports the bounce itself (below 0 or past the end).
    const open = !!frame && document.body.classList.contains("ask-open");
    const next = open ? "panel" : max > 0 && (y > max || (y >= 0 && y > max / 2)) ? "foot" : "page";
    if (next === mode && !force) return;
    mode = next;
    const colour =
      mode === "panel"
        ? getComputedStyle(frame).backgroundColor
        : mode === "foot"
          ? getComputedStyle(foot).backgroundColor
          : "";
    // The body too: iPad and iPhone Safari can take the bounce's colour
    // from it rather than the root. The page itself never shows it (the
    // whole site sits in .app-row, which has its own background).
    root.style.backgroundColor = colour;
    document.body.style.backgroundColor = colour;
  };
  // Once a frame, with the other scroll work, so it never forces a layout.
  let queued = false;
  addEventListener(
    "scroll",
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        paint(false);
      });
    },
    { passive: true },
  );
  addEventListener("resize", () => paint(true), { passive: true });
  // A theme or contrast change repaints with the footer's new colour.
  new MutationObserver(() => paint(true)).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "data-contrast"],
  });
  // Opening or closing the chat panel.
  new MutationObserver(() => paint(true)).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  paint(true);
})();

/* Pictures marked loading="lazy" are asked for about a screen and a half
   before they scroll into view. Safari waits until a picture is nearly on
   screen, so on iPhone they appeared late, one by one, as you scrolled;
   other browsers already start well ahead. Pictures in a row that scrolls
   sideways (the book shelf, card rows) all load together when the row comes
   near, as they slide into view by themselves rather than with the page. */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const LAZY = 'img[loading="lazy"]';
  const eager = (img) => {
    img.loading = "eager";
  };
  // The nearest box that clips the picture sideways (a scrolling row).
  const rowOf = (img) => {
    for (let el = img.parentElement; el && el !== document.body; el = el.parentElement) {
      const ox = getComputedStyle(el).overflowX;
      if (ox !== "visible" && ox !== "clip" && el.scrollWidth > el.clientWidth + 2) return el;
    }
    return null;
  };
  const io = new IntersectionObserver(
    (list) =>
      list.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (e.target.tagName === "IMG") eager(e.target);
        else e.target.querySelectorAll(LAZY).forEach(eager);
      }),
    { rootMargin: "150% 0px 150% 0px" },
  );
  const rows = new Set();
  const watch = (imgs) =>
    imgs.forEach((img) => {
      const row = rowOf(img);
      if (!row) io.observe(img);
      else if (!rows.has(row)) {
        rows.add(row);
        io.observe(row);
      }
    });
  const start = () => {
    watch(document.querySelectorAll(LAZY));
    // pictures the page adds later (cards, galleries) too
    new MutationObserver((muts) =>
      muts.forEach((m) =>
        m.addedNodes.forEach((n) => {
          if (n.nodeType !== 1) return;
          watch(n.matches(LAZY) ? [n] : n.querySelectorAll(LAZY));
        }),
      ),
    ).observe(document.body, { childList: true, subtree: true });
  };
  // after the first screen has drawn, so it doesn't slow the start
  if (document.readyState === "complete") setTimeout(start, 200);
  else addEventListener("load", () => setTimeout(start, 200), { once: true });
})();

// Home: the bloom at the foot of the page (css/home-layout.css .pg-bloom)
// waits until the visitor reaches the footer, then seeps in and starts its
// wave; it pauses while out of view. The footer is pinned under the page
// (sticky), so it always counts as on screen; the bloom ends where the page
// ends, so the footer starts to show once the whole bloom is in view.
// Without IntersectionObserver it is simply shown.
(() => {
  const bloom = document.querySelector(".pg-bloom");
  if (!bloom) return;
  if (!("IntersectionObserver" in window)) {
    bloom.classList.add("is-on");
    return;
  }
  const reach = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.intersectionRatio >= 0.97)) return;
      bloom.classList.add("is-on");
      reach.disconnect();
    },
    { threshold: [0.97, 1] },
  );
  reach.observe(bloom);
  new IntersectionObserver((entries) => {
    entries.forEach((e) => bloom.classList.toggle("is-away", !e.isIntersecting));
  }).observe(bloom);
})();
