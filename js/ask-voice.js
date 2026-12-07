/* The Ask panel, by voice. Two parts:
   1. Dictation: the mic in the typing box. While you speak, the box shows
      a live waveform and a timer, your words fill in as you go, and a tick
      keeps them (a cross puts back what was there).
   2. Talk: a call with "AI Pallav" over the chat. A glass orb in the
      panel's colours listens, thinks and speaks; the answer runs below as
      captions, each word lighting up as it is said. A call lasts up to
      CAP seconds, shown as a countdown in the panel's top bar, with a
      notice a minute before the end. When it ends, a short summary hands
      over to the chat or to email. Everything said is kept in the chat.
   UI first: speech here is the browser's own recognition and synthesis,
   standing in until ElevenLabs (Scribe for dictation, an Agent in Pallav's
   cloned voice for calls) is connected through the Cloudflare Worker. The
   swap points are listen() and speak(). Answers come from the chat itself
   (script.js 23): the question goes in through the chat's own form and
   the reply is read back from the conversation.
   Preview states: ?voice=short (a 75 second call, to see the warning and
   the end), ?voice=resting (the daily voice budget is used up).
   Icons: Lucide (ISC), inlined; the send caret matches the home page. Calm and reduced motion: the orb holds
   still and only brightens. Styles: css/ask-voice.css. */
(() => {
  const panel = document.getElementById("askPanel");
  const form = document.getElementById("askPanelForm");
  const input = document.getElementById("askPanelInput");
  const thread = document.getElementById("askPanelThread");
  if (!panel || !form || !input || !thread) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  const synth = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;
  const inner = panel.querySelector(".ask-panel-inner");
  const head = panel.querySelector(".ask-panel-head");
  const html = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => reduce.matches || html.dataset.motion === "calm";
  const touch = matchMedia("(hover: none)");
  // Focus the script moves for you (to the mic as a call starts, to "Go
  // back to chat" as it ends, back to Talk) keeps keyboard and screen reader
  // users in place. Its ring shows only after a key press: after a tap or a
  // click it moves quietly, so no button looks selected (.is-quiet).
  let byKey = false;
  const unquiet = () => document.querySelectorAll(".is-quiet").forEach((el) => el.classList.remove("is-quiet"));
  addEventListener(
    "keydown",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      byKey = true;
      unquiet();
    },
    true,
  );
  addEventListener("pointerdown", () => (byKey = false), true);
  addEventListener("focusout", (e) => e.target.classList && e.target.classList.remove("is-quiet"), true);
  const place = (el) => {
    if (!el) return;
    if (!byKey) el.classList.add("is-quiet");
    el.focus({ preventScroll: true, focusVisible: byKey });
  };
  const lang = /^en/i.test(navigator.language || "") ? navigator.language : "en-US";
  const isIOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Phones let only one listener have the microphone: on iPhone and
  // Android a second one (for the orb to follow your voice) left the
  // browser's own recognition hearing nothing, so there the orb follows
  // what is heard instead.
  const oneMic = isIOS || /Android/i.test(navigator.userAgent);
  const qs = new URLSearchParams(location.search);
  const CAP = qs.get("voice") === "short" ? 75 : 8 * 60; // seconds in a call
  const RESTING = qs.get("voice") === "resting";
  // The contact link the page already has (footer), reused for "Email Pallav".
  const mailEl = document.querySelector('a[href^="mailto:"]');
  const MAILTO = mailEl ? mailEl.getAttribute("href") : "/about";

  // Icons: Lucide (ISC licence), drawn in lines like the home page's caret.
  const ic = (d, cls = "") =>
    `<svg class="vi ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    mic: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
    micOff:
      '<path d="M12 19v3"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M16.95 16.95A7 7 0 0 1 5 12v-2"/><path d="M18.89 13.23A7 7 0 0 0 19 12v-2"/><path d="m2 2 20 20"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/>',
    keys: '<path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/>',
    mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
    hangup:
      '<path d="M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272"/><path d="M22 2 2 22"/><path d="M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  };
  // The send key: the same caret as the home page's ask box.
  const CARET =
    '<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M5.5 2.75 9.75 7 5.5 11.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

  // The send key gets the home page's caret.
  const send = form.querySelector(".ask-panel-send");
  if (send) send.innerHTML = CARET;

  // ---------- The level: how loud, 0 to 1, written as --lvl ----------
  // From the microphone where the page may listen alongside recognition
  // (not on iPhone or iPad, where two listeners fight over the mic), else
  // from little kicks: each word heard, each word spoken.
  const meter = (() => {
    let v = 0,
      kick = 0,
      raf = 0,
      an = null,
      buf = null,
      stream = null,
      ctx = null,
      want = false;
    const els = new Set();
    // The word being read aloud. The browser's voice can't be measured, so
    // each word gets a loudness of its own shape: it rises at the start,
    // pulses once per syllable, comes through a little stronger for names
    // and numbers, and drops at a comma or full stop. (A real voice stream,
    // e.g. ElevenLabs, would feed the analyser above instead.)
    let sw = null;
    const said = () => {
      if (!sw) return 0;
      const e = (performance.now() - sw.t0) / sw.dur;
      if (e < 1) return sw.peak * Math.min(1, e * 5) * (0.4 + 0.6 * Math.abs(Math.sin(Math.PI * sw.syl * e)));
      if (e < 1.5 && !sw.stop) return sw.peak * 0.3 * ((1.5 - e) / 0.5);
      sw = null;
      return 0;
    };
    const tick = () => {
      let live = 0;
      if (an) {
        an.getByteTimeDomainData(buf);
        let s = 0;
        for (let i = 0; i < buf.length; i++) {
          const d = (buf[i] - 128) / 128;
          s += d * d;
        }
        live = Math.min(1, Math.sqrt(s / buf.length) * 5);
      }
      kick *= 0.9;
      const goal = Math.max(live, kick, said());
      v += (goal - v) * (goal > v ? 0.4 : 0.14);
      els.forEach((el) => el.style.setProperty("--lvl", v.toFixed(3)));
      raf = requestAnimationFrame(tick);
    };
    return {
      level: () => v,
      attach(el) {
        els.add(el);
        if (!raf) raf = requestAnimationFrame(tick);
      },
      detach(el) {
        els.delete(el);
        el.style.setProperty("--lvl", "0");
        if (!els.size) {
          cancelAnimationFrame(raf);
          raf = 0;
          v = kick = 0;
        }
      },
      bump(n = 0.35) {
        kick = Math.min(1, kick + n);
      },
      // A word starts being read aloud (rate: the voice's speaking rate).
      word(w = "", rate = 1) {
        const bare = w.replace(/[^\p{L}\p{N}]/gu, "");
        const syl = Math.max(1, (bare.toLowerCase().match(/[aeiouy]+/g) || []).length);
        sw = {
          t0: performance.now(),
          dur: (90 + Math.min(syl, 5) * 140) / rate,
          syl: Math.min(syl, 5),
          peak: Math.min(
            1,
            0.45 + Math.min(syl, 4) * 0.09 + (/^[A-Z0-9]/.test(bare) ? 0.12 : 0) + Math.random() * 0.08,
          ),
          stop: /[.,;:!?]["')\]]*$/.test(w),
        };
        if (!raf && els.size) raf = requestAnimationFrame(tick);
      },
      async on() {
        want = true;
        if (an || oneMic || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
        try {
          const s = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!want) return s.getTracks().forEach((t) => t.stop());
          stream = s;
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          an = ctx.createAnalyser();
          an.fftSize = 512;
          buf = new Uint8Array(an.fftSize);
          ctx.createMediaStreamSource(stream).connect(an);
        } catch (e) {
          an = null;
        }
      },
      off() {
        want = false;
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (ctx) ctx.close().catch(() => {});
        stream = ctx = an = null;
      },
    };
  })();

  // ---------- Recognition: one question at a time (Scribe goes here) ----------
  const listen = ({ onText, onEnd, onError }) => {
    const r = new SR();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let heard = "";
    r.onresult = (e) => {
      let fin = "",
        mid = "";
      for (let i = 0; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) fin += t;
        else mid += t;
      }
      heard = (fin + mid).trim();
      meter.bump(0.3);
      if (onText) onText(heard);
    };
    r.onerror = (e) => {
      if (onError && e.error !== "aborted") onError(e.error);
    };
    r.onend = () => {
      if (onEnd) onEnd(heard);
    };
    try {
      r.start();
    } catch (e) {
      if (onError) onError("start");
      return null;
    }
    return r;
  };
  const ERR = {
    "not-allowed": "The microphone is blocked. Allow it for this site in your browser, or type instead.",
    "service-not-allowed": "Voice isn't available in this browser right now. You can type instead.",
    "audio-capture": "No microphone found. You can type your question instead.",
    network: "Voice needs an internet connection. You can type instead.",
    "no-speech": "I didn't hear anything. Tap the mic and try again.",
  };
  const errText = (code) => ERR[code] || "Voice stopped working. You can type your question instead.";

  // A short note above the typing box (errors, mostly); read out politely.
  const note = document.createElement("p");
  note.className = "ask-note";
  note.setAttribute("role", "status");
  note.hidden = true;
  form.before(note);
  let noteT = 0;
  const showNote = (text) => {
    clearTimeout(noteT);
    note.textContent = text;
    note.hidden = false;
    noteT = setTimeout(() => (note.hidden = true), 6000);
  };

  const glow = () => form.querySelector(".ask-glow");
  const submit = () => {
    if (form.requestSubmit) form.requestSubmit();
    else form.dispatchEvent(new Event("submit", { cancelable: true }));
  };
  const setInput = (text) => {
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };

  // A live waveform on a canvas: the newest level on the right, older ones
  // sliding left and fading. Calm and reduced motion: the bars stand still
  // and rise and fall together with the voice.
  const waveform = (canvas) => {
    const BAR = 3,
      GAP = 2.5;
    let raf = 0,
      hist = [],
      last = 0;
    const draw = (t) => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const n = Math.max(1, Math.floor((w + GAP) / (BAR + GAP)));
      const lv = meter.level();
      if (still()) hist = Array.from({ length: n }, (_, i) => lv * (0.55 + 0.45 * Math.sin(i * 1.7) ** 2));
      else if (t - last > 70) {
        last = t;
        hist.push(lv * (0.7 + Math.random() * 0.3));
        if (hist.length > n) hist.splice(0, hist.length - n);
      }
      const c = canvas.getContext("2d");
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "#3965fa");
      g.addColorStop(0.45, "#8a62e0");
      g.addColorStop(0.75, "#c454c4");
      g.addColorStop(1, "#f2369a");
      c.fillStyle = g;
      const off = n - hist.length;
      for (let i = 0; i < n; i++) {
        const v = i >= off ? hist[i - off] : 0;
        const bh = Math.max(2.5, Math.min(h, v * h * 1.6));
        c.globalAlpha = still() ? 1 : 0.35 + 0.65 * (i / n);
        const x = i * (BAR + GAP),
          y = (h - bh) / 2;
        c.beginPath();
        if (c.roundRect) c.roundRect(x, y, BAR, bh, BAR / 2);
        else c.rect(x, y, BAR, bh);
        c.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    return {
      start() {
        hist = [];
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(draw);
      },
      stop() {
        cancelAnimationFrame(raf);
      },
    };
  };

  // ---------- 1. Dictation ----------
  const mic = document.createElement("button");
  mic.type = "button";
  mic.className = "ask-mic";
  mic.setAttribute("aria-label", "Dictate your question");
  mic.innerHTML = ic(IC.mic);
  form.appendChild(mic);
  form.classList.add("has-mic");
  const dbar = document.createElement("div");
  dbar.className = "ask-dict";
  dbar.hidden = true;
  dbar.innerHTML = `
    <canvas class="ask-dict-wave" aria-hidden="true"></canvas>
    <span class="ask-dict-time" aria-hidden="true">0:00</span>
    <button class="ask-dict-x" type="button" aria-label="Cancel dictation">${ic(IC.x)}</button>
    <button class="ask-dict-ok" type="button" aria-label="Keep what you said">${ic(IC.check)}</button>`;
  form.appendChild(dbar);
  const dWave = waveform(dbar.querySelector("canvas"));
  const dTime = dbar.querySelector(".ask-dict-time");
  let dict = null,
    dictT = 0,
    before = "",
    cancelled = false;
  const dictDone = () => {
    dict = null;
    clearInterval(dictT);
    dWave.stop();
    dbar.hidden = true;
    form.classList.remove("is-dictating");
    meter.detach(form);
    meter.off();
    const g = glow();
    if (g) g.classList.remove("is-on");
    if (cancelled) setInput(before);
    if (!touch.matches) input.focus({ preventScroll: true });
    else place(mic);
  };
  const dictate = () => {
    if (dict) return;
    before = input.value;
    cancelled = false;
    const base = input.value.trim() ? `${input.value.replace(/\s+$/, "")} ` : "";
    note.hidden = true;
    form.classList.add("is-dictating");
    dbar.hidden = false;
    const g = glow();
    if (g) g.classList.add("is-on");
    meter.attach(form);
    meter.on();
    dWave.start();
    const t0 = Date.now();
    dTime.textContent = "0:00";
    dictT = setInterval(() => (dTime.textContent = clock((Date.now() - t0) / 1000)), 500);
    dict = listen({
      onText: (t) => setInput(base + t),
      onError: (code) => showNote(errText(code)),
      onEnd: dictDone,
    });
    if (!dict) dictDone();
    else place(dbar.querySelector(".ask-dict-ok"));
  };
  mic.addEventListener("click", dictate);
  dbar.querySelector(".ask-dict-ok").addEventListener("click", () => dict && dict.stop());
  dbar.querySelector(".ask-dict-x").addEventListener("click", () => {
    cancelled = true;
    if (dict) dict.abort();
  });

  // ---------- 2. Talk ----------
  if (!synth) return;
  const mins = Math.max(1, Math.round(CAP / 60));
  const talkBtn = document.createElement("button");
  talkBtn.type = "button";
  talkBtn.className = "ask-talk";
  talkBtn.innerHTML = RESTING
    ? `${ic(IC.moon)}<span>Voice resting</span>`
    : `<span class="ask-talk-dp" aria-hidden="true"><img src="/assets/images/dp/dp-talk.webp" alt="" width="128" height="128" decoding="async"></span><span>Talk</span>`;
  talkBtn.setAttribute(
    "aria-label",
    RESTING ? "Voice is resting for today" : `Talk to AI Pallav, up to ${mins} minute${mins > 1 ? "s" : ""}`,
  );
  if (RESTING) talkBtn.classList.add("is-resting");
  head.appendChild(talkBtn);
  head.classList.add("has-talk");

  // The countdown, in the top bar during a call: a ring that empties and
  // the minutes left.
  const R = 7,
    CIRC = 2 * Math.PI * R;
  const timer = document.createElement("span");
  timer.className = "vc-timer";
  timer.hidden = true;
  timer.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="${R}" class="vc-timer-track"/><circle cx="9" cy="9" r="${R}" class="vc-timer-fill" stroke-dasharray="${CIRC.toFixed(2)}"/></svg><span class="vc-timer-t">${clock(CAP)}</span><span class="sr-only">left</span>`;
  head.appendChild(timer);
  const timerT = timer.querySelector(".vc-timer-t");
  const timerFill = timer.querySelector(".vc-timer-fill");

  const vc = document.createElement("section");
  vc.className = "vc";
  vc.hidden = true;
  vc.setAttribute("aria-label", "Call with AI Pallav");
  vc.innerHTML = `
    <div class="vc-stage">
      <button class="vc-orb" type="button" aria-label="Talk">
        <span class="vc-halo" aria-hidden="true"></span>
        <span class="vc-ripple" aria-hidden="true"></span>
        <span class="vc-ripple" aria-hidden="true"></span>
        <span class="vc-core" aria-hidden="true"><i></i><i></i><i></i><i></i><canvas class="vc-gl"></canvas><b></b></span>
      </button>
      <div class="vc-id">
        <p class="vc-name">AI Pallav</p>
        <p class="vc-state" aria-live="polite"><span class="vc-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="vc-state-t">Listening</span></p>
      </div>
      <div class="vc-cap" aria-hidden="true"><p class="vc-you"></p><p class="vc-say"></p></div>
      <div class="vc-done" hidden>
        
        <div class="vc-done-acts">
          <button class="btn btn-primary vc-back" type="button">${ic(IC.keys)}Go back to chat</button>
          <a class="btn btn-secondary vc-mailto" href="${MAILTO}">${ic(IC.mail)}Email Pallav</a>
        </div>
      </div>
    </div>
    <p class="vc-warn" role="status" hidden>About a minute left. I'll start wrapping up.</p>
    <div class="vc-dock" role="group" aria-label="Call controls">
      <button class="vc-btn vc-key" type="button" aria-label="Type instead">${ic(IC.keys)}</button>
      <button class="vc-btn vc-mic" type="button" aria-pressed="false" aria-label="Mute the microphone">${ic(IC.mic, "i-on")}${ic(IC.micOff, "i-off")}</button>
      <button class="vc-end" type="button">${ic(IC.hangup)}<span>End</span></button>
    </div>
    <p class="vc-fine">An AI version of Pallav.</p>`;
  inner.appendChild(vc);

  const orb = vc.querySelector(".vc-orb");
  const stateT = vc.querySelector(".vc-state-t");
  const cap = vc.querySelector(".vc-cap");
  const you = vc.querySelector(".vc-you");
  const sayEl = vc.querySelector(".vc-say");
  const done = vc.querySelector(".vc-done");
  const warn = vc.querySelector(".vc-warn");
  const vMic = vc.querySelector(".vc-mic");

  // ---------- The orb: colour blobs of liquid gel (WebGL) ----------
  // Translucent lobes layered like coloured gels, in the site's AI colours
  // (the ask box's ring and the AI sparkle): a pastel shell running blue to
  // lilac to pink, a brand-blue lobe deepening to violet with fine silky
  // streaks, an orchid blush and a glowing pink core.
  // Liquid flows inside each one (domain-warped noise). The shape never
  // settles: the whole bloom breathes and slowly turns, each lobe drifts
  // and pulses on its own rhythm, and their outlines keep morphing. The
  // voice swells the bloom, pushes the lobes apart, spikes the ripples round
  // their edges, speeds the flow and brightens the core; thinking stirs it
  // faster. Calm and reduced motion: time stands still and nothing swells;
  // only the brightness follows the voice. Without WebGL the CSS
  // orb underneath shows instead.
  const ink = (() => {
    const cv = vc.querySelector(".vc-gl");
    const gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) {
      cv.remove();
      return { start() {}, stop() {} };
    }
    const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t,lvl,busy,dk,mo;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<3;i++){v+=a*n(p);p=m*p*2.02+vec2(3.1,1.7);a*=.5;}return v/.875;}
vec3 C;float A;
void over(vec3 c,float a){C=c*a+C*(1.-a);A=a+A*(1.-a);}
float lobe(vec2 p,vec2 c,float rad,float ph,float wv){vec2 d=p-c;float L=length(d);vec2 u=d/max(L,1e-4);
float an=atan(d.y,d.x);
float R=rad*(1.+(n(u*1.4+vec2(ph,t*.55))-.5)*.42+(n(u*2.8+vec2(t*.4,ph))-.5)*.16+wv*(sin(an*5.+t*2.6+ph)+sin(an*3.-t*1.9+ph*2.)+.6*sin(an*7.+t*3.7+ph*3.))*.45);
return L/R;}
float body(float e,float soft,float rim){return (1.-smoothstep(1.-soft,1.+soft*.25,e))+rim*exp(-pow((e-.96)/.06,2.));}
void main(){
float S=1.9;float m0=min(r.x,r.y);vec2 p=(gl_FragCoord.xy*2.-r)/m0*S;
float br=1.+mo*(.08*sin(t*.9)+.05*sin(t*1.63+1.3)+lvl*.2);p/=br;
float k=1.+mo*lvl*1.3+busy*.4;float sw=1.+mo*lvl*.08;float wv=.02+mo*lvl*.13;
float ro=t*.14+busy*sin(t*.5)*.6;p=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*p;
vec2 w=vec2(fbm(p*1.6+vec2(t*.22,-t*.17)),fbm(p*1.6+vec2(-t*.19,t*.21)+4.7));
float liq=fbm(p*2.2+w*2.+vec2(t*.08,-t*.05));
vec2 fl=p*2.4+w*1.5;float str=pow(.5+.5*sin(fl.x*5.+fl.y*2.2+liq*6.-t*.9),3.);
float dA=1.+dk*.18;
vec2 c1=vec2(.22,.14)+.12*k*vec2(sin(t*.5),cos(t*.43));
float e1=lobe(p,c1,.96*sw*(1.+.07*sin(t*.8)),.3,wv);
float gs=clamp(dot(p-c1,vec2(.71,-.71))*.6+.5,0.,1.);vec3 k1=gs<.5?mix(vec3(.8,.85,1.),vec3(.93,.83,.98),gs*2.):mix(vec3(.93,.83,.98),vec3(.98,.82,.89),gs*2.-1.);k1=mix(k1,k1*vec3(.84,.8,.96),smoothstep(.55,1.,e1));k1=mix(k1,vec3(.97,.96,1.),(liq-.5)*.7);
C=vec3(0.);A=0.;over(k1,clamp(body(e1,.14,.6)*.62*dA,0.,1.));
vec2 c4=vec2(.1,-.02)+.15*k*vec2(cos(t*.55+3.),sin(t*.75+1.5));
vec2 c2=vec2(-.38,-.06)+.18*k*vec2(cos(t*.6+1.),sin(t*.7));
float e2=lobe(p,c2,.68*sw*(1.+.14*sin(t*1.1+1.)),1.7,wv*1.2);
float g2=clamp(dot(p-c2,normalize(c4-c2))/(.7*sw)*.5+.5,0.,1.);
vec3 k2=mix(vec3(.16,.32,.96),vec3(.54,.38,.88),g2);k2=mix(k2,vec3(.3,.45,1.),(liq-.45)*.6);k2+=vec3(.12,.13,.14)*str*(1.-g2*.6);
over(k2,clamp(body(e2,.4,.12)*(.78-.2*g2)*dA,0.,1.));
vec2 c3=vec2(-.06,-.04)+.2*k*vec2(sin(t*.8+2.),cos(t*.65+.5));
float e3=lobe(p,c3,.46*sw*(1.+.18*sin(t*1.3+2.)),3.1,wv);
over(vec3(.77,.33,.77),clamp(body(e3,.6,0.)*.42*dA,0.,1.));
float e4=lobe(p,c4,.62*(1.+mo*lvl*.22+.12*sin(t*1.25+4.)),4.4,wv*.8);
vec3 k4=mix(vec3(.97,.17,.56),vec3(.96,.52,.76),smoothstep(.05,1.,e4));k4=mix(k4,vec3(1.,.34,.66),(liq-.5)*.9);
k4+=vec3(.06,.1,.08)*lvl*(1.-e4);
over(k4,clamp((1.-smoothstep(.15,1.05,e4))*(.93+lvl*.07),0.,1.));
C+=(h(gl_FragCoord.xy+fract(t*7.)*97.)-.5)*.035*A;
gl_FragColor=vec4(C,A*(1.-dk*.5));}`;
    const sh = (type, src) => {
      const o = gl.createShader(type);
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VS),
      fs = sh(gl.FRAGMENT_SHADER, FS);
    const prog = gl.createProgram();
    if (vs && fs) {
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
    }
    if (!vs || !fs || !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      cv.remove();
      return { start() {}, stop() {} };
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["r", "t", "lvl", "busy", "dk", "mo"].forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));
    vc.classList.add("has-gl");
    let raf = 0,
      prev = 0,
      clockT = 7.3,
      busy = 0;
    // Always moving a little; quicker while listening and speaking, quickest
    // while thinking.
    const SPEED = { listening: 0.34, speaking: 0.4, thinking: 0.75, idle: 0.16, paused: 0.1, ended: 0.06 };
    // The level, lightly smoothed: it rises fast with each word and falls
    // back quickly, so the bloom pulses with the words as they are read.
    let lvS = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0;
      prev = now;
      const raw = meter.level();
      lvS += (raw - lvS) * (raw > lvS ? 0.6 : 0.22);
      const lv = lvS;
      const goal = state === "thinking" ? 1 : 0;
      busy += (goal - busy) * 0.06;
      if (!still()) clockT += dt * ((SPEED[state] || 0.16) + lv * 1.1);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr),
        hh = Math.round(cv.clientHeight * dpr);
      if (!w || !hh) return;
      if (cv.width !== w || cv.height !== hh) {
        cv.width = w;
        cv.height = hh;
        gl.viewport(0, 0, w, hh);
      }
      gl.uniform2f(U.r, w, hh);
      gl.uniform1f(U.t, clockT);
      gl.uniform1f(U.lvl, lv);
      // Calm and reduced motion: no swelling or ripples, only brightness.
      gl.uniform1f(U.mo, still() ? 0 : 1);
      gl.uniform1f(U.busy, busy);
      gl.uniform1f(U.dk, document.documentElement.getAttribute("data-theme") === "dark" ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return {
      start() {
        if (!raf) raf = requestAnimationFrame(frame);
      },
      stop() {
        cancelAnimationFrame(raf);
        raf = 0;
        prev = 0;
      },
    };
  })();

  let talk = false,
    muted = false,
    rec = null,
    waiting = false,
    state = "",
    turn = 0,
    hideT = 0,
    walkT = 0,
    tickT = 0,
    t0 = 0,
    warned = false;
  const ORB_LABEL = {
    idle: "Start talking",
    listening: "Stop and ask",
    thinking: "Thinking",
    speaking: "Interrupt and ask something else",
    paused: "Unmute and talk",
    ended: "Call ended",
  };
  const setState = (s, label) => {
    state = s;
    vc.dataset.state = s;
    stateT.textContent = label;
    orb.setAttribute("aria-label", ORB_LABEL[s] || "Talk");
  };
  const hint = (text) => {
    cap.scrollTop = 0;
    cap.style.paddingBottom = "";
    sayEl.className = "vc-say is-hint";
    sayEl.textContent = text;
  };

  // The voice: the most natural English voice the device has (until the
  // cloned voice is connected).
  let voice = null;
  const pickVoice = () => {
    if (voice) return voice;
    const score = (v) =>
      (/natural|neural|premium|enhanced/i.test(v.name) ? 4 : 0) +
      (/google|samantha|daniel|aria|jenny|ava|serena|karen|moira|rishi/i.test(v.name) ? 2 : 0) +
      (v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase() ? 1 : 0) +
      (v.localService ? 0.5 : 0);
    const list = synth.getVoices().filter((v) => /^en([-_]|$)/i.test(v.lang));
    voice = list.sort((a, b) => score(b) - score(a))[0] || null;
    return voice;
  };
  if (synth.addEventListener) synth.addEventListener("voiceschanged", () => (voice = null));

  const stopRec = () => {
    if (rec) {
      const r = rec;
      rec = null;
      r.onend = null;
      try {
        r.abort();
      } catch (e) {}
    }
  };
  const stopSpeak = () => {
    turn++;
    clearInterval(walkT);
    synth.cancel();
  };

  // ---------- The call clock ----------
  const elapsed = () => (Date.now() - t0) / 1000;
  const drawClock = () => {
    const left = Math.max(0, CAP - elapsed());
    timerT.textContent = clock(Math.ceil(left));
    timerFill.style.strokeDashoffset = (CIRC * (1 - left / CAP)).toFixed(2);
    if (left <= 60 && !warned) {
      warned = true;
      timer.classList.add("is-low");
      warn.hidden = false;
      setTimeout(() => (warn.hidden = true), 7000);
    }
    if (left <= 0) finish();
  };

  const startListen = () => {
    if (!talk) return;
    stopSpeak();
    stopRec();
    if (muted) {
      setState("paused", "Mic off");
      return;
    }
    setState("listening", "Listening");
    if (!sayEl.classList.contains("is-hint")) sayEl.classList.add("is-past");
    meter.on();
    // The browser stops listening by itself after a few quiet seconds. In a
    // call that's only a pause (thinking, or after an answer), so listening
    // quietly starts again and the call stays on "Listening". If it keeps
    // stopping at once (a mic or service fault), it rests instead of looping.
    let quick = 0;
    const go = () => {
      const began = performance.now();
      rec = listen({
        onText: (t) => {
          you.textContent = t;
          you.classList.add("is-live");
          if (sayEl.classList.contains("is-hint")) hint("");
        },
        onError: (code) => {
          if (code === "no-speech") return;
          setState("idle", code === "not-allowed" ? "Microphone blocked" : "Voice stopped");
          hint(errText(code));
        },
        onEnd: (text) => {
          rec = null;
          if (!talk) return;
          if (text) return ask(text);
          if (state !== "listening" || muted) return;
          quick = performance.now() - began < 1500 ? quick + 1 : 0;
          if (quick >= 3) return setState("idle", "Tap the orb to talk");
          setTimeout(() => talk && state === "listening" && !rec && !muted && go(), 120);
        },
      });
      if (!rec) setState("idle", "Tap the orb to talk");
    };
    go();
  };

  const ask = (q) => {
    stopRec();
    stopSpeak();
    you.textContent = q;
    you.classList.remove("is-live");
    hint("");
    setState("thinking", "Thinking");
    waiting = true;
    setInput(q);
    submit();
  };

  // Captions: the words, then each one marked as it is spoken.
  let words = [];
  const markTo = (n) => {
    words.forEach((w, i) => w.classList.toggle("is-said", i <= n));
    const w = words[Math.min(n, words.length - 1)];
    if (!w) return;
    // The box scrolls only when the spoken line would reach the bottom
    // fade, and then always to the top of a line, so no line is ever cut.
    // Lines are read from the words themselves, in the box's own scroll
    // coordinates (it isn't the words' offsetParent).
    const origin = cap.getBoundingClientRect().top - cap.scrollTop;
    const tops = [];
    let cur = 0;
    words.forEach((x) => {
      const t = Math.round(x.getBoundingClientRect().top - origin);
      if (!tops.length || t > tops[tops.length - 1] + 2) tops.push(t);
      if (x === w) cur = tops.length - 1;
    });
    const h = w.getBoundingClientRect().height;
    const pitch = tops.length > 1 ? tops[1] - tops[0] : h;
    const room = cap.clientHeight - 18;
    const line = tops[cur];
    if (line >= cap.scrollTop && line + h <= cap.scrollTop + room) return;
    // Keep the line before it as context when there is room for both.
    const top = Math.max(0, tops[Math.max(0, cur - (room >= pitch * 2.5 ? 1 : 0))] - 1);
    // Near the end there may be too little below to scroll that far: add
    // the space, rather than stopping part-way through a line.
    const short = top - (cap.scrollHeight - cap.clientHeight);
    if (short > 0) cap.style.paddingBottom = 18 + short + 1 + "px";
    cap.scrollTo({ top, behavior: still() ? "auto" : "smooth" });
  };
  // Speaking (the cloned voice goes here).
  const speak = (text) => {
    stopSpeak();
    const my = turn;
    setState("speaking", "Speaking");
    sayEl.className = "vc-say";
    sayEl.textContent = "";
    words = [];
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (!part.trim()) return sayEl.append(part);
      const w = document.createElement("span");
      w.textContent = part;
      sayEl.append(w);
      words.push(w);
    });
    cap.scrollTop = 0;
    cap.style.paddingBottom = "";
    // A sentence ends at . ! or ? before a space, so "2.0" and emails stay whole.
    const sentences = text.split(/(?<=[.!?]["')\]]*)\s+/);
    let at = 0;
    sentences.forEach((s, i) => {
      const line = s.trim();
      if (!line) return;
      const first = at;
      const count = (line.match(/\S+/g) || []).length;
      at += count;
      const u = new SpeechSynthesisUtterance(line);
      const v = pickVoice();
      if (v) u.voice = v;
      u.lang = (v && v.lang) || lang;
      u.rate = 1.02;
      let heardBoundary = false;
      const lineWords = line.match(/\S+/g) || [];
      u.onstart = () => {
        if (my !== turn) return;
        markTo(first);
        meter.word(lineWords[0], u.rate);
        // Voices that don't report each word: walk the captions at a
        // speaking pace instead, until a word is reported.
        clearInterval(walkT);
        let k = 0;
        walkT = setInterval(() => {
          if (heardBoundary || my !== turn) return clearInterval(walkT);
          k = Math.min(count - 1, k + 1);
          markTo(first + k);
          meter.word(lineWords[k], u.rate);
        }, 330);
      };
      u.onboundary = (e) => {
        if (my !== turn || (e.name && e.name !== "word")) return;
        heardBoundary = true;
        const k = (line.slice(0, e.charIndex).match(/\S+/g) || []).length;
        markTo(first + k);
        meter.word(lineWords[k], u.rate);
      };
      const end = () => {
        if (my !== turn) return;
        clearInterval(walkT);
        markTo(first + count - 1);
        // Listen again only after the last sentence. (`at` is already the
        // full count here, since every sentence is queued up front.)
        if (i === sentences.length - 1 || first + count >= words.length)
          setTimeout(() => my === turn && startListen(), 450);
      };
      u.onend = end;
      u.onerror = (e) => {
        if (e.error !== "interrupted" && e.error !== "canceled") end();
      };
      synth.speak(u);
    });
  };

  // A reply aloud: its lead line, then what the chat shows under it as
  // cards, roles or contact details, since a listener can't see them.
  const clean = (t) => (t || "").replace(/\s+/g, " ").trim();
  const joinAnd = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
  const spoken = (n) => {
    const p = n.querySelector(".ag-content p");
    let lead = clean(p && p.textContent);
    const cards = [...n.querySelectorAll(".ag-card-text > b")].map((b) => clean(b.textContent)).filter(Boolean);
    const rows = [...n.querySelectorAll(".ag-xp-row")].map((r) =>
      [...r.children]
        .map((c) => clean(c.textContent))
        .filter(Boolean)
        .join(", ")
        .replace(/\s*[–-]\s*now$/i, " to now")
        .replace(/(\d{4})\s*[–-]\s*(\d{4})/, "$1 to $2"),
    );
    const info = [...n.querySelectorAll(".ag-info > span")].map((x) =>
      [...x.children]
        .map((c) => clean(c.textContent))
        .filter(Boolean)
        .join(". "),
    );
    const extra = [];
    if (cards.length) {
      lead = lead.replace(/\s*Tap [^.]*\.?$/i, "");
      if (cards.length > 1) extra.push(joinAnd(cards) + ". Their case studies are in the chat.");
      else extra.push((lead.includes(cards[0]) ? "" : cards[0] + ". ") + "Its case study is in the chat.");
    }
    rows.forEach((r) => extra.push(r + "."));
    info.forEach((r) => extra.push(r + "."));
    if (!extra.length) return lead;
    return (lead.replace(/:$/, ".") + " " + extra.join(" ")).trim();
  };

  // Replies arrive in the chat: read the newest one aloud.
  new MutationObserver((muts) => {
    if (!talk || !waiting) return;
    muts.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement) || !n.classList.contains("from-agent")) return;
        if (n.classList.contains("ag-typing")) {
          const l = n.querySelector(".ag-think-label");
          if (l) stateT.textContent = l.textContent;
          return;
        }
        waiting = false;
        const text = spoken(n);
        if (text) speak(text);
        else startListen();
      }),
    );
  }).observe(thread, { childList: true });

  const setMuted = (m) => {
    muted = m;
    vMic.setAttribute("aria-pressed", String(m));
    vMic.setAttribute("aria-label", m ? "Unmute the microphone" : "Mute the microphone");
  };
  const enter = () => {
    if (RESTING) {
      showNote("Voice is resting for today. You can still type, and I'll answer here.");
      return;
    }
    if (talk) return;
    if (dict) {
      cancelled = false;
      dict.abort();
    }
    clearTimeout(hideT);
    talk = true;
    setMuted(false);
    // iPhone only speaks after a tap has started speech once: start it now.
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      synth.speak(u);
    } catch (e) {}
    you.textContent = "";
    hint("Ask about my work, how I work, or where I've worked.");
    done.hidden = true;
    warn.hidden = true;
    warned = false;
    timer.classList.remove("is-low");
    vc.hidden = false;
    panel.classList.add("is-talking");
    talkBtn.hidden = true;
    timer.hidden = false;
    t0 = Date.now();
    drawClock();
    tickT = setInterval(drawClock, 1000);
    meter.attach(vc);
    ink.start();
    requestAnimationFrame(() => vc.classList.add("is-in"));
    startListen();
    // After the state has moved on: the controls are hidden while a call
    // that has ended is on screen, and a hidden button can't take focus.
    place(vMic);
  };
  // The call ends (End, or the time is up): a short summary that hands
  // over to the chat or to email.
  const finish = () => {
    if (!talk || state === "ended") return;
    clearInterval(tickT);
    waiting = false;
    stopRec();
    stopSpeak();
    meter.off();
    setState("ended", "Call ended");
    warn.hidden = true;
    done.hidden = false;
    timer.hidden = true;
    talkBtn.hidden = false;
    place(vc.querySelector(".vc-back"));
  };
  const leave = (toInput) => {
    if (!talk) return;
    talk = false;
    waiting = false;
    clearInterval(tickT);
    stopRec();
    stopSpeak();
    meter.detach(vc);
    ink.stop();
    meter.off();
    vc.classList.remove("is-in");
    panel.classList.remove("is-talking");
    timer.hidden = true;
    talkBtn.hidden = false;
    hideT = setTimeout(() => (vc.hidden = true), 320);
    if (toInput && !touch.matches) input.focus({ preventScroll: true });
    else if (!panel.inert) place(talkBtn);
  };

  talkBtn.addEventListener("click", () => {
    if (talk && state === "ended") leave(false);
    enter();
  });
  vc.querySelector(".vc-key").addEventListener("click", () => leave(true));
  vc.querySelector(".vc-end").addEventListener("click", finish);
  vc.querySelector(".vc-back").addEventListener("click", () => leave(true));
  orb.addEventListener("click", () => {
    if (state === "ended") return;
    if (state === "listening" && rec) return rec.stop();
    if (state === "thinking") return;
    if (state === "paused") setMuted(false);
    startListen();
  });
  vMic.addEventListener("click", () => {
    setMuted(!muted);
    if (muted) {
      stopRec();
      meter.off();
      if (state !== "speaking" && state !== "thinking") setState("paused", "Mic off");
    } else if (state !== "speaking" && state !== "thinking") startListen();
  });
  // Escape stops dictation or leaves the call first; a second Escape
  // closes the chat.
  panel.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && (talk || dict)) {
        e.stopPropagation();
        e.preventDefault();
        if (dict) {
          cancelled = true;
          dict.abort();
        } else leave(true);
      }
    },
    true,
  );
  // Closing the chat (or the page going to the background) ends talking.
  new MutationObserver(() => {
    if (panel.hidden || panel.inert || !panel.classList.contains("is-open")) {
      leave(false);
      if (dict) dict.abort();
    }
  }).observe(panel, { attributes: true, attributeFilter: ["hidden", "inert", "class"] });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave(false);
  });
})();
