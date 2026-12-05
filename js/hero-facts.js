/* Home hero: the three facts as a still row, each a coloured tile, the
   fact and a line under it. Phones get an endless ticker strip of the same
   facts instead. Built from the facts in index.html (.hc-facts), which stay
   as the fallback without scripts. Styles: css/hero-facts.css (.fl-ix). */
(() => {
  const view = document.querySelector(".hc-facts-view");
  if (!view) return;
  const src = [...view.querySelectorAll(".hc-facts:not(.hc-facts-copy) .hc-fact")];
  const STK = [
    ["#c3cff9", "#1b1b39", -6],
    ["#cfe7b0", "#215452", 7],
    ["#fbd0e4", "#7a1f4f", -8],
  ];
  // The facts, each with its tile colours.
  const F = src.map((li, i) => ({
    icon: li.querySelector(".hc-fact-ic").innerHTML,
    titleHtml: li.querySelector("b").innerHTML.trim(),
    sub: li.querySelector(".hc-fact-txt span").textContent.trim(),
    bg: STK[i][0],
    ink: STK[i][1],
    tilt: STK[i][2],
    i,
  }));
  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const sticker = (f, cls = "") =>
    `<span class="fl-stk ${cls}" style="--bg:${f.bg};--ink:${f.ink};--tilt:${f.tilt}deg" aria-hidden="true">${f.icon}</span>`;

  const row = () => {
    const run = F.map(
      (f) =>
        `<li>${sticker(f, "is-sm")}<b>${f.titleHtml}</b><span>${esc(f.sub)}</span></li><li class="fl-star" aria-hidden="true">✦</li>`,
    ).join("");
    return `<div class="fl fl-ix">
        <ul class="fl-row">${F.map(
          (f, i) =>
            `<li style="--i:${i}">${sticker(f, "is-tile")}<span class="fl-txt"><b>${f.titleHtml}</b><span>${esc(f.sub)}</span></span></li>`,
        ).join("")}</ul>
        <div class="fl-ticker"><ul class="fl-run">${run}</ul><ul class="fl-run" aria-hidden="true">${run}</ul></div>
      </div>`;
  };
  const host = document.createElement("div");
  host.className = "fl-host";
  view.after(host);
  document.documentElement.classList.add("has-hero-facts");
  host.innerHTML = row();
  requestAnimationFrame(() => host.firstElementChild.classList.add("is-in"));
})();
