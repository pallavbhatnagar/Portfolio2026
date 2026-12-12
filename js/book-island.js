/* "Book a call" as an island (css/book-island.css), with its own booking
   interface on Cal.com's public API (no server, no keys):
     1. pick a meeting (the event types on the Cal.com account),
     2. pick a day and a time (open slots, shown in the visitor's own time
        zone),
     3. name, email and a note, then Confirm, which books it on Cal.com
        (Cal.com sends the invites and the video link),
     4. a done screen.
   The island grows out of the button and shrinks back into it. Esc, the
   close button or the backdrop close it; focus moves in and back.
   Cmd/Ctrl-click still opens Cal.com in a new tab, and every step keeps an
   "Open in Cal.com" way out. Reduced motion or Calm: it fades in place.
   Phones: an action sheet instead. It runs the width of the screen, sits on
   the bottom edge (rounded only on top), rises out of it and sinks back,
   and its grab line or top bar can be dragged down to dismiss it. */
(() => {
  const links = Array.from(document.querySelectorAll('a.btn[href^="https://cal.com/"]'));
  if (!links.length) return;
  const root = document.documentElement;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.dataset.motion === "calm";
  const base = links[0].href.split("?")[0];
  const USER = base.split("/").filter(Boolean).pop();
  const API = "https://api.cal.com/v2";
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const tzId =
    {
      "Asia/Calcutta": "Asia/Kolkata",
      "Asia/Saigon": "Asia/Ho_Chi_Minh",
      "Asia/Katmandu": "Asia/Kathmandu",
      "Europe/Kiev": "Europe/Kyiv",
    }[tz] || tz;
  const tzName = tzId.replace(/_/g, " ");
  const HOST = { name: "Pallav Bhatnagar", photo: "/assets/images/dp/dp-nav.webp" };
  // Calls only between 9 AM and 5 PM in Pallav's time zone: a slot shows
  // only if it starts at 9 or later and ends by 5. (Set the same hours on
  // Cal.com, so its own booking page matches.)
  const HOURS = { tz: "Asia/Kolkata", from: 9 * 60, to: 17 * 60 };
  const hostClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: HOURS.tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const inHours = (iso, len) => {
    const parts = hostClock.formatToParts(new Date(iso));
    const get = (t) => +(parts.find((x) => x.type === t) || { value: 0 }).value;
    const start = get("hour") * 60 + get("minute");
    return start >= HOURS.from && start + len <= HOURS.to;
  };
  const hm = (d) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const longDay = (d) =>
    d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const PLACES = {
    "cal-video": "Cal Video",
    "google-meet": "Google Meet",
    zoom: "Zoom",
    "office365-video": "Microsoft Teams",
    "daily-video": "Cal Video",
  };
  const placesOf = (t) =>
    (t.locations || [])
      .filter((l) => l.type === "integration" && l.integration)
      .map((l) => ({
        id: l.integration,
        label: PLACES[l.integration] || l.integration.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      }));
  const isEmail = (s) => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(s);
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  const ymd = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const icon = {
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    video:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    globe:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    guests:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M19 8v6M16 11h6"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  };

  const wrap = document.createElement("div");
  wrap.className = "bi";
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="bi-backdrop" data-close></div>
    <div class="bi-island" role="dialog" aria-modal="true" aria-labelledby="bi-title">
      <span class="bi-grab" aria-hidden="true"></span>
      <div class="bi-bar">
        <button class="bi-back" type="button" aria-label="Back" hidden>${icon.back}</button>
        <span class="bi-dot" aria-hidden="true"></span>
        <p class="bi-title" id="bi-title">Book a call with Pallav</p>
        <a class="bi-out" href="${base}" target="_blank" rel="noopener">Open in Cal.com<span class="sr-only"> (opens in a new tab)</span></a>
        <button class="bi-close" type="button" aria-label="Close" data-close>${icon.close}</button>
      </div>
      <div class="bi-body"><div class="bi-view" aria-live="polite"></div></div>
      <div class="bi-rail" aria-hidden="true"><i></i></div>
    </div>`;
  document.body.appendChild(wrap);
  const island = wrap.querySelector(".bi-island"),
    body = wrap.querySelector(".bi-body"),
    view = wrap.querySelector(".bi-view"),
    rail = wrap.querySelector(".bi-rail"),
    thumb = rail.firstChild,
    backBtn = wrap.querySelector(".bi-back"),
    bar = wrap.querySelector(".bi-bar");
  let from = null;
  // Focus the script moves for you (into the sheet as it opens, back to the
  // button as it closes) shows its ring only after a key press. After a tap
  // or a click it moves quietly (.is-quiet), so Safari draws no ring around
  // the close button and nothing looks selected.
  let byKey = false;
  addEventListener(
    "keydown",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      byKey = true;
      document.querySelectorAll(".is-quiet").forEach((el) => el.classList.remove("is-quiet"));
    },
    true,
  );
  addEventListener("pointerdown", () => (byKey = false), true);
  addEventListener("focusout", (e) => e.target.classList && e.target.classList.remove("is-quiet"), true);
  const quietFocus = (el) => {
    if (!el) return;
    if (!byKey) el.classList.add("is-quiet");
    el.focus({ preventScroll: true });
  };
  // Phones get the action sheet; the radius rounds only its top corners.
  const sheetMq = matchMedia("(max-width: 640px)");
  const isSheet = () => sheetMq.matches;
  const radius = () => (isSheet() ? "1.75rem 1.75rem 0 0" : "1.75rem");

  // A scroll bar that is always there when the sheet scrolls (phones and
  // touch screens hide their own until you scroll), and a soft fade at the
  // bottom while there is more below, so the times under the calendar are
  // found without a guess.
  const railMq = matchMedia("(max-width: 640px), (hover: none)");
  let railFrame = 0;
  const paintRail = () => {
    railFrame = 0;
    const sh = body.scrollHeight,
      ch = body.clientHeight,
      st = body.scrollTop,
      on = railMq.matches && sh > ch + 2;
    island.classList.toggle("is-scrolly", on);
    island.classList.toggle("has-more", on && st + ch < sh - 2);
    if (!on) return;
    const track = rail.clientHeight,
      h = Math.max(28, Math.round((track * ch) / sh)),
      y = Math.round(((track - h) * st) / (sh - ch));
    thumb.style.height = `${h}px`;
    thumb.style.transform = `translateY(${y}px)`;
  };
  const railSoon = () => {
    if (!railFrame) railFrame = requestAnimationFrame(paintRail);
  };
  body.addEventListener("scroll", railSoon, { passive: true });
  // The list of times beside the calendar scrolls on its own: a fade at its
  // foot while more times wait below.
  const timesMore = () => {
    const l = view.querySelector(".bi-time-list");
    if (l) l.classList.toggle("has-more", l.scrollTop + l.clientHeight < l.scrollHeight - 2);
  };
  view.addEventListener("scroll", timesMore, { capture: true, passive: true });
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(railSoon);
    ro.observe(body);
    ro.observe(view);
    new ResizeObserver(timesMore).observe(island);
  }

  // ---------- data ----------
  const state = { types: null, type: null, month: null, slots: {}, day: null, time: null };
  const get = (url, ver) =>
    fetch(url, { headers: { "cal-api-version": ver } }).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  const loadTypes = () =>
    state.types
      ? Promise.resolve(state.types)
      : get(`${API}/event-types?username=${encodeURIComponent(USER)}`, "2024-06-14").then(
          (j) =>
            (state.types = (j.data || [])
              .filter((t) => !t.hidden)
              .sort((a, b) => a.lengthInMinutes - b.lengthInMinutes)),
        );
  const loadSlots = (first) => {
    const start = new Date(first.getFullYear(), first.getMonth(), 1),
      end = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const today = new Date();
    const from = start < today ? today : start;
    return get(
      `${API}/slots?username=${encodeURIComponent(USER)}&eventTypeSlug=${encodeURIComponent(state.type.slug)}&start=${ymd(from)}&end=${ymd(end)}&timeZone=${encodeURIComponent(tz)}`,
      "2024-09-04",
    ).then((j) => {
      const out = {};
      Object.entries(j.data || {}).forEach(([d, list]) => {
        out[d] = list.map((s) => s.start).filter((s) => inHours(s, state.type.lengthInMinutes));
      });
      return out;
    });
  };

  // ---------- views ----------
  const show = (html, step) => {
    view.innerHTML = html;
    view.dataset.step = step;
    body.scrollTop = 0;
    railSoon();
    requestAnimationFrame(timesMore);
    backBtn.hidden = step === "type" || step === "done";
    if (!still()) {
      view.classList.remove("is-in");
      void view.offsetWidth;
      view.classList.add("is-in");
    }
    if (wrap.classList.contains("is-open")) place(target(), radius());
  };
  const fail = (msg) =>
    show(
      `<div class="bi-msg"><p><b>${esc(msg)}</b></p><p>You can still book on Cal.com.</p><a class="bi-cta" href="${base}" target="_blank" rel="noopener">Open in Cal.com</a></div>`,
      "error",
    );
  const loading = () =>
    show('<div class="bi-loading" aria-label="Loading"><i></i><i></i><i></i></div>', state.type ? "slots" : "type");

  // The day's times. On phones only the first few show (css/book-island.css),
  // with a button under them that opens the full list; wider screens list
  // them all in their own scrolling column and never see the button.
  const FEW = 6;
  const timesHtml = (day) => {
    const list = (day && state.slots[day]) || [];
    if (!day) return "";
    const label = new Date(day + "T12:00:00").toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const buttons = list
      .map(
        (s) =>
          `<button class="bi-time" type="button" data-t="${s}">${new Date(s).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</button>`,
      )
      .join("");
    const more =
      list.length > FEW
        ? `<button class="bi-more" type="button" aria-expanded="false" data-n="${list.length}"><span>Show all ${list.length} times</span>${icon.back}</button>`
        : "";
    return `<p class="bi-day">${esc(label)}</p><div class="bi-time-list">${buttons}</div>${more}`;
  };

  const viewTypes = () => {
    loading();
    loadTypes()
      .then((types) => {
        show(
          `<div class="bi-intro"><h2 class="bi-h">Pick a conversation</h2><p class="bi-sub">Times are shown in your time zone (${esc(tzName)}).</p></div>
        <ul class="bi-types">${types
          .map(
            (t, i) => `<li><button class="bi-type" type="button" data-i="${i}">
          <span class="bi-type-len">${t.lengthInMinutes}<small>min</small></span>
          <span class="bi-type-text"><b>${esc(t.title)}</b><span>${esc(t.description || "")}</span></span>
          <span class="bi-type-go" aria-hidden="true">${icon.back}</span></button></li>`,
          )
          .join("")}</ul>`,
          "type",
        );
      })
      .catch(() => fail("Couldn't load the meeting types."));
  };

  const viewSlots = () => {
    const t = state.type,
      m = state.month;
    loading();
    loadSlots(m)
      .then((slots) => {
        state.slots = slots;
        const first = new Date(m.getFullYear(), m.getMonth(), 1),
          days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
        const lead = (first.getDay() + 6) % 7; // weeks start on Monday
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const avail = Object.keys(slots).filter((d) => slots[d].length);
        if (!state.day || !slots[state.day]) state.day = avail[0] || null;
        const monthName = m.toLocaleDateString(undefined, { month: "long", year: "numeric" });
        const thisMonth = new Date();
        const canPrev = m.getFullYear() > thisMonth.getFullYear() || m.getMonth() > thisMonth.getMonth();
        let cells = "";
        for (let i = 0; i < lead; i++) cells += '<span class="bi-cell is-blank"></span>';
        for (let d = 1; d <= days; d++) {
          const date = new Date(m.getFullYear(), m.getMonth(), d),
            key = ymd(date),
            has = slots[key] && slots[key].length;
          cells += `<button class="bi-cell${has ? " has" : ""}${key === state.day ? " is-on" : ""}${date.getTime() === today.getTime() ? " is-today" : ""}" type="button" data-day="${key}" ${has ? "" : "disabled"} aria-pressed="${key === state.day}" aria-label="${date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}${has ? "" : ", no times"}">${d}</button>`;
        }
        show(
          `<div class="bi-pick">
        <div class="bi-side"><img class="bi-host" src="${HOST.photo}" alt="" width="24" height="24"><p class="bi-kicker">${esc(t.title)}</p><p class="bi-meta">${icon.clock}${t.lengthInMinutes} min</p><p class="bi-meta">${icon.video}${esc(
          placesOf(t)
            .map((p) => p.label)
            .join(" or ") || "Video call",
        )}</p><p class="bi-desc">${esc(t.description || "")}</p></div>
        <div class="bi-cal"><div class="bi-cal-head"><b>${esc(monthName)}</b><span><button class="bi-nav" type="button" data-m="-1" aria-label="Previous month" ${canPrev ? "" : "disabled"}>${icon.back}</button><button class="bi-nav is-next" type="button" data-m="1" aria-label="Next month">${icon.back}</button></span></div>
          <div class="bi-week" aria-hidden="true">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => `<span>${w}</span>`).join("")}</div>
          <div class="bi-grid">${cells}</div>${avail.length ? "" : '<p class="bi-none">No open times this month. Try the next one.</p>'}</div>
        <div class="bi-times">${timesHtml(state.day)}</div>
      </div>`,
          "slots",
        );
      })
      .catch(() => fail("Couldn't load the open times."));
  };

  // Details, like Cal.com's own booking form: the meeting on the left,
  // the fields on the right (name, email, where to meet, notes, guests).
  const viewForm = () => {
    const t = state.type,
      s = new Date(state.time),
      e = new Date(s.getTime() + t.lengthInMinutes * 60000),
      places = placesOf(t);
    if (!state.place || !places.some((p) => p.id === state.place)) state.place = places[0] ? places[0].id : null;
    show(
      `<form class="bi-form" novalidate>
      <div class="bi-summary">
        <p class="bi-hostline"><img class="bi-host" src="${HOST.photo}" alt="" width="28" height="28">${esc(HOST.name)}</p>
        <h2 class="bi-h">${esc(t.title)}</h2>
        <p class="bi-desc">${esc(t.description || "")}</p>
        <ul class="bi-facts">
          <li>${icon.cal}<span>${esc(longDay(s))}<br>${esc(hm(s))} to ${esc(hm(e))}</span></li>
          <li>${icon.clock}<span>${t.lengthInMinutes} min</span></li>
          <li>${icon.pin}<span>${places.length > 1 ? places.length + " ways to meet" : esc(places[0] ? places[0].label : "Video call")}</span></li>
          <li>${icon.globe}<span>${esc(tzName)}</span></li>
        </ul>
      </div>
      <div class="bi-fields">
        <label class="bi-field"><span>Your name <b aria-hidden="true">*</b></span><input name="name" autocomplete="name" required></label>
        <label class="bi-field"><span>Email address <b aria-hidden="true">*</b></span><input name="email" type="email" autocomplete="email" required></label>
        ${places.length ? `<fieldset class="bi-field bi-places"><legend>Location</legend>${places.map((p) => `<label class="bi-radio"><input type="radio" name="place" value="${p.id}" ${p.id === state.place ? "checked" : ""}><span>${esc(p.label)}</span></label>`).join("")}</fieldset>` : ""}
        <label class="bi-field"><span>Additional notes</span><textarea name="notes" rows="2" placeholder="Anything that will help me prepare for our meeting."></textarea></label>
        <button class="bi-add" type="button">${icon.guests}Add guests</button>
        <label class="bi-field bi-guests" hidden><span>Guest emails</span><input name="guests" type="text" inputmode="email" autocomplete="off" placeholder="name@example.com, another@example.com"></label>
        <p class="bi-legal">Bookings are handled by Cal.com, which processes your details to schedule the call. <a href="https://cal.com/privacy" target="_blank" rel="noopener">Cal.com Privacy Policy</a></p>
        <p class="bi-error" role="alert"></p>
        <div class="bi-actions"><button class="bi-ghost" type="button" data-back>Back</button><button class="bi-cta" type="submit">Confirm</button></div>
      </div>
    </form>`,
      "form",
    );
    view.querySelector("input[name=name]").focus({ preventScroll: true });
  };

  const viewDone = (b) => {
    const s = new Date(state.time),
      e = new Date(s.getTime() + state.type.lengthInMinutes * 60000);
    const where = (placesOf(state.type).find((p) => p.id === b.place) || {}).label;
    show(
      `<div class="bi-msg is-done"><span class="bi-tick" aria-hidden="true">${icon.check}</span><h2 class="bi-h">You're booked.</h2>
      <p>${esc(state.type.title)}, ${esc(longDay(s))}, ${esc(hm(s))} to ${esc(hm(e))} (${esc(tzName)}).</p>
      <p class="bi-sub">${where ? `On ${esc(where)}. ` : ""}The invite with the link is on its way to ${esc(b.email)}${b.guests.length ? ` and your ${b.guests.length === 1 ? "guest" : b.guests.length + " guests"}` : ""}.</p>
      <button class="bi-cta" type="button" data-close>Done</button></div>`,
      "done",
    );
  };

  // ---------- actions ----------
  view.addEventListener("click", (e) => {
    const typeBtn = e.target.closest(".bi-type");
    if (typeBtn) {
      state.type = state.types[+typeBtn.dataset.i];
      state.month = new Date();
      state.month.setDate(1);
      state.day = null;
      viewSlots();
      return;
    }
    const nav = e.target.closest(".bi-nav");
    if (nav) {
      state.month = new Date(state.month.getFullYear(), state.month.getMonth() + +nav.dataset.m, 1);
      state.day = null;
      viewSlots();
      return;
    }
    // A day: only the times change, in place, so the calendar stays put.
    const cell = e.target.closest(".bi-cell.has");
    if (cell) {
      state.day = cell.dataset.day;
      view.querySelectorAll(".bi-cell.has").forEach((c) => {
        c.classList.toggle("is-on", c === cell);
        c.setAttribute("aria-pressed", String(c === cell));
      });
      const box = view.querySelector(".bi-times");
      box.innerHTML = timesHtml(state.day);
      if (!still()) {
        box.classList.remove("is-in");
        void box.offsetWidth;
        box.classList.add("is-in");
      }
      place(target(), radius());
      railSoon();
      requestAnimationFrame(timesMore);
      return;
    }
    const more = e.target.closest(".bi-more");
    if (more) {
      const all = more.getAttribute("aria-expanded") !== "true";
      more.setAttribute("aria-expanded", String(all));
      more.firstChild.textContent = all ? "Show fewer times" : `Show all ${more.dataset.n} times`;
      view.querySelector(".bi-time-list").classList.toggle("is-all", all);
      place(target(), radius());
      railSoon();
      // Open: bring the day's times up to the top of the sheet. Closed: back
      // to the calendar, which is where the short list sits.
      const day = view.querySelector(".bi-day");
      body.scrollTo({
        top: all && day ? day.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 12 : 0,
        behavior: still() ? "auto" : "smooth",
      });
      return;
    }
    const add = e.target.closest(".bi-add");
    if (add) {
      const g = view.querySelector(".bi-guests");
      g.hidden = false;
      add.hidden = true;
      g.querySelector("input").focus();
      return;
    }
    if (e.target.closest("[data-back]")) {
      viewSlots();
      return;
    }
    const time = e.target.closest(".bi-time");
    if (time) {
      state.time = time.dataset.t;
      viewForm();
    }
  });
  view.addEventListener("change", (e) => {
    if (e.target.name === "place") state.place = e.target.value;
  });
  view.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target,
      err = f.querySelector(".bi-error"),
      btn = f.querySelector(".bi-cta");
    const name = f.name.value.trim(),
      email = f.email.value.trim(),
      notes = f.notes.value.trim();
    const guests = f.guests.value
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!name) {
      err.textContent = "Add your name.";
      f.name.focus();
      return;
    }
    if (!isEmail(email)) {
      err.textContent = "Add a valid email address.";
      f.email.focus();
      return;
    }
    if (guests.some((g) => !isEmail(g))) {
      err.textContent = "Check the guest emails: separate them with commas.";
      f.guests.focus();
      return;
    }
    err.textContent = "";
    btn.disabled = true;
    btn.textContent = "Booking…";
    const place = state.place;
    fetch(`${API}/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "cal-api-version": "2024-08-13" },
      body: JSON.stringify({
        start: new Date(state.time).toISOString(),
        eventTypeId: state.type.id,
        attendee: { name, email, timeZone: tzId, language: "en" },
        ...(place ? { location: { type: "integration", integration: place } } : {}),
        ...(guests.length ? { guests } : {}),
        ...(notes ? { bookingFieldsResponses: { notes } } : {}),
      }),
    })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || j.status === "error") throw new Error((j.error && j.error.message) || "failed");
        viewDone({ email, place, guests });
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = "Confirm";
        err.innerHTML = `That time couldn't be booked. Pick another, or <a href="${base}" target="_blank" rel="noopener">book on Cal.com</a>.`;
      });
  });
  backBtn.addEventListener("click", () => {
    const step = view.dataset.step;
    if (step === "form") viewSlots();
    else if (step === "slots" || step === "error") {
      state.type = null;
      viewTypes();
    }
  });

  // ---------- the island ----------
  const target = () => {
    const big = view.dataset.step === "form",
      w = Math.min(big ? 760 : 700, innerWidth - 32);
    // As tall as what is inside (bar, sheet, the frame's foot), up to the
    // screen less a margin: no empty band under a short step, and the
    // calendar and its times fit when they can.
    // Measured at the width it is about to have, less the sheet's side
    // margins (0.5rem each): mid-grow from the button the island is still
    // narrow, and text wrapped at that width would make it far too tall.
    const sheetW = (isSheet() ? innerWidth : w) - 16;
    view.style.minHeight = "0px"; // its own height, not the sheet's
    view.style.width = `${sheetW}px`;
    const foot = parseFloat(getComputedStyle(island).paddingBottom) || 0;
    const need = bar.offsetHeight + view.offsetHeight + 8 + foot;
    view.style.minHeight = "";
    view.style.width = "";
    // The action sheet: full width, on the bottom edge, leaving a strip of
    // the page above it.
    if (isSheet()) {
      const sh = Math.min(innerHeight - 40, Math.max(240, need));
      return { x: 0, y: innerHeight - sh, w: innerWidth, h: sh };
    }
    const h = Math.min(innerHeight - (innerWidth <= 640 ? 32 : 48), Math.max(240, need));
    return { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h };
  };
  const place = (r, radius) => {
    Object.assign(island.style, {
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
      height: `${r.h}px`,
      borderRadius: radius,
    });
  };
  const open = (btn) => {
    from = btn;
    const b = btn.getBoundingClientRect();
    wrap.hidden = false;
    wrap.classList.remove("is-open", "is-closing");
    wrap.classList.toggle("is-sheet", isSheet());
    if (isSheet()) {
      // The sheet starts just below the screen at its first size and rises.
      island.classList.remove("is-dragging", "is-settling");
      island.classList.add("no-anim");
      state.type = null;
      viewTypes();
      place(target(), radius());
      island.style.transform = still() ? "" : "translateY(100%)";
      void island.offsetWidth;
      island.classList.remove("no-anim");
      requestAnimationFrame(() => {
        wrap.classList.add("is-open");
        // Sized again now: meeting types already loaded draw after the
        // first measure, and the sheet must grow to show all of them.
        place(target(), radius());
        island.style.transform = "";
      });
      root.classList.add("bi-locked");
      setTimeout(() => quietFocus(wrap.querySelector(".bi-close")), still() ? 0 : 420);
      return;
    }
    island.classList.add("no-anim");
    place({ x: b.left, y: b.top, w: b.width, h: b.height }, `${b.height / 2}px`);
    void island.offsetWidth;
    island.classList.remove("no-anim");
    requestAnimationFrame(() => {
      wrap.classList.add("is-open");
      place(target(), radius());
    });
    state.type = null;
    viewTypes();
    root.classList.add("bi-locked");
    setTimeout(() => quietFocus(wrap.querySelector(".bi-close")), still() ? 0 : 450);
  };
  const close = () => {
    if (wrap.hidden || wrap.classList.contains("is-closing")) return;
    const sheet = wrap.classList.contains("is-sheet");
    wrap.classList.remove("is-open");
    wrap.classList.add("is-closing");
    const b = from && from.getBoundingClientRect();
    if (sheet) {
      // The sheet sinks back out of the bottom edge.
      island.classList.remove("is-dragging");
      if (!still()) island.style.transform = "translateY(100%)";
    } else if (b && b.width && !still()) place({ x: b.left, y: b.top, w: b.width, h: b.height }, `${b.height / 2}px`);
    const done = () => {
      wrap.hidden = true;
      wrap.classList.remove("is-closing");
      island.classList.remove("is-settling");
      island.style.transform = "";
      root.classList.remove("bi-locked");
      quietFocus(from);
    };
    if (still()) done();
    else setTimeout(done, sheet ? 380 : 440);
  };

  // The sheet follows a finger on its grab line or top bar. Down past a
  // third of its height, or a quick flick, closes it; otherwise it springs
  // back. Upward it only gives a little.
  let drag = null;
  island.addEventListener("pointerdown", (e) => {
    if (!wrap.classList.contains("is-sheet") || !wrap.classList.contains("is-open")) return;
    if (!e.target.closest(".bi-grab, .bi-bar") || e.target.closest("button, a")) return;
    const now = performance.now();
    drag = { y: e.clientY, dy: 0, id: e.pointerId, lastY: e.clientY, lastT: now, v: 0 };
    island.classList.remove("is-settling");
    island.classList.add("is-dragging");
    try {
      island.setPointerCapture(e.pointerId);
    } catch (err) {
      /* not capturable */
    }
  });
  island.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now();
    drag.v = (e.clientY - drag.lastY) / Math.max(1, now - drag.lastT);
    drag.lastY = e.clientY;
    drag.lastT = now;
    const raw = e.clientY - drag.y;
    drag.dy = raw > 0 ? raw : -Math.sqrt(-raw) * 2.2;
    island.style.transform = `translateY(${drag.dy.toFixed(1)}px)`;
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const { dy, v } = drag;
    drag = null;
    island.classList.remove("is-dragging");
    island.classList.add("is-settling");
    if (dy > island.offsetHeight / 3 || (v > 0.5 && dy > 24)) close();
    else {
      island.style.transform = "";
      setTimeout(() => island.classList.remove("is-settling"), 300);
    }
  };
  island.addEventListener("pointerup", endDrag);
  island.addEventListener("pointercancel", endDrag);
  links.forEach((a) =>
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      open(a);
    }),
  );
  wrap.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) close();
  });
  addEventListener("keydown", (e) => {
    if (wrap.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
    if (e.key === "Tab") {
      const f = Array.from(
        island.querySelectorAll("a[href], button:not([disabled]):not([hidden]), input, textarea"),
      ).filter((x) => x.offsetParent !== null);
      const first = f[0],
        last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  addEventListener("resize", () => {
    if (!wrap.hidden && wrap.classList.contains("is-open")) {
      wrap.classList.toggle("is-sheet", isSheet());
      place(target(), radius());
    }
    railSoon();
  });
})();
