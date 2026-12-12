/* Nav, trial layout: on phones a menu button in the nav opens a full-screen
   menu: the display settings and theme buttons beside its close button (where
   they sit in the nav), the pages as large numbered links, and a Talk to my
   Work card. It uses the site's own controls underneath: the nav's theme
   button, the display settings (.dsp-toggle, opened on top of the menu) and
   the chat (#askAiTrigger or any [data-ask-trigger]). Escape or the close
   button shuts it, and focus goes back to the menu button.
   Styles: css/nav-menu.css. */
(() => {
  const ctrls = document.querySelector(".nav-ctrls");
  if (!ctrls) return;
  const html = document.documentElement;

  const ICON = {
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>',
    theme:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="sun-core" cx="12" cy="12" r="4.2"/><path class="sun-rays" d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5.07 5.07l1.7 1.7M17.23 17.23l1.7 1.7M5.07 18.93l1.7-1.7M17.23 6.77l1.7-1.7"/><path class="moon" d="M20.2 14.1A8.6 8.6 0 0 1 9.9 3.8a8.6 8.6 0 1 0 10.3 10.3z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    // The close button starts as the menu button's three lines and turns
    // them into a cross as the menu opens (css/nav-menu.css).
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path class="mm-l1" d="M4 7h16"/><path class="mm-l2" d="M4 12h16"/><path class="mm-l3" d="M4 17h16"/></svg>',
    spark:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.6c.7 0 1.2.5 1.4 1.2 1.1 4.4 3.6 6.9 8 8 .7.2 1.2.7 1.2 1.2s-.5 1-1.2 1.2c-4.4 1.1-6.9 3.6-8 8-.2.7-.7 1.2-1.4 1.2s-1.2-.5-1.4-1.2c-1.1-4.4-3.6-6.9-8-8C1.9 13 1.4 12.5 1.4 12s.5-1 1.2-1.2c4.4-1.1 6.9-3.6 8-8 .2-.7.7-1.2 1.4-1.2z"/></svg>',
    a11y: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="7.1" r="1.55" fill="currentColor" stroke="none"/><path d="M7.4 8.6 12 11l4.6-2.4M12 11v3.2M12 14.2l-2.4 4M12 14.2l2.4 4"/></svg>',
  };
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // Talk to my Work, as a card: the whole card is one button that opens the
  // chat, an AI version of Pallav, with a quiet "Talk to me" at its foot.
  const CARD = `<div class="mm-cards" style="--i:3"><button class="mm-card mm-ai" type="button">
      <span class="mm-ai-head"><span class="mm-ic" aria-hidden="true">${ICON.spark}</span><span class="mm-ai-txt"><b>Talk to my Work</b><span>An AI version of me</span></span><span class="mm-ai-go" aria-hidden="true">${ICON.chev}</span></span>
      <span class="mm-ai-desc">It knows my projects, how I work and where I've worked. Ask it what you'd ask me in a first call.</span>
    </button></div>`;

  // The pages, from the nav itself, with the one you're on marked.
  const path = location.pathname.replace(/\/index\.html$/, "/");
  const pages = [
    ["/", "Home"],
    ...[...document.querySelectorAll(".nav-links > li:not(.nav-ctrls) a")].map((a) => [
      a.getAttribute("href"),
      a.textContent.trim(),
    ]),
  ];
  const here = (href) =>
    href === "/" ? path === "/" : path === href || path.startsWith(href.endsWith("/") ? href : href + "/");
  const hasChat = !!document.getElementById("askPanel");

  // The menu button, after the theme button.
  const burger = document.createElement("button");
  burger.className = "nav-burger";
  burger.type = "button";
  burger.setAttribute("aria-label", "Menu");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-controls", "siteMenu");
  burger.innerHTML = ICON.menu;
  ctrls.append(burger);

  const menu = document.createElement("div");
  menu.className = "mm";
  menu.id = "siteMenu";
  menu.hidden = true;
  menu.setAttribute("role", "dialog");
  menu.setAttribute("aria-modal", "true");
  menu.setAttribute("aria-label", "Menu");
  menu.innerHTML = `
    <div class="mm-top">
      <a class="nav-home nav-mark" href="/" aria-label="pallav, home">pallav<span class="nav-dot" aria-hidden="true">.</span></a>
      <div class="mm-ctrls">
        <button class="mm-a11y mm-ic-btn" type="button" aria-label="Display settings">${ICON.a11y}</button>
        <button class="mm-theme mm-ic-btn" type="button">${ICON.theme}</button>
        <button class="mm-close" type="button" aria-label="Close menu">${ICON.close}</button>
      </div>
    </div>
    <nav class="mm-nav" aria-label="Pages"><ol>${pages
      .map(
        ([href, label], i) =>
          `<li style="--i:${i}"><a href="${esc(href)}"${here(href) ? ' aria-current="page"' : ""}><span class="mm-n" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><span class="mm-t">${esc(label)}</span></a></li>`,
      )
      .join("")}</ol></nav>
    ${hasChat ? CARD : ""}`;
  document.body.append(menu);

  // The theme button: it presses the nav's own theme button (hidden under
  // the menu, in the same spot), so the switch plays its usual circle from
  // there. Its label follows the theme however it changes.
  const themeBtn = menu.querySelector(".mm-theme");
  const syncTheme = () => {
    const dark = html.getAttribute("data-theme") === "dark";
    themeBtn.setAttribute("aria-pressed", String(dark));
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  };
  syncTheme();
  new MutationObserver(syncTheme).observe(html, { attributes: true, attributeFilter: ["data-theme"] });
  themeBtn.addEventListener("click", () => {
    const nav = document.querySelector(".site-header .theme-toggle");
    if (nav) nav.click();
    else if (window.__setTheme) window.__setTheme(html.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  // Focus the script moves after a tap or click shows no ring (Safari would
  // draw one); after a key press it does.
  let byKey = false;
  addEventListener("keydown", () => (byKey = true), true);
  addEventListener("pointerdown", () => (byKey = false), true);
  const focusTo = (el) => {
    if (!el) return;
    if (!byKey) {
      el.classList.add("is-quiet");
      el.addEventListener("blur", () => el.classList.remove("is-quiet"), { once: true });
    }
    el.focus({ preventScroll: true });
  };

  // Opening and closing. Everything else on the page is inert while it's open.
  let open = false;
  const others = () => [...document.body.children].filter((el) => el !== menu && el.tagName !== "SCRIPT");
  const still = () =>
    html.getAttribute("data-motion") === "calm" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = () => {
    if (open) return;
    open = true;
    menu.classList.remove("is-closing");
    menu.hidden = false;
    // The top row as tall as the nav is to the middle of the wordmark, twice.
    const m = document.querySelector(".site-header .nav-mark");
    if (m) {
      const r = m.getBoundingClientRect();
      menu.style.setProperty("--mm-top", `${Math.round((r.top + r.height / 2) * 2)}px`);
    }
    html.classList.add("mm-lock");
    others().forEach((el) => (el.inert = true));
    burger.setAttribute("aria-expanded", "true");
    void menu.offsetWidth;
    menu.classList.add("is-open");
    focusTo(menu.querySelector(".mm-close"));
  };
  const hide = (returnFocus = true) => {
    if (!open) return;
    open = false;
    menu.classList.add("is-closing"); // the parts stay put while it rolls up
    menu.classList.remove("is-open");
    html.classList.remove("mm-lock");
    others().forEach((el) => (el.inert = false));
    burger.setAttribute("aria-expanded", "false");
    setTimeout(
      () => {
        if (open) return;
        menu.hidden = true;
        menu.classList.remove("is-closing");
      },
      still() ? 200 : 280,
    );
    if (returnFocus) focusTo(burger);
  };
  burger.addEventListener("click", show);
  menu.querySelector(".mm-close").addEventListener("click", () => hide());
  document.addEventListener("keydown", (e) => {
    if (open && e.key === "Escape" && !dspOver) hide(); // with the settings open, Escape closes those first
  });
  // Focus stays inside the menu.
  menu.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const f = [...menu.querySelectorAll("a[href], button:not([disabled])")].filter(
      (el) => el.tabIndex !== -1 && el.offsetParent,
    );
    const first = f[0],
      last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  // A link to the page you're on just closes the menu.
  menu.querySelectorAll(".mm-nav a, .mm-top a").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (a.getAttribute("href") === path || (a.getAttribute("href") === "/" && path === "/")) {
        e.preventDefault();
        hide();
      }
    }),
  );
  // The card opens the chat once the menu has closed.
  menu.querySelector(".mm-ai")?.addEventListener("click", () => {
    hide(false);
    const t = document.querySelector("#askAiTrigger, [data-ask-trigger]");
    if (t) setTimeout(() => t.click(), still() ? 0 : 160);
  });
  // The display settings open on top of the menu, which stays open
  // underneath: the sheet is lifted above it and made usable, and the menu
  // takes no taps while it's up (a tap on it closes the sheet, as anywhere
  // outside). When the sheet closes, focus comes back to Accessibility.
  const a11y = menu.querySelector(".mm-a11y");
  let dspOver = false;
  a11y.addEventListener("click", () => {
    const btn = document.querySelector(".dsp-toggle");
    const dsp = document.getElementById("dsp");
    if (!btn || !dsp) return;
    dspOver = true;
    dsp.inert = false;
    html.classList.add("mm-dsp");
    btn.click();
    const done = new MutationObserver(() => {
      if (!dsp.hidden) return;
      done.disconnect();
      dspOver = false;
      if (open) dsp.inert = true;
      // A tap outside closes the sheet as the finger lifts; the menu takes
      // taps (and focus) again only after that tap's click has gone by.
      setTimeout(() => {
        html.classList.remove("mm-dsp");
        if (open) focusTo(a11y);
      }, 120);
    });
    done.observe(dsp, { attributes: true, attributeFilter: ["hidden"] });
  });
  // Wider than a phone: the menu isn't needed.
  window.matchMedia("(min-width: 641px)").addEventListener("change", (e) => {
    if (e.matches) hide(false);
  });
})();
