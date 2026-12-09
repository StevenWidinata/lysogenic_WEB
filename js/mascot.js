/*
  Lyso, the mascot: the germ you play in Lysogenic.
  Ported from the game's concept sheet (lysogenic/docs/art/virus-concept.html, virus()),
  recoloured to the site's mint. Eyes are grouped so they can blink and follow the cursor.

  Lyso.svg(opts)  -> markup for one <g>, origin at the body centre, y down
  Lyso.mount(svgEl, opts) -> a live Lyso: setMood(), setPose(), lookAt(), blink(), hop()
*/
window.Lyso = (function () {
  "use strict";

  const C = { ink: "#24122e", mint: "#8cf2c7", hi: "#d2fbe9", lo: "#4fcf9d", deep: "#2f9c74", white: "#ffffff", blush: "#ff8a7a", sun: "#ffd23f" };
  const TIP = { knob: "#ffd23f", barb: "#ff6b5b", key: "#8b6cff", hook: "#4cc3ff" };
  const r2 = (n) => Math.round(n * 100) / 100;
  const pol = (a, r) => [r2(Math.cos((a * Math.PI) / 180) * r), r2(Math.sin((a * Math.PI) / 180) * r)];
  let uid = 0;

  const MOODS = {
    happy: { label: "Happy", moment: "Safe inside a cell" },
    sneaky: { label: "Sneaky", moment: "Creeping past a patrol" },
    scared: { label: "Scared", moment: "Spotted" },
    determined: { label: "Determined", moment: "Lining up a spike" },
    sleepy: { label: "Asleep", moment: "Hiding in a cell for good" },
    dizzy: { label: "Dizzy", moment: "Hit by a cough" },
  };

  function roundedPoly(points, rad) {
    let d = "";
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const p = points[i], a = points[(i - 1 + n) % n], b = points[(i + 1) % n];
      const ta = Math.hypot(a[0] - p[0], a[1] - p[1]), tb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const p1 = [p[0] + ((a[0] - p[0]) * rad) / ta, p[1] + ((a[1] - p[1]) * rad) / ta];
      const p2 = [p[0] + ((b[0] - p[0]) * rad) / tb, p[1] + ((b[1] - p[1]) * rad) / tb];
      d += (i ? " L " : "M ") + r2(p1[0]) + " " + r2(p1[1]) + " Q " + r2(p[0]) + " " + r2(p[1]) + " " + r2(p2[0]) + " " + r2(p2[1]);
    }
    return d + " Z";
  }

  function tip(kind, s, sw) {
    const st = `fill="${TIP[kind]}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"`;
    switch (kind) {
      case "knob": return `<circle r="${r2(s)}" ${st}/><circle cx="${r2(-s * 0.35)}" cy="${r2(-s * 0.35)}" r="${r2(s * 0.28)}" fill="#fff" opacity="0.8"/>`;
      case "barb": return `<path d="${roundedPoly([[0, -s * 1.25], [s * 1.1, s * 0.75], [-s * 1.1, s * 0.75]], s * 0.25)}" ${st}/>`;
      case "key": return `<rect x="${r2(-s * 0.95)}" y="${r2(-s * 0.95)}" width="${r2(s * 1.9)}" height="${r2(s * 1.9)}" rx="${r2(s * 0.35)}" ${st}/>`;
      case "hook": return `<path d="M ${r2(-s * 1.05)} ${r2(s * 0.2)} A ${r2(s * 1.05)} ${r2(s * 1.05)} 0 1 1 ${r2(s * 1.05)} ${r2(s * 0.2)} L ${r2(s * 0.45)} ${r2(s * 0.2)} A ${r2(s * 0.45)} ${r2(s * 0.45)} 0 1 0 ${r2(-s * 0.45)} ${r2(s * 0.2)} Z" ${st}/>`;
    }
    return "";
  }

  function eyes(R, mood) {
    const sw = Math.max(1.6, R * 0.055);
    const ex = R * 0.3, ey = R * 0.08, rx = R * 0.2, ry = R * 0.26;
    let s = "";
    for (const side of [-1, 1]) {
      const cx = side * ex;
      if (mood === "sleepy") {
        s += `<path d="M ${r2(cx - rx)} ${r2(ey)} Q ${r2(cx)} ${r2(ey + ry * 0.7)} ${r2(cx + rx)} ${r2(ey)}" fill="none" stroke="${C.ink}" stroke-width="${r2(sw)}" stroke-linecap="round"/>`;
        continue;
      }
      if (mood === "dizzy") {
        let sp = `M ${r2(cx)} ${r2(ey)}`;
        for (let t = 0; t < 4 * Math.PI; t += 0.4) sp += ` L ${r2(cx + (Math.cos(t) * rx * t) / (4 * Math.PI))} ${r2(ey + (Math.sin(t) * ry * t) / (4 * Math.PI))}`;
        s += `<g class="ly-eye"><ellipse cx="${r2(cx)}" cy="${r2(ey)}" rx="${r2(rx)}" ry="${r2(ry)}" fill="${C.white}" stroke="${C.ink}" stroke-width="${r2(sw)}"/><path class="ly-spiral" d="${sp}" fill="none" stroke="${C.ink}" stroke-width="${r2(sw * 0.7)}" stroke-linecap="round"/></g>`;
        continue;
      }
      const big = mood === "scared" ? 1.12 : 1;
      const pr = R * (mood === "scared" ? 0.07 : 0.11);
      const py = ey + (mood === "sneaky" ? ry * 0.2 : 0);
      // the pupil group moves with lookAt(); its reach is stored for the controller
      s += `<g class="ly-eye"><ellipse cx="${r2(cx)}" cy="${r2(ey)}" rx="${r2(rx * big)}" ry="${r2(ry * big)}" fill="${C.white}" stroke="${C.ink}" stroke-width="${r2(sw)}"/>`;
      s += `<g class="ly-pupil" data-rx="${r2(rx * 0.45)}" data-ry="${r2(ry * 0.4)}"><circle cx="${r2(cx)}" cy="${r2(py)}" r="${r2(pr)}" fill="${C.ink}"/><circle cx="${r2(cx - pr * 0.35)}" cy="${r2(py - pr * 0.4)}" r="${r2(pr * 0.35)}" fill="#fff"/></g>`;
      if (mood === "sneaky") s += `<path d="M ${r2(cx - rx - sw)} ${r2(ey - ry - sw)} L ${r2(cx + rx + sw)} ${r2(ey - ry - sw)} L ${r2(cx + rx + sw)} ${r2(ey - ry * 0.05)} L ${r2(cx - rx - sw)} ${r2(ey - ry * 0.05)} Z" fill="${C.mint}"/><line x1="${r2(cx - rx * 0.95)}" y1="${r2(ey - ry * 0.05)}" x2="${r2(cx + rx * 0.95)}" y2="${r2(ey - ry * 0.05)}" stroke="${C.ink}" stroke-width="${r2(sw)}" stroke-linecap="round"/>`;
      if (mood === "determined") {
        const inner = -side;
        s += `<path d="M ${r2(cx - rx - sw)} ${r2(ey - ry - sw * 2)} L ${r2(cx + rx + sw)} ${r2(ey - ry - sw * 2)} L ${r2(cx + rx + sw)} ${r2(ey - ry * (inner > 0 ? 0.1 : 0.55))} L ${r2(cx - rx - sw)} ${r2(ey - ry * (inner > 0 ? 0.55 : 0.1))} Z" fill="${C.mint}"/>` +
          `<line x1="${r2(cx - rx * 1.05)}" y1="${r2(ey - ry * (inner > 0 ? 0.55 : 0.1))}" x2="${r2(cx + rx * 1.05)}" y2="${r2(ey - ry * (inner > 0 ? 0.1 : 0.55))}" stroke="${C.ink}" stroke-width="${r2(sw * 1.1)}" stroke-linecap="round"/>`;
      }
      s += "</g>";
    }
    if (mood !== "scared") for (const side of [-1, 1]) s += `<ellipse cx="${r2(side * R * 0.55)}" cy="${r2(R * 0.36)}" rx="${r2(R * 0.11)}" ry="${r2(R * 0.06)}" fill="${C.blush}" opacity="0.55"/>`;
    const my = R * 0.43;
    if (mood === "happy") s += `<path d="M ${r2(-R * 0.1)} ${r2(my)} Q 0 ${r2(my + R * 0.11)} ${r2(R * 0.1)} ${r2(my)}" fill="none" stroke="${C.ink}" stroke-width="${r2(sw)}" stroke-linecap="round"/>`;
    if (mood === "scared") s += `<ellipse cx="0" cy="${r2(my + R * 0.02)}" rx="${r2(R * 0.06)}" ry="${r2(R * 0.08)}" fill="${C.ink}"/>`;
    if (mood === "determined") s += `<line x1="${r2(-R * 0.08)}" y1="${r2(my + R * 0.03)}" x2="${r2(R * 0.08)}" y2="${r2(my + R * 0.03)}" stroke="${C.ink}" stroke-width="${r2(sw)}" stroke-linecap="round"/>`;
    if (mood === "dizzy") s += `<path d="M ${r2(-R * 0.12)} ${r2(my + R * 0.04)} q ${r2(R * 0.06)} ${r2(-R * 0.06)} ${r2(R * 0.12)} 0 t ${r2(R * 0.12)} 0" fill="none" stroke="${C.ink}" stroke-width="${r2(sw * 0.8)}" stroke-linecap="round"/>`;
    if (mood === "sleepy") s += `<g class="ly-zzz" fill="${C.white}" font-family="Fraunces, Georgia, serif" font-weight="700"><text x="${r2(R * 0.75)}" y="${r2(-R * 0.75)}" font-size="${r2(R * 0.32)}">z</text><text x="${r2(R * 1.0)}" y="${r2(-R * 1.05)}" font-size="${r2(R * 0.24)}">z</text></g>`;
    return s;
  }

  /** The virus. Origin = body centre, y down. */
  function svg(o) {
    o = o || {};
    const id = ++uid;
    const R = o.R || 50;
    const sw = r2(Math.max(2, R * 0.07));
    const mode = o.mode || "crawl";
    const out = [];

    const hipY = R * 1.28;
    const legs = [];
    for (const side of [-1, 1]) for (const layer of ["back", "front"]) {
      const hx = side * (layer === "front" ? 0.24 : 0.12) * R;
      let knee, foot;
      if (mode === "crawl") {
        knee = layer === "front" ? [side * 0.78 * R, hipY - 0.12 * R] : [side * 0.5 * R, hipY - 0.04 * R];
        foot = layer === "front" ? [side * 0.98 * R, hipY + 0.62 * R] : [side * 0.66 * R, hipY + 0.55 * R];
      } else if (mode === "crouch") {
        knee = layer === "front" ? [side * 0.95 * R, hipY - 0.42 * R] : [side * 0.62 * R, hipY - 0.32 * R];
        foot = layer === "front" ? [side * 1.05 * R, hipY + 0.3 * R] : [side * 0.72 * R, hipY + 0.24 * R];
      } else if (mode === "tuck") {
        knee = [side * (layer === "front" ? 0.46 : 0.3) * R, hipY + 0.14 * R];
        foot = [side * (layer === "front" ? 0.28 : 0.14) * R, hipY + 0.3 * R];
      } else {
        const sp = layer === "front" ? 0.3 : 0.12;
        knee = [side * sp * R, hipY + 0.6 * R];
        foot = [side * sp * 0.6 * R + side * 0.12 * R, hipY + 1.15 * R];
      }
      legs.push({ side, layer, hip: [hx, hipY], knee, foot });
    }

    const lw = R * 0.15;
    const drawLeg = (l) => {
      const back = l.layer === "back";
      const col = back ? C.deep : C.lo;
      const d = mode === "swim"
        ? `M ${r2(l.hip[0])} ${r2(l.hip[1])} C ${r2(l.hip[0] + l.side * R * 0.35)} ${r2(l.hip[1] + R * 0.3)}, ${r2(l.knee[0] - l.side * R * 0.25)} ${r2(l.knee[1] + R * 0.2)}, ${r2(l.foot[0])} ${r2(l.foot[1])}`
        : `M ${r2(l.hip[0])} ${r2(l.hip[1])} Q ${r2(l.knee[0])} ${r2(l.knee[1] - R * 0.08)} ${r2(l.foot[0])} ${r2(l.foot[1])}`;
      let s = `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${r2(lw * (back ? 0.85 : 1) + sw * 2)}" stroke-linecap="round"/>`;
      s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${r2(lw * (back ? 0.85 : 1))}" stroke-linecap="round"/>`;
      if (mode === "swim") {
        s += `<circle cx="${r2(l.foot[0])}" cy="${r2(l.foot[1])}" r="${r2(R * 0.09)}" fill="${C.sun}" stroke="${C.ink}" stroke-width="${r2(sw * 0.8)}"/>`;
      } else {
        const fr = back ? 0.85 : 1;
        s += `<ellipse cx="${r2(l.foot[0] + l.side * R * 0.04)}" cy="${r2(l.foot[1])}" rx="${r2(R * 0.16 * fr)}" ry="${r2(R * 0.1 * fr)}" fill="${C.sun}" stroke="${C.ink}" stroke-width="${r2(sw * 0.85)}"/>`;
      }
      return s;
    };
    out.push(`<g class="ly-legs-back">${legs.filter((l) => l.layer === "back").map(drawLeg).join("")}</g>`);

    // neck: striped spring and plate
    const nw = R * 0.36;
    out.push(`<rect x="${r2(-nw / 2)}" y="${r2(R * 0.78)}" width="${r2(nw)}" height="${r2(R * 0.44)}" rx="${r2(R * 0.08)}" fill="${C.lo}" stroke="${C.ink}" stroke-width="${sw}"/>`);
    for (let i = 1; i <= 2; i++) out.push(`<line x1="${r2(-nw / 2 + sw / 2)}" y1="${r2(R * 0.78 + i * R * 0.15)}" x2="${r2(nw / 2 - sw / 2)}" y2="${r2(R * 0.78 + i * R * 0.15)}" stroke="${C.ink}" stroke-width="${r2(sw * 0.7)}"/>`);
    out.push(`<rect x="${r2(-R * 0.36)}" y="${r2(R * 1.18)}" width="${r2(R * 0.72)}" height="${r2(R * 0.18)}" rx="${r2(R * 0.09)}" fill="${C.sun}" stroke="${C.ink}" stroke-width="${sw}"/>`);

    // spikes behind the body
    const sockets = [-90, -138, -42];
    const spikes = o.spikes || ["knob", "barb", "hook"];
    const sp = [];
    sockets.forEach((ang, i) => {
      const k = spikes[i];
      const base = pol(ang, R * 0.82);
      if (!k) {
        sp.push(`<circle cx="${base[0]}" cy="${base[1]}" r="${r2(R * 0.09)}" fill="${C.lo}" stroke="${C.ink}" stroke-width="${r2(sw * 0.8)}"/>`);
        return;
      }
      const len = o.retract ? 1.02 : 1.42;
      const t = pol(ang, R * len);
      sp.push(`<line x1="${base[0]}" y1="${base[1]}" x2="${t[0]}" y2="${t[1]}" stroke="${C.ink}" stroke-width="${r2(R * 0.1 + sw * 2)}" stroke-linecap="round"/>`);
      sp.push(`<line x1="${base[0]}" y1="${base[1]}" x2="${t[0]}" y2="${t[1]}" stroke="${C.lo}" stroke-width="${r2(R * 0.1)}" stroke-linecap="round"/>`);
      sp.push(`<g transform="translate(${t[0]} ${t[1]}) rotate(${ang + 90})">${tip(k, R * 0.17, sw)}</g>`);
    });
    out.push(`<g class="ly-spikes">${sp.join("")}</g>`);

    // body: a soft gem with a lit top facet and a shaded lower one
    const hex = [-90, -30, 30, 90, 150, 210].map((a) => { const p = pol(a, R); return [p[0], r2(p[1] * 0.9)]; });
    const bodyD = roundedPoly(hex, R * 0.3);
    const c = [0, -R * 0.06];
    out.push(`<path d="${bodyD}" fill="${C.mint}" stroke="${C.ink}" stroke-width="${r2(sw * 1.15)}" stroke-linejoin="round"/>`);
    out.push(`<clipPath id="lyb${id}"><path d="${bodyD}"/></clipPath>`);
    out.push(`<g clip-path="url(#lyb${id})">` +
      `<path d="M ${r2(hex[5][0])} ${r2(hex[5][1])} L ${r2(hex[0][0])} ${r2(hex[0][1] - R)} L ${r2(hex[1][0])} ${r2(hex[1][1])} L ${r2(c[0] + R * 0.25)} ${r2(c[1] - R * 0.2)} L ${r2(c[0] - R * 0.25)} ${r2(c[1] - R * 0.2)} Z" fill="${C.hi}" opacity="0.75"/>` +
      `<path d="M ${r2(hex[1][0] + R)} ${r2(hex[1][1])} L ${r2(hex[2][0])} ${r2(hex[2][1])} L ${r2(hex[3][0])} ${r2(hex[3][1] + R)} L ${r2(R * 0.1)} ${r2(R * 0.55)} Z" fill="${C.lo}" opacity="0.55"/></g>`);
    out.push(`<path d="${bodyD}" fill="none" stroke="${C.ink}" stroke-width="${r2(sw * 1.15)}" stroke-linejoin="round"/>`);
    out.push(`<ellipse cx="${r2(-R * 0.45)}" cy="${r2(-R * 0.5)}" rx="${r2(R * 0.13)}" ry="${r2(R * 0.07)}" transform="rotate(-35 ${r2(-R * 0.45)} ${r2(-R * 0.5)})" fill="#fff" opacity="0.9"/>`);
    out.push(`<g class="ly-face">${eyes(R, o.mood || "happy")}</g>`);
    out.push(`<g class="ly-legs-front">${legs.filter((l) => l.layer === "front").map(drawLeg).join("")}</g>`);

    return `<g class="lyso" transform="translate(${o.x || 0} ${o.y || 0}) rotate(${o.rot || 0})">${out.join("")}</g>`;
  }

  /* viewBoxes that frame each pose with R = 50 */
  const VIEW = { crawl: "-86 -96 172 208", crouch: "-86 -96 172 184", tuck: "-74 -96 148 180", swim: "-86 -96 172 230" };

  /** Draw a live Lyso into an <svg>. */
  function mount(el, opts) {
    const state = Object.assign({ mood: "happy", mode: "crawl", spikes: ["knob", "barb", "hook"] }, opts || {});
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let look = [0, 0], pupils = [];
    const render = () => {
      el.setAttribute("viewBox", VIEW[state.mode] || VIEW.crawl);
      el.innerHTML = svg({ R: 50, mood: state.mood, mode: state.mode, spikes: state.spikes, retract: state.mode === "tuck" });
      pupils = Array.from(el.querySelectorAll(".ly-pupil"));
      applyLook();
    };
    const applyLook = () => pupils.forEach((p) => {
      p.setAttribute("transform", `translate(${r2(look[0] * p.dataset.rx)} ${r2(look[1] * p.dataset.ry)})`);
    });
    const api = {
      el,
      get mood() { return state.mood; },
      setMood(m, pop = true) {
        if (m === state.mood) return;
        state.mood = m; render();
        if (pop && !reduce && window.gsap) gsap.fromTo(el, { scale: 0.9 }, { scale: 1, duration: 0.6, ease: "elastic.out(1.2, 0.4)", transformOrigin: "50% 70%" });
      },
      setPose(p) { if (p !== state.mode) { state.mode = p; render(); } },
      setSpikes(s) { state.spikes = s; render(); },
      /** look toward a point in viewport pixels */
      lookAt(x, y) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 240);
        look = [(dx / d) * k, (dy / d) * k];
        applyLook();
      },
      blink() {
        if (reduce || !window.gsap) return;
        const eyesEls = el.querySelectorAll(".ly-eye");
        if (!eyesEls.length) return;
        gsap.timeline().to(eyesEls, { scaleY: 0.08, duration: 0.07, ease: "power2.in", transformOrigin: "50% 50%" })
          .to(eyesEls, { scaleY: 1, duration: 0.12, ease: "power2.out" });
      },
      hop() {
        if (reduce || !window.gsap) return;
        gsap.timeline()
          .to(el, { scaleX: 1.1, scaleY: 0.86, y: 6, duration: 0.12, ease: "power2.out", transformOrigin: "50% 100%" })
          .to(el, { scaleX: 0.94, scaleY: 1.08, y: -34, duration: 0.28, ease: "power2.out" })
          .to(el, { scaleX: 1, scaleY: 1, y: 0, duration: 0.55, ease: "bounce.out" });
      },
    };
    render();
    if (!reduce) {
      // blink every few seconds, sometimes twice
      const loop = () => {
        setTimeout(() => {
          if (!document.hidden && state.mood !== "sleepy" && state.mood !== "dizzy") {
            api.blink();
            if (Math.random() < 0.25) setTimeout(api.blink, 260);
          }
          loop();
        }, 2200 + Math.random() * 3200);
      };
      loop();
    }
    return api;
  }

  return { svg, mount, MOODS, VIEW, colors: C };
})();
