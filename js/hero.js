/* Hero: one entrance after the loading screen, and the chat box turning
   through example questions as hints. Clicking the box only opens or
   closes the Talk to my Work chat (script.js); it never asks anything itself. */
(() => {
  const hc = document.querySelector(".hc");
  if (!hc) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // The words rise as the hello screen starts to lift.
  const raf2 = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));
  const enter = () => raf2(() => hc.classList.add("is-in"));
  if (document.documentElement.classList.contains("is-preloading"))
    document.addEventListener("preloader:leaving", enter, { once: true });
  else enter();

  // Example questions turning in the box (hints only).
  const ask = hc.querySelector(".hc-ask");
  const qBox = hc.querySelector(".hc-q");
  // What hiring people actually ask (different from the chat's own
  // suggestions).
  let QS = [
    "What impact did your work have?",
    "Have you led design on a team?",
    "How do you work with engineers?",
    "When could you start?",
  ];
  // The Lumos easter egg (lumos.js) gets one turn in five, after the four
  // questions, so anyone who watches the box for a little while still sees
  // it (it had every other turn, which was too often). Not where there is no
  // keyboard to type it with. With motion reduced or in Calm the box holds
  // still on one question, and the spell is off, so the hint never shows.
  if (!window.matchMedia("(hover: none), (pointer: coarse), (max-width: 640px)").matches)
    QS = [...QS, "Psst: Try typing lumos"];
  if (!ask || !qBox) return;
  let qi = 0;
  let cur = qBox.firstElementChild;
  cur.textContent = QS[0];
  // While Lumos is lit (html.is-lumos), the box skips the lumos hint.
  const SPELL = "Psst: Try typing lumos";
  const lit = () => document.documentElement.classList.contains("is-lumos");
  const turn = () => {
    qi = (qi + 1) % QS.length;
    if (lit() && QS[qi] === SPELL) qi = (qi + 1) % QS.length;
    const next = document.createElement("span");
    next.className = "is-next";
    next.textContent = QS[qi];
    qBox.append(next);
    void next.offsetWidth;
    cur.classList.add("is-out");
    next.classList.remove("is-next");
    const old = cur;
    setTimeout(() => old.remove(), 500);
    cur = next;
  };
  setInterval(() => {
    if (document.hidden || reduce.matches || ask.matches(":hover, :focus-visible")) return;
    turn();
  }, 3000);
  // Lumos cast with the hint showing: move straight on to a question.
  new MutationObserver(() => {
    if (lit() && cur.textContent === SPELL) turn();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  // Calm switched on with the hint showing: back to the first question.
  reduce.addEventListener("change", () => {
    if (!reduce.matches) return;
    qi = 0;
    qBox.querySelectorAll("span").forEach((el) => {
      if (el !== cur) el.remove();
    });
    cur.classList.remove("is-out", "is-next");
    cur.textContent = QS[0];
  });
})();

/* Smaller screens: the description below the title takes the title's width
   (its longest line), so the two read as one block. hero.css uses
   --hc-title-w only below 821px; wider screens keep the narrower lede. */
(() => {
  const hc = document.querySelector(".hc");
  const lines = hc ? Array.from(hc.querySelectorAll(".hc-title .hc-line")) : [];
  if (!lines.length) return;
  const fit = () => hc.style.setProperty("--hc-title-w", Math.max(...lines.map((l) => l.offsetWidth)) + "px");
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(hc.querySelector(".hc-title"));
  else addEventListener("resize", fit);
})();

/* The hero's looping animations (the Ask ring turning, the colour wash
   drifting, the nudging arrow) pause while the hero is off screen. The
   ring animates a CSS variable, which Safari repaints on the main thread
   every frame; left running, it slowed the footer leaves on iPad. */
(() => {
  const hc = document.querySelector(".hc");
  if (!hc || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e]) => hc.classList.toggle("is-away", !e.isIntersecting)).observe(hc);
})();
