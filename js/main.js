/*
  Page behaviour for the Lysogenic download site.

  To release a version: put its link in DOWNLOADS below. A platform with a link gets a live
  button; one without stays "Coming soon". Update PROGRESS as phases finish.
*/
const DOWNLOADS = {
  web: null,      // e.g. "https://lysogenic.vercel.app/play/" or an itch.io page
  windows: null,  // e.g. "https://github.com/StevenWidinata/Lysogenic/releases/download/v1.0/Lysogenic-Windows.zip"
  macos: null,
  mobile: null,
};

const PROGRESS = { built: 14, current: 15, total: 39 };

const PLATFORMS = [
  {
    id: "web", name: "Browser", first: true,
    note: "Play right in the tab. Nothing to install.",
    when: "First to arrive",
    live: "Play in browser",
    icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/></svg>',
  },
  {
    id: "windows", name: "Windows",
    note: "A desktop download for Windows PCs.",
    when: "Coming after the browser version",
    live: "Download for Windows",
    icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  },
  {
    id: "macos", name: "macOS",
    note: "A desktop download for Mac.",
    when: "Coming after the browser version",
    live: "Download for Mac",
    icon: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2 19h20"/></svg>',
  },
  {
    id: "mobile", name: "Android and iOS",
    note: "Phones and tablets, with touch controls.",
    when: "Coming later",
    live: "Get it on mobile",
    icon: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
  },
];

/* Organ palettes follow the game design doc where it names them (bloodstream, lungs, stomach, brain). */
const ORGANS = [
  { name: "Bloodstream", hub: true, built: true, a: "#f0a03c", b: "#3c0b14", b2: "#6e1522", mag: "×400",
    text: "The hub that joins every organ. Fast currents, and the quickest ride in town is a red blood cell." },
  { name: "Lungs", built: true, a: "#9cc8ec", b: "#3a2a3c", b2: "#7a5868", mag: "×200",
    text: "Air sacs swell with every breath. Mucus traps you, cilia sweep you back, and it all ends in a cough." },
  { name: "Heart", a: "#ff8a8a", b: "#3a0a16", b2: "#7d1a2c", mag: "×100",
    text: "Valves open on the beat. Get through all four chambers on one sequence." },
  { name: "Stomach", a: "#b8e04a", b: "#2a1428", b2: "#4a2b45", mag: "×150",
    text: "Acid rises and falls with meals. When dinner arrives, climb." },
  { name: "Intestines", a: "#e9b56a", b: "#2a1810", b2: "#5a3420", mag: "×600",
    text: "Gut bacteria pick sides, and friendly phages can join your cause." },
  { name: "Liver", a: "#e3b65a", b: "#2a0e0c", b2: "#5e2420", mag: "×300",
    text: "Detox cells break down anything that stays put, so you pass yourself off as a nutrient." },
  { name: "Kidneys", a: "#8fd0e0", b: "#24142c", b2: "#5a2f55", mag: "×500",
    text: "The filters reject the wrong size. Shrink or swell with your mutations to slip through." },
  { name: "Brain", a: "#f4f2ff", b: "#1e1a2c", b2: "#4d4766", mag: "×800",
    text: "Ride neuron signals and find a way past the blood-brain barrier." },
];

(function () {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  const hasGsap = typeof window.gsap !== "undefined";
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- nav ---------- */
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- hero HUD, wired to the background ---------- */
  const infectedEl = $("#infected"), hostsEl = $("#hosts"), hintEl = $("#hint");
  const bars = $$("#alert i"), meter = $("#alert");
  let shownInfected = 0;
  if (window.LysoField) {
    hostsEl.textContent = window.LysoField.hostCount;
    LysoField.on("hosts", (n) => { hostsEl.textContent = n; });
    LysoField.on("infect", (n) => {
      const total = Number(hostsEl.textContent) || 0;
      if (n > shownInfected && hasGsap && !reduce) {
        gsap.fromTo(infectedEl, { scale: 1.5 }, { scale: 1, duration: 0.4, ease: "back.out(3)", transformOrigin: "50% 60%" });
      }
      shownInfected = n;
      infectedEl.textContent = n;
      if (n === 0) hintEl.textContent = window.matchMedia("(hover: hover)").matches ? "Steer near a grey cell to slip inside" : "Tap anywhere to steer the germ";
      else if (n === total) hintEl.textContent = "Whole sample infected. The body is fighting back";
      else if (n === 1) hintEl.textContent = "You're in. Move fast and the immune cells notice";
    });
    let lastLevel = -1;
    LysoField.on("alert", (a) => {
      const level = Math.round(a * 5);
      if (level === lastLevel) return;
      lastLevel = level;
      bars.forEach((b, i) => b.classList.toggle("on", i < level));
      meter.classList.toggle("hot", level >= 3);
    });
  } else {
    $(".hud-game").hidden = true;
  }

  /* ---------- organs track ---------- */
  const track = $("#track");
  const seed = (n) => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };
  ORGANS.forEach((o, idx) => {
    const li = document.createElement("li");
    li.className = "organ" + (o.hub ? " is-hub" : "");
    li.style.setProperty("--b", o.b);
    li.style.setProperty("--b2", o.b2);

    const slide = document.createElement("div");
    slide.className = "slide";
    slide.setAttribute("aria-hidden", "true");
    const svg = svgEl("svg", { viewBox: "0 0 200 200" });
    const r = seed(idx * 97 + 13);
    for (let i = 0; i < 16; i++) {
      const cx = 20 + r() * 160, cy = 20 + r() * 160, rad = 6 + r() * 18;
      const c = svgEl("circle", {
        cx: cx.toFixed(1), cy: cy.toFixed(1), r: rad.toFixed(1),
        fill: o.a, "fill-opacity": (0.08 + r() * 0.16).toFixed(2),
        stroke: o.a, "stroke-opacity": (0.35 + r() * 0.45).toFixed(2), "stroke-width": 1,
      });
      c.classList.add("slide-cell");
      svg.appendChild(c);
    }
    slide.appendChild(svg);
    const bar = document.createElement("div");
    bar.className = "scalebar";
    bar.innerHTML = `<i></i><span>${o.mag}</span>`;
    slide.appendChild(bar);

    const copy = document.createElement("div");
    copy.className = "organ-copy";
    copy.innerHTML = `<h3>${o.name}</h3><p>${o.text}</p><p class="status${o.built ? " is-built" : ""}">${o.built ? "Built, in grey box" : "Planned"}</p>`;

    const inner = document.createElement("div");
    inner.className = "organ-inner";
    inner.append(slide, copy);
    li.appendChild(inner);
    track.appendChild(li);
  });

  /* ---------- downloads ---------- */
  const list = $("#platforms");
  PLATFORMS.forEach((p) => {
    const url = DOWNLOADS[p.id];
    const li = document.createElement("li");
    li.className = "platform" + (p.first ? " is-first" : "");
    li.innerHTML = `
      <span class="platform-icon" aria-hidden="true">${p.icon}</span>
      <h3 class="platform-name">${p.name}</h3>
      <p class="platform-note">${p.note}<span class="when">${url ? "Available now" : p.when}</span></p>`;
    let btn;
    if (url) {
      btn = document.createElement("a");
      btn.className = "btn btn-primary";
      btn.href = url;
      btn.textContent = p.live;
      if (p.id !== "web") btn.setAttribute("download", "");
    } else {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-soon";
      btn.disabled = true;
      btn.textContent = "Coming soon";
      btn.setAttribute("aria-label", `${p.name}: coming soon`);
    }
    li.appendChild(btn);
    list.appendChild(li);
  });

  const segs = $("#segments");
  segs.style.setProperty("--n", PROGRESS.total);
  for (let i = 1; i <= PROGRESS.total; i++) {
    const s = document.createElement("i");
    if (i <= PROGRESS.built) s.className = "done";
    else if (i === PROGRESS.current) s.className = "now";
    segs.appendChild(s);
  }
  $("#progress-label").textContent = `${PROGRESS.built} of ${PROGRESS.total} build phases done, phase ${PROGRESS.current} under way`;

  /* ---------- Lyso, the mascot ---------- */
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const heroSvg = $("#hero-lyso"), meetSvg = $("#meet-lyso");
  const lysos = [];
  let heroLyso = null, meetLyso = null;
  if (window.Lyso && heroSvg) {
    heroLyso = Lyso.mount(heroSvg, { mood: "happy", mode: "crawl" });
    lysos.push(heroLyso);
    const HERO_MOODS = ["happy", "determined", "sneaky", "dizzy", "happy"];
    let heroIdx = 0, lastPoke = 0, idleTimer = 0;
    const describe = (m) => heroSvg.setAttribute("aria-label", `Lyso, the germ you play, looking ${Lyso.MOODS[m].label.toLowerCase()}`);
    // tap: hop, change face, burst a few copies
    $(".hero-lyso").addEventListener("click", () => {
      heroIdx = (heroIdx + 1) % HERO_MOODS.length;
      heroLyso.setMood(HERO_MOODS[heroIdx]); describe(HERO_MOODS[heroIdx]);
      heroLyso.hop();
      lastPoke = Date.now();
      if (window.LysoField) { const r = heroSvg.getBoundingClientRect(); LysoField.swarm(r.left + r.width / 2, r.top + r.height * 0.35, 8); }
    });
    // it reacts to the game in the background: scared when the immune alert is high,
    // pleased when a cell is infected, asleep when nobody has moved for a while
    if (window.LysoField) {
      LysoField.on("alert", (a) => {
        if (Date.now() - lastPoke < 2500) return;
        if (a > 0.6 && heroLyso.mood !== "scared") { heroLyso.setMood("scared"); describe("scared"); }
        else if (a < 0.35 && heroLyso.mood === "scared") { heroLyso.setMood("happy"); describe("happy"); }
      });
      LysoField.on("infect", (n) => { if (n > 0 && heroLyso.mood !== "scared") heroLyso.hop(); });
    }
    const wake = () => {
      clearTimeout(idleTimer);
      if (heroLyso.mood === "sleepy") { heroLyso.setMood("happy"); describe("happy"); }
      idleTimer = setTimeout(() => { if (window.scrollY < window.innerHeight) { heroLyso.setMood("sleepy"); describe("sleepy"); } }, 14000);
    };
    ["pointermove", "keydown", "scroll", "touchstart"].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
    wake();
  }

  if (window.Lyso && meetSvg) {
    meetLyso = Lyso.mount(meetSvg, { mood: "happy", mode: "crawl" });
    lysos.push(meetLyso);
    const moodsEl = $("#moods"), momentEl = $("#meet-moment");
    const keys = Object.keys(Lyso.MOODS);
    keys.forEach((m, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mood";
      b.dataset.mood = m;
      b.setAttribute("aria-pressed", String(i === 0));
      b.innerHTML = `<svg viewBox="-58 -66 116 96" aria-hidden="true">${Lyso.svg({ R: 46, mode: "tuck", mood: m, retract: true })}</svg><span class="mood-name">${Lyso.MOODS[m].label}</span><span class="mood-when">${Lyso.MOODS[m].moment}</span>`;
      moodsEl.appendChild(b);
    });
    const setMeetMood = (m) => {
      meetLyso.setMood(m);
      $$(".mood", moodsEl).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mood === m)));
      momentEl.textContent = Lyso.MOODS[m].moment;
      meetSvg.setAttribute("aria-label", `Lyso looking ${Lyso.MOODS[m].label.toLowerCase()}`);
    };
    moodsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".mood");
      if (b) setMeetMood(b.dataset.mood);
    });
    $("#meet-hit").addEventListener("click", () => {
      setMeetMood(keys[(keys.indexOf(meetLyso.mood) + 1) % keys.length]);
      meetLyso.hop();
    });
    $$(".poses .seg").forEach((b) => b.addEventListener("click", () => {
      meetLyso.setPose(b.dataset.pose);
      $$(".poses .seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (hasGsap && !reduce) gsap.fromTo(meetSvg, { scale: 0.88 }, { scale: 1, duration: 0.7, ease: "elastic.out(1.1, 0.4)", transformOrigin: "50% 80%" });
    }));
  }

  // the eyes follow the cursor (or the last tap)
  if (lysos.length) {
    let px = window.innerWidth / 2, py = window.innerHeight / 2, raf = 0;
    const look = () => { raf = 0; lysos.forEach((l) => l.lookAt(px, py)); };
    window.addEventListener(fine ? "pointermove" : "pointerdown", (e) => {
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(look);
    }, { passive: true });
  }

  // the playful layer (smooth scroll, specimens, tilt, jelly buttons) once the page is built
  if (window.LysoFun) LysoFun.setup();

  /* ---------- hide or burst ---------- */
  const choiceSvg = $("#choice-svg"), host = $("#host"), copiesG = $("#copies"), note = $("#choice-note");
  const COPIES = 10;
  for (let i = 0; i < COPIES; i++) {
    const g = svgEl("g", { class: "copy" });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
      g.appendChild(svgEl("line", { class: "copy-spike", x1: Math.cos(a) * 7, y1: Math.sin(a) * 7, x2: Math.cos(a) * 13, y2: Math.sin(a) * 13 }));
      g.appendChild(svgEl("circle", { class: "copy-tip", cx: Math.cos(a) * 14.5, cy: Math.sin(a) * 14.5, r: 2.8 }));
    }
    g.appendChild(svgEl("path", { class: "copy-body", d: "M0-9 7.8-4.5v9L0 9-7.8 4.5v-9Z" }));
    copiesG.appendChild(g);
  }
  const copies = $$(".copy", copiesG);
  const NOTES = {
    hide: "<strong>The lysogenic cycle.</strong> Your DNA sleeps inside the cell, safe and silent. You spread slowly. It's where the game gets its name.",
    burst: "<strong>The lytic cycle.</strong> The cell pops into a swarm of copies of you. Send them after other cells, or throw them at a macrophage as a decoy.",
  };
  let choice = "hide";
  function setChoice(next, instant) {
    choice = next;
    $$(".mech-choice .seg").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.choice === next)));
    note.innerHTML = NOTES[next];
    choiceSvg.classList.toggle("is-hidden", next === "hide");
    choiceSvg.setAttribute("aria-label", next === "hide"
      ? "A host cell, glowing mint, with the germ's DNA asleep inside it"
      : "The host cell has burst into ten copies of the germ");
    const d = instant || reduce || !hasGsap ? 0 : 1;
    if (!hasGsap) {
      host.style.opacity = next === "hide" ? 1 : 0;
      copies.forEach((c) => (c.style.opacity = next === "burst" ? 1 : 0));
      return;
    }
    gsap.killTweensOf([host, copies, ".host-dna"]);
    if (next === "hide") {
      gsap.to(copies, { x: 0, y: 0, scale: 0.2, opacity: 0, rotation: 0, duration: 0.5 * d, ease: "power2.in", stagger: 0.02 * d });
      gsap.to(host, { scale: 1, opacity: 1, duration: 0.6 * d, delay: 0.25 * d, ease: "back.out(1.6)", transformOrigin: "50% 50%" });
      gsap.fromTo(".host-dna", { scaleX: 1.6, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.8 * d, delay: 0.5 * d, ease: "power3.out", transformOrigin: "50% 50%" });
    } else {
      const tl = gsap.timeline();
      tl.to(host, { scale: 1.08, duration: 0.25 * d, ease: "power1.in", transformOrigin: "50% 50%" })
        .to(host, { scale: 1.3, opacity: 0, duration: 0.25 * d, ease: "power2.out" })
        .fromTo(copies, { x: 0, y: 0, scale: 0.3, opacity: 0, rotation: 0 }, {
          x: (i) => Math.cos((i / COPIES) * Math.PI * 2 + 0.3) * (110 + (i % 3) * 26),
          y: (i) => Math.sin((i / COPIES) * Math.PI * 2 + 0.3) * (110 + (i % 3) * 26),
          scale: (i) => 1.3 + (i % 2) * 0.35,
          rotation: (i) => (i % 2 ? 1 : -1) * (60 + i * 18),
          opacity: 1,
          duration: 0.9 * d, ease: "expo.out", stagger: 0.015 * d,
        }, "<0.05");
    }
  }
  $$(".mech-choice .seg").forEach((b) => b.addEventListener("click", () => { if (b.dataset.choice !== choice) setChoice(b.dataset.choice); }));
  setChoice("hide", true);

  /* ---------- the body learns you ---------- */
  const germG = $("#germ"), abG = $("#antibodies"), learnNote = $("#learn-note");
  // Lyso's spike tips: the same four shapes as the game's receptor locks
  const SHAPES = [
    { name: "round", tip: "knob" },
    { name: "triangle", tip: "barb" },
    { name: "square", tip: "key" },
    { name: "crescent", tip: "hook" },
  ];
  let shapeIdx = 0;
  function drawSpikes(mood = "determined") {
    if (!window.Lyso) return;
    const k = SHAPES[shapeIdx].tip;
    germG.innerHTML = Lyso.svg({ R: 40, y: -4, mode: "tuck", mood, spikes: [k, k, k] });
  }
  drawSpikes();
  const AB = 8;
  const abs = [];
  for (let i = 0; i < AB; i++) {
    const g = svgEl("g", {});
    g.appendChild(svgEl("path", { class: "ab", d: "M0 18V2M0 2-9-10M0 2 9-10" }));
    abG.appendChild(g);
    abs.push({ g, a: (i / AB) * Math.PI * 2 + 0.2, r: 170 });
  }
  const placeAb = () => abs.forEach((o) => {
    const x = Math.cos(o.a) * o.r, y = Math.sin(o.a) * o.r;
    const deg = (o.a * 180) / Math.PI + 90; // arms point at the germ
    o.g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`);
  });
  placeAb();
  let closeIn;
  function startCloseIn() {
    if (!hasGsap) return;
    closeIn && closeIn.kill();
    closeIn = gsap.to(abs, {
      r: 92, duration: reduce ? 0.01 : 7, ease: "power1.inOut", stagger: { each: 0.25, from: "random" }, onUpdate: placeAb,
      onComplete: () => { learnNote.textContent = `Spike: ${SHAPES[shapeIdx].name}. Antibodies locked on. Mutate.`; drawSpikes("scared"); },
    });
  }
  $("#mutate").addEventListener("click", () => {
    shapeIdx = (shapeIdx + 1) % SHAPES.length;
    drawSpikes("sneaky");
    learnNote.textContent = `Spike: ${SHAPES[shapeIdx].name}. Antibodies lost track of you.`;
    if (!hasGsap) return;
    closeIn && closeIn.kill();
    if (!reduce) gsap.fromTo("#germ", { scale: 0.85 }, { scale: 1, duration: 0.5, ease: "back.out(3)", transformOrigin: "50% 50%" });
    gsap.to(abs, {
      r: 200, a: (i, o) => o.a + (Math.random() - 0.5) * 0.8,
      duration: reduce ? 0.01 : 0.8, ease: "power3.out", onUpdate: placeAb,
      onComplete: () => {
        learnNote.textContent = `Spike: ${SHAPES[shapeIdx].name}. Antibodies closing in.`;
        drawSpikes("determined");
        startCloseIn();
      },
    });
  });

  if (!hasGsap) return;

  /* ---------- motion ---------- */
  const start = () => {
    // hero load: the wordmark rises in letter by letter, the HUD decodes
    const word = new SplitText(".wordmark", { type: "chars", charsClass: "char", aria: "auto" });
    if (!reduce) {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(word.chars, { yPercent: 70, opacity: 0, rotation: (i) => (i % 2 ? 6 : -6), duration: 1.3, stagger: 0.045 }, 0.15)
        .from(".lede", { y: 16, opacity: 0, duration: 1 }, 0.55)
        .from(".actions > *", { y: 12, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.7)
        .from(".hud-game, .hero-scale, .viewfinder", { opacity: 0, duration: 1.2 }, 0.9);
      $$("[data-scramble]").forEach((el, i) => scramble(el, 0.5 + i * 0.25));

      // letters swell like cells as the cursor passes over them
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        const chars = word.chars;
        const wm = $(".wordmark");
        let mx = -9999, my = -9999, raf = 0, centers = null;
        // letter centres relative to the wordmark, measured once (and again on resize) so moving the mouse never forces layout
        const measure = () => {
          // offsets ignore transforms, so the entrance animation can't skew the measurement
          centers = chars.map((c) => [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]);
        };
        window.addEventListener("resize", () => { centers = null; });
        window.addEventListener("pointermove", (e) => {
          mx = e.clientX; my = e.clientY;
          if (!raf) raf = requestAnimationFrame(swell);
        }, { passive: true });
        const swell = () => {
          raf = 0;
          if (!centers) measure();
          const base = wm.getBoundingClientRect();
          for (let i = 0; i < chars.length; i++) {
            const c = chars[i];
            const d = Math.hypot(base.left + centers[i][0] - mx, base.top + centers[i][1] - my);
            const k = Math.max(0, 1 - d / 260);
            c.style.fontVariationSettings = `"opsz" 144, "SOFT" 100, "WONK" 1, "wght" ${Math.round(650 + k * 150)}`;
            c.style.color = k > 0.55 ? "var(--mint)" : "";
          }
        };
      }
    }

    // section titles rise out of a slot
    $$(".section-title").forEach((t) => {
      const split = new SplitText(t, { type: "lines", linesClass: "line", aria: "auto" });
      if (reduce) return;
      const inner = split.lines.map((l) => { const s = document.createElement("span"); s.style.display = "block"; s.append(...l.childNodes); l.appendChild(s); return s; });
      gsap.from(inner, { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: t, start: "top 85%", once: true } });
    });

    // the intro paragraph is read at scroll pace
    // aria "none": words stay as plain text, since aria-label is not allowed on a <p>
    const rt = new SplitText(".reveal-text", { type: "words", wordsClass: "word", aria: "none" });
    if (!reduce) {
      gsap.to(rt.words, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".reveal-text", start: "top 80%", end: "bottom 45%", scrub: 1 } });
    } else {
      gsap.set(rt.words, { opacity: 1 });
    }

    // the background dims once you leave the hero so reading stays easy
    gsap.to("#field", { opacity: 0.62, ease: "none", scrollTrigger: { trigger: ".play", start: "top bottom", end: "top 30%", scrub: true } });

    // heartbeat trace draws itself as you scroll; the lungs breathe while visible
    const ecg = $(".ecg-line");
    const len = ecg.getTotalLength();
    gsap.set(ecg, { strokeDasharray: len, strokeDashoffset: reduce ? 0 : len });
    if (!reduce) {
      gsap.to(ecg, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: ".rhythm-visual", start: "top 85%", end: "bottom 40%", scrub: 0.6 } });
      const breathe = gsap.to(".sacs circle", { scale: 1.14, duration: 2.2, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: { each: 0.12, from: "center" }, paused: true });
      const bpm = $("#bpm");
      const beat = gsap.timeline({ repeat: -1, paused: true })
        .to(".ecg-line", { strokeWidth: 3, duration: 0.12, ease: "power2.out" })
        .to(".ecg-line", { strokeWidth: 2, duration: 0.5, ease: "power2.in" })
        .call(() => { bpm.textContent = 70 + Math.round(Math.random() * 5); }, null, 0.83);
      ScrollTrigger.create({
        trigger: ".rhythm-visual", start: "top bottom", end: "bottom top",
        onToggle: (self) => { self.isActive ? (breathe.play(), beat.play()) : (breathe.pause(), beat.pause()); },
      });
      ScrollTrigger.create({ trigger: ".learn-visual", start: "top 75%", once: true, onEnter: startCloseIn });
    } else {
      startCloseIn();
    }

    // organs: on wide screens the row slides sideways while the section is pinned
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
      const distance = () => Math.max(0, track.offsetWidth - document.documentElement.clientWidth);
      const tween = gsap.to(track, {
        x: () => -distance(), ease: "none",
        scrollTrigger: { trigger: ".organs", pin: ".organs-pin", start: "top top", end: () => "+=" + distance(), scrub: 0.8, invalidateOnRefresh: true },
      });
      if (window.LysoFun) LysoFun.organs(tween);
      $$(".slide svg", track).forEach((s) => {
        gsap.fromTo(s, { rotation: -25 }, { rotation: 25, ease: "none", scrollTrigger: { trigger: s, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
      });
    });

    // build progress fills in once
    if (!reduce) {
      gsap.from("#segments i.done, #segments i.now", { scaleY: 0, transformOrigin: "50% 100%", duration: 0.5, ease: "power3.out", stagger: 0.04, scrollTrigger: { trigger: ".progress", start: "top 85%", once: true } });
    }

    if (window.LysoFun) LysoFun.scroll();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  };

  function scramble(el, delay) {
    const target = el.textContent;
    const glyphs = "ACGTUacgtu0123456789×";
    let frame = 0;
    const total = 28;
    el.textContent = "";
    setTimeout(function tick() {
      frame++;
      const done = Math.floor((frame / total) * target.length);
      let out = target.slice(0, done);
      for (let i = done; i < target.length; i++) out += target[i] === " " ? " " : glyphs[(Math.random() * glyphs.length) | 0];
      el.textContent = out;
      if (frame < total) setTimeout(tick, 32);
      else el.textContent = target;
    }, delay * 1000);
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  else window.addEventListener("load", start);
})();
