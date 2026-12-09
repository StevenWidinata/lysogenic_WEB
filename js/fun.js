/*
  The playful layer: smooth scrolling, 3D specimens that pop in as you scroll, tilting cards,
  jelly buttons, cells that divide between sections, a germ that climbs the progress rail,
  and swarms of copies bursting out.

  main.js calls LysoFun.setup() once the page is built, LysoFun.scroll() when fonts are ready
  (to create the ScrollTriggers in page order), and LysoFun.organs(tween) for the sideways row.
*/
window.LysoFun = (function () {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let lenis = null;
  let uid = 0;

  /* ---------- 3D specimens, drawn as shaded SVG "toys" ---------- */
  function specimenSVG(type) {
    const id = "sp" + uid++;
    switch (type) {
      case "germ":
        return `<svg viewBox="-64 -64 128 128">
          <defs>
            <radialGradient id="${id}b" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#fffdf7"/><stop offset=".45" stop-color="#f3ebdd"/><stop offset="1" stop-color="#bba890"/></radialGradient>
            <radialGradient id="${id}t" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#e6fff5"/><stop offset=".5" stop-color="#8cf2c7"/><stop offset="1" stop-color="#2f9c74"/></radialGradient>
          </defs>
          <g stroke="#d8c8b2" stroke-width="5" stroke-linecap="round" fill="none">
            <path d="M-14 26q-8 14-20 18"/><path d="M14 26q8 14 20 18"/>
            <path d="M0-30v-14"/><path d="M-26 -15l-12 -7"/><path d="M26 -15l12 -7"/>
          </g>
          <circle cx="0" cy="-48" r="9" fill="url(#${id}t)"/><circle cx="-42" cy="-24" r="9" fill="url(#${id}t)"/><circle cx="42" cy="-24" r="9" fill="url(#${id}t)"/>
          <path d="M0-32 27.7-16v32L0 32-27.7 16v-32Z" fill="url(#${id}b)" stroke="rgba(60,20,40,.28)" stroke-width="2" stroke-linejoin="round"/>
          <ellipse cx="-11" cy="-17" rx="8" ry="4.5" fill="#fff" opacity=".7" transform="rotate(-30 -11 -17)"/>
          <ellipse cx="-9" cy="2" rx="4.6" ry="6.2" fill="#1a0a14"/><ellipse cx="9" cy="2" rx="4.6" ry="6.2" fill="#1a0a14"/>
          <circle cx="-7.6" cy="-0.6" r="1.6" fill="#fff"/><circle cx="10.4" cy="-0.6" r="1.6" fill="#fff"/>
          <ellipse cx="-17" cy="12" rx="4.5" ry="2.6" fill="#ff8a8a" opacity=".45"/><ellipse cx="17" cy="12" rx="4.5" ry="2.6" fill="#ff8a8a" opacity=".45"/>
        </svg>`;
      case "rbc":
        return `<svg viewBox="-60 -60 120 120">
          <defs>
            <radialGradient id="${id}o" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#ef6a7e"/><stop offset=".5" stop-color="#b3304a"/><stop offset="1" stop-color="#5e1020"/></radialGradient>
            <radialGradient id="${id}i" cx="60%" cy="66%" r="70%"><stop offset="0" stop-color="#c6445c"/><stop offset="1" stop-color="#6e1626"/></radialGradient>
          </defs>
          <circle r="50" fill="url(#${id}o)"/>
          <ellipse cx="2" cy="3" rx="25" ry="23" fill="url(#${id}i)"/>
          <path d="M-34-22a42 42 0 0 1 36-20" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".35"/>
        </svg>`;
      case "infected":
        return `<svg viewBox="-64 -64 128 128">
          <defs>
            <radialGradient id="${id}c" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#e9fff6"/><stop offset=".45" stop-color="#8cf2c7"/><stop offset="1" stop-color="#2a8a66"/></radialGradient>
            <radialGradient id="${id}n" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#7fe6bb"/><stop offset="1" stop-color="#1f6e50"/></radialGradient>
          </defs>
          <path d="M0-52C30-50 54-30 54 0S30 54 2 52-50 34-52 2-30-54 0-52Z" fill="url(#${id}c)" stroke="#2a8a66" stroke-width="2"/>
          <ellipse cx="-30" cy="18" rx="8" ry="4" fill="#3fae84" opacity=".5" transform="rotate(30 -30 18)"/>
          <ellipse cx="28" cy="-22" rx="9" ry="4.5" fill="#3fae84" opacity=".5" transform="rotate(-20 28 -22)"/>
          <circle cx="4" cy="4" r="20" fill="url(#${id}n)"/>
          <path d="M-8 4q4-8 8 0t8 0" stroke="#f2fff9" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          <ellipse cx="-20" cy="-26" rx="12" ry="6" fill="#fff" opacity=".55" transform="rotate(-32 -20 -26)"/>
        </svg>`;
      case "antibody":
        return `<svg viewBox="-60 -60 120 120">
          <g fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 47V5M3 5-25-27M3 5 31-27" stroke="#9a4a3e" stroke-width="15"/>
            <path d="M0 44V2M0 2-28-30M0 2 28-30" stroke="#ffb4a2" stroke-width="15"/>
            <path d="M-3 40V2M-3 0-29-26M-3 0 25-31" stroke="#fff3ee" stroke-width="4" opacity=".7"/>
          </g>
          <circle cx="-28" cy="-30" r="9" fill="#ffd6c9"/><circle cx="28" cy="-30" r="9" fill="#ffd6c9"/>
        </svg>`;
      case "neutrophil":
        return `<svg viewBox="-64 -64 128 128">
          <defs>
            <radialGradient id="${id}w" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ece2ea"/><stop offset="1" stop-color="#9f8aa6"/></radialGradient>
            <radialGradient id="${id}k" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#c2a8e6"/><stop offset="1" stop-color="#5b3f86"/></radialGradient>
          </defs>
          <path d="M0-50c12 0 16 8 26 8s20 14 18 26 8 18 4 28-14 12-18 22-20 12-30 10-18 6-28 0-12-16-20-24-8-22-2-32 4-20 14-26 16-12 36-12Z" fill="url(#${id}w)" stroke="#9f8aa6" stroke-width="1.5"/>
          <circle cx="-12" cy="-4" r="13" fill="url(#${id}k)"/><circle cx="10" cy="-12" r="11" fill="url(#${id}k)"/><circle cx="8" cy="14" r="12" fill="url(#${id}k)"/>
          <ellipse cx="-20" cy="-30" rx="12" ry="6" fill="#fff" opacity=".7" transform="rotate(-30 -20 -30)"/>
          <ellipse cx="-8" cy="-6" rx="3.4" ry="4.6" fill="#1a0a14"/><ellipse cx="8" cy="-6" rx="3.4" ry="4.6" fill="#1a0a14"/>
          <path d="M-12 -14l7 3M12 -14l-7 3" stroke="#1a0a14" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`;
      case "dna": {
        let a = "", b = "", rungs = "";
        for (let i = 0; i <= 40; i++) {
          const x = -54 + i * 2.7, y = Math.sin(i / 40 * Math.PI * 3) * 18;
          a += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
          b += (i ? "L" : "M") + x.toFixed(1) + " " + (-y).toFixed(1);
          if (i % 4 === 2) rungs += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}V${(-y).toFixed(1)}"/>`;
        }
        return `<svg viewBox="-64 -40 128 80">
          <g stroke="#f3ebdd" stroke-opacity=".5" stroke-width="3" stroke-linecap="round">${rungs}</g>
          <path d="${b}" fill="none" stroke="#3a1a2c" stroke-width="10" stroke-linecap="round" transform="translate(2 3)"/>
          <path d="${b}" fill="none" stroke="#f3ebdd" stroke-width="8" stroke-linecap="round"/>
          <path d="${a}" fill="none" stroke="#2f9c74" stroke-width="10" stroke-linecap="round" transform="translate(2 3)"/>
          <path d="${a}" fill="none" stroke="#8cf2c7" stroke-width="8" stroke-linecap="round"/>
          <path d="${a}" fill="none" stroke="#e6fff5" stroke-width="2" stroke-linecap="round" opacity=".7" transform="translate(-1 -2)"/>
        </svg>`;
      }
    }
    return "";
  }

  function renderSpecimens() {
    $$(".specimen").forEach((el) => {
      el.innerHTML = `<span class="sp-pop"><span class="sp-shadow"></span><span class="sp-float">${specimenSVG(el.dataset.type)}</span></span>`;
    });
    const railGerm = $("#rail-germ");
    if (railGerm) railGerm.innerHTML = specimenSVG("germ");
  }

  /* ---------- smooth scrolling ---------- */
  function startLenis() {
    if (reduce || typeof window.Lenis === "undefined" || typeof window.gsap === "undefined") return;
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: { offset: 0, duration: 1.4 } });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- jelly buttons ---------- */
  function jelly() {
    if (typeof window.gsap === "undefined") return;
    const targets = $$(".btn:not(.btn-soon), .nav-cta, .seg");
    targets.forEach((el) => {
      const squash = () => !reduce && gsap.to(el, { scaleX: 1.08, scaleY: 0.9, duration: 0.12, ease: "power2.out", overwrite: "auto" });
      const release = () => !reduce && gsap.to(el, { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1.1, 0.32)", overwrite: "auto" });
      el.addEventListener("pointerdown", squash);
      el.addEventListener("pointerup", release);
      el.addEventListener("pointerleave", release);
      el.addEventListener("pointercancel", release);
    });
    // the main call to action bursts a few copies of the germ
    $$(".btn-primary").forEach((el) => el.addEventListener("click", () => {
      if (!window.LysoField) return;
      const r = el.getBoundingClientRect();
      LysoField.swarm(r.left + r.width / 2, r.top + r.height / 2, 10, Math.PI * 1.2);
    }));
  }

  /* ---------- 3D tilt with a light sheen ---------- */
  function tilt() {
    if (!hover || reduce || typeof window.gsap === "undefined") return;
    $$(".mech-visual, .organ-inner, .hud-game").forEach((el) => {
      el.classList.add("tilt");
      const max = el.classList.contains("hud-game") ? 10 : 9;
      const rx = gsap.quickTo(el, "rotationX", { duration: 0.6, ease: "power3.out" });
      const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3.out" });
      gsap.set(el, { transformPerspective: 900 });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        ry((px - 0.5) * max * 2);
        rx(-(py - 0.5) * max * 2);
        el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", () => { rx(0); ry(0); });
    });
  }

  /* ---------- 3D wordmark: the extrusion leans away from the cursor ---------- */
  function extrude() {
    const wm = $(".wordmark");
    if (!wm || !hover || reduce || typeof window.gsap === "undefined") return;
    const ext = { x: 0.5, y: 1 };
    const apply = () => { wm.style.setProperty("--ex", ext.x.toFixed(3) + "px"); wm.style.setProperty("--ey", ext.y.toFixed(3) + "px"); };
    const tx = gsap.quickTo(ext, "x", { duration: 0.8, ease: "power3.out", onUpdate: apply });
    const ty = gsap.quickTo(ext, "y", { duration: 0.8, ease: "power3.out", onUpdate: apply });
    window.addEventListener("pointermove", (e) => {
      if (window.scrollY > window.innerHeight) return;
      tx(-(e.clientX / window.innerWidth - 0.5) * 2.2);
      ty(0.55 - (e.clientY / window.innerHeight - 0.5) * 1.6);
    }, { passive: true });
  }

  /* ---------- specimens: click to squash and burst ---------- */
  function pokeSpecimens() {
    $$(".specimen").forEach((el) => {
      const body = $(".sp-float", el);
      el.addEventListener("pointerdown", () => {
        if (typeof window.gsap !== "undefined" && !reduce) {
          gsap.timeline()
            .to(body, { scaleX: 1.25, scaleY: 0.75, duration: 0.1, ease: "power2.out" })
            .to(body, { scaleX: 1, scaleY: 1, duration: 0.9, ease: "elastic.out(1.2, 0.3)" });
        }
        if (window.LysoField) {
          const r = el.getBoundingClientRect();
          LysoField.swarm(r.left + r.width / 2, r.top + r.height / 2, 9);
        }
      });
    });
  }

  /* ---------- progress rail ---------- */
  function railClicks() {
    $$(".rail-node").forEach((a) => a.addEventListener("click", (e) => {
      if (!lenis) return;
      e.preventDefault();
      lenis.scrollTo(a.dataset.target === "#top" ? 0 : a.dataset.target, { duration: 1.6 });
    }));
  }

  function setup() {
    renderSpecimens();
    startLenis();
    jelly();
    tilt();
    extrude();
    pokeSpecimens();
    railClicks();
  }

  /* ---------- everything tied to scrolling ---------- */
  function scroll() {
    if (typeof window.gsap === "undefined") return;

    // the hero word bursts apart as you scroll away from it
    const chars = $$(".wordmark .char");
    if (chars.length && !reduce) {
      gsap.to(chars, {
        x: () => rand(-260, 260), y: () => rand(-420, -120),
        rotationX: () => rand(-120, 120), rotationY: () => rand(-120, 120), rotation: () => rand(-50, 50),
        scale: () => rand(0.3, 0.8), transformPerspective: 700, ease: "power1.in", immediateRender: false,
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 20%", scrub: 1.2 },
      });
      gsap.to(".lede, .actions", { y: -80, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "20% top", end: "75% top", scrub: 1 } });
    }

    // specimens: pop in, drift at their own depth, sway with scroll speed
    $$(".specimen").forEach((el) => {
      const pop = $(".sp-pop", el), body = $(".sp-float", el);
      const depth = parseFloat(el.dataset.depth || "1");
      if (reduce) return;
      gsap.set(pop, { scale: 0, rotation: -50 });
      ScrollTrigger.create({
        trigger: el, start: "top 92%",
        onEnter: () => gsap.to(pop, { scale: 1, rotation: 0, duration: 1.4, ease: "elastic.out(1, 0.42)", overwrite: true }),
        onLeaveBack: () => gsap.to(pop, { scale: 0, rotation: -50, duration: 0.35, ease: "power2.in", overwrite: true }),
      });
      gsap.to(el, { y: () => -160 * depth, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      const bob = rand(2, 3), delay = rand(0, 2);
      gsap.to(body, { y: -12, duration: bob, ease: "sine.inOut", yoyo: true, repeat: -1, delay });
      gsap.to($(".sp-shadow", el), { scale: 0.8, opacity: 0.6, duration: bob, ease: "sine.inOut", yoyo: true, repeat: -1, delay });
    });
    if (lenis) {
      const bodies = $$(".specimen .sp-float");
      const setters = bodies.map((b) => gsap.quickTo(b, "rotation", { duration: 0.5, ease: "power2.out" }));
      const dirs = bodies.map((_, i) => (i % 2 ? 1 : -1));
      gsap.ticker.add(() => {
        const v = clamp(lenis.velocity * 0.9, -22, 22);
        setters.forEach((set, i) => set(v * dirs[i]));
      });
    }

    // how it plays: panels swing up in 3D, copy rises after them
    if (!reduce) {
      $$(".mech-stage").forEach((st) => {
        gsap.fromTo(st, { rotationX: 32, y: 110, opacity: 0, transformPerspective: 1100, transformOrigin: "50% 100%" },
          { rotationX: 0, y: 0, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: st, start: "top 95%", end: "top 45%", scrub: 1 } });
      });
      $$(".mech-copy").forEach((c) => {
        gsap.from(c.children, { y: 48, opacity: 0, stagger: 0.06, ease: "power2.out", scrollTrigger: { trigger: c, start: "top 90%", end: "top 55%", scrub: 1 } });
      });
    }

    // cell division between sections
    $$(".divider").forEach((d) => {
      const a = $$(".div-a", d), b = $$(".div-b", d);
      const outer = $$(".div-outer circle", d), inner = $$(".div-inner circle", d), nuc = $$(".div-nuc", d);
      const tl = gsap.timeline({ scrollTrigger: { trigger: d, start: "top 85%", end: "bottom 35%", scrub: 1 } });
      tl.to(a, { attr: { cx: -150 }, ease: "power2.inOut" }, 0)
        .to(b, { attr: { cx: 150 }, ease: "power2.inOut" }, 0)
        .to(outer, { attr: { r: 44 }, ease: "power2.inOut" }, 0)
        .to(inner, { attr: { r: 38 }, ease: "power2.inOut" }, 0)
        .to(nuc, { attr: { r: 12 }, ease: "power2.inOut" }, 0)
        .fromTo($(".divider-label", d), { opacity: 0, y: 12 }, { opacity: 1, y: 0, ease: "power2.out" }, 0.5);
      if (reduce) tl.progress(1);
    });

    // downloads: rows flip down into place, and a swarm bursts as you arrive
    if (!reduce) {
      gsap.set(".platform", { opacity: 0 });
      ScrollTrigger.batch(".platform", {
        start: "top 92%", once: true,
        onEnter: (rows) => gsap.fromTo(rows, { rotationX: -75, opacity: 0, transformOrigin: "50% 0%", transformPerspective: 900 },
          { rotationX: 0, opacity: 1, duration: 1, stagger: 0.1, ease: "back.out(1.5)" }),
      });
    }
    let lastSwarm = 0;
    ScrollTrigger.create({
      trigger: "#download", start: "top 60%",
      onEnter: () => {
        if (!window.LysoField || Date.now() - lastSwarm < 4000) return;
        lastSwarm = Date.now();
        LysoField.swarm(window.innerWidth / 2, window.innerHeight + 20, 28, 1.6, -Math.PI / 2);
      },
    });

    // the progress rail: a germ climbs down the page and infects each section it reaches
    const rail = $("#rail");
    if (rail) {
      const nodes = $$(".rail-node", rail), germ = $("#rail-germ"), fill = $("#rail-fill");
      let marks = [];
      const measure = () => {
        const max = ScrollTrigger.maxScroll(window) || 1;
        marks = nodes.map((n) => {
          const t = n.dataset.target === "#top" ? 0 : clamp(($(n.dataset.target).getBoundingClientRect().top + window.scrollY) / max, 0, 1);
          n.style.top = (t * 100).toFixed(2) + "%";
          return t;
        });
      };
      const update = (p) => {
        germ.style.top = (p * 100).toFixed(2) + "%";
        fill.style.transform = `scaleY(${p.toFixed(4)})`;
        nodes.forEach((n, i) => {
          const on = p >= marks[i] - 0.004;
          n.classList.toggle("is-on", on);
          if (on && i === marks.filter((m) => p >= m - 0.004).length - 1) n.setAttribute("aria-current", "true");
          else n.removeAttribute("aria-current");
        });
      };
      ScrollTrigger.create({ start: 0, end: "max", onRefresh: (self) => { measure(); update(self.progress); }, onUpdate: (self) => update(self.progress) });
      gsap.to(germ, { rotation: 360, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.5 } });
    }
  }

  /* ---------- organ row: cards curve like they're on the inside of a vessel ---------- */
  function organs(tween) {
    if (reduce) return;
    $$(".organ").forEach((li) => {
      gsap.timeline({ scrollTrigger: { trigger: li, containerAnimation: tween, start: "left right", end: "right left", scrub: true } })
        .fromTo(li, { rotationY: -24, z: -90, transformPerspective: 1300 }, { rotationY: 0, z: 0, ease: "none" })
        .to(li, { rotationY: 24, z: -90, ease: "none" });
    });
  }

  return { setup, scroll, organs, get lenis() { return lenis; } };
})();
