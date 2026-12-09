/*
  The living background: a slice of the host's bloodstream.
  - Red blood cells tumble along with the flow.
  - Grey host cells drift; when the germ (you) gets close it slips inside and they turn mint.
  - A couple of neutrophils wander, and start chasing the germ when the immune alert rises.
  - Moving fast is loud: it raises the alert. Infecting a cell raises it too.
  With no pointer (touch, or the mouse resting), the germ plays on its own like an arcade attract mode.
*/
(function () {
  "use strict";

  const canvas = document.getElementById("field");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fineMQ = window.matchMedia("(hover: hover) and (pointer: fine)");

  const MINT = "140, 242, 199";
  const CREAM = "243, 235, 221";
  const TAU = Math.PI * 2;

  let W = 0, H = 0, DPR = 1;
  let rbcs = [], hosts = [], immunes = [], specks = [], pops = [], minis = [];
  let lastT = 0, running = true, time = 0;
  let lastScroll = window.scrollY;
  let alert = 0;
  let allInfectedAt = 0;

  const listeners = { infect: [], alert: [], hosts: [] };
  const emit = (name, v) => listeners[name].forEach((fn) => fn(v));

  const pointer = { x: -9999, y: -9999, active: false, lastMove: 0, speed: 0 };
  const germ = { x: 0, y: 0, vx: 0, vy: 0, look: 0, wanderTarget: null, inside: null };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- setup ---------- */
  function hostCount() {
    return Math.round(clamp((W * H) / 72000, 8, 18));
  }

  function makeRbc(anywhere) {
    const d = rand(0.35, 1);
    return {
      x: anywhere ? rand(-40, W + 40) : -60,
      y: rand(-40, H + 40),
      r: rand(10, 24) * (0.6 + d * 0.6),
      d,
      vx: rand(14, 34) * d,
      phase: rand(0, TAU),
      spin: rand(-0.4, 0.4),
      rot: rand(0, TAU),
      tumble: rand(0.2, 0.7),
      px: 0, py: 0,
    };
  }

  function makeHost(i, n) {
    // spread hosts over a loose grid so they don't clump
    const cols = Math.ceil(Math.sqrt((n * W) / H));
    const rows = Math.ceil(n / cols);
    const cx = (i % cols) + 0.5, cy = Math.floor(i / cols) + 0.5;
    return {
      x: (cx / cols) * W + rand(-W / cols / 3, W / cols / 3),
      y: (cy / rows) * H + rand(-H / rows / 3, H / rows / 3),
      r: rand(22, 38) * (W < 640 ? 0.8 : 1),
      d: rand(0.6, 1),
      vx: rand(-4, 4), vy: rand(-3, 3),
      phase: rand(0, TAU),
      progress: 0,
      infected: false,
      glow: 0,
      heal: 0,
    };
  }

  function makeImmune() {
    return {
      x: rand(0, W), y: rand(0, H),
      vx: rand(-10, 10), vy: rand(-10, 10),
      r: rand(15, 19),
      phase: rand(0, TAU),
      heading: rand(0, TAU),
    };
  }

  function makeSpeck() {
    return { x: rand(0, W), y: rand(0, H), r: rand(0.6, 1.8), d: rand(0.2, 1), vx: rand(6, 20), phase: rand(0, TAU) };
  }

  function populate() {
    const n = hostCount();
    hosts = Array.from({ length: n }, (_, i) => makeHost(i, n));
    rbcs = Array.from({ length: Math.round(clamp((W * H) / 42000, 12, 34)) }, () => makeRbc(true));
    immunes = Array.from({ length: W < 640 ? 1 : 2 }, makeImmune);
    specks = Array.from({ length: Math.round(clamp((W * H) / 22000, 20, 70)) }, makeSpeck);
    germ.x = W * 0.62; germ.y = H * 0.45;
    emit("hosts", n);
    emit("infect", 0);
  }

  function resize() {
    const oldW = W, oldH = H;
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // only rebuild the scene when the size really changed (mobile URL bars fire resize constantly)
    if (!oldW || Math.abs(W - oldW) > 80 || Math.abs(H - oldH) > 200) populate();
  }

  /* ---------- input ---------- */
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    if (pointer.active) pointer.speed = Math.min(2400, pointer.speed + Math.hypot(dx, dy));
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.active = true; pointer.lastMove = performance.now();
  }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer.active = false; });
  window.addEventListener("blur", () => { pointer.active = false; });
  // a tap sends the germ there for a moment
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    germ.wanderTarget = { x: e.clientX, y: e.clientY, until: performance.now() + 2500 };
  }, { passive: true });

  window.addEventListener("scroll", () => {
    const dy = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    if (reduceMQ.matches || Math.abs(dy) > 600) return;
    // the fluid slides past as you scroll, nearer things faster
    for (const c of rbcs) c.y -= dy * 0.32 * c.d;
    for (const c of hosts) c.y -= dy * 0.22 * c.d;
    for (const s of specks) s.y -= dy * 0.4 * s.d;
    for (const m of immunes) m.y -= dy * 0.22;
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) { lastT = performance.now(); requestAnimationFrame(frame); }
  });

  /* ---------- simulation ---------- */
  function wrapY(o, pad) {
    if (o.y < -pad) o.y += H + pad * 2;
    else if (o.y > H + pad) o.y -= H + pad * 2;
  }
  function wrapX(o, pad) {
    if (o.x < -pad) o.x += W + pad * 2;
    else if (o.x > W + pad) o.x -= W + pad * 2;
  }

  function nearestUninfected(x, y) {
    let best = null, bd = Infinity;
    for (const h of hosts) {
      if (h.infected || h.y < 0 || h.y > H || h.x < 0 || h.x > W) continue;
      const d = Math.hypot(h.x - x, h.y - y);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  function step(dt, now) {
    const slow = reduceMQ.matches ? 0.25 : 1;
    const sdt = dt * slow;
    time += sdt;

    // germ target: the pointer, a tap, or its own idea
    const steering = pointer.active && fineMQ.matches && now - pointer.lastMove < 5000;
    let tx, ty, stiff;
    if (steering) {
      tx = pointer.x; ty = pointer.y; stiff = 60;
    } else if (germ.wanderTarget && germ.wanderTarget.until > now) {
      tx = germ.wanderTarget.x; ty = germ.wanderTarget.y; stiff = 14;
    } else {
      const h = nearestUninfected(germ.x, germ.y);
      if (h) { tx = h.x; ty = h.y; } else { tx = W * 0.5 + Math.cos(time * 0.2) * W * 0.3; ty = H * 0.5 + Math.sin(time * 0.33) * H * 0.3; }
      stiff = 3;
    }
    const ax = (tx - germ.x) * stiff - germ.vx * (steering ? 14 : 4.5);
    const ay = (ty - germ.y) * stiff - germ.vy * (steering ? 14 : 4.5);
    germ.vx += ax * dt; germ.vy += ay * dt;
    if (!steering) {
      const sp = Math.hypot(germ.vx, germ.vy), max = 70 * slow;
      if (sp > max) { germ.vx *= max / sp; germ.vy *= max / sp; }
    }
    germ.x += germ.vx * dt; germ.y += germ.vy * dt;
    const gs = Math.hypot(germ.vx, germ.vy);
    if (gs > 8) germ.look = Math.atan2(germ.vy, germ.vx);

    // alert: pointer speed is noise; it fades on its own
    const noise = pointer.speed / Math.max(dt, 1 / 120) / 9000;
    pointer.speed = 0;
    alert = clamp(alert + noise * dt * 3 - dt * 0.07, 0, 1);

    // red blood cells
    for (const c of rbcs) {
      c.x += (c.vx * slow + Math.sin(time * 0.5 + c.phase) * 4) * dt;
      c.y += Math.sin(time * 0.7 + c.phase) * 9 * c.d * sdt;
      c.rot += c.spin * sdt;
      // part around the germ
      const dx = c.x - germ.x, dy = c.y - germ.y, dist = Math.hypot(dx, dy), reach = 110;
      if (dist < reach && dist > 0.1) {
        const f = (1 - dist / reach) ** 2 * 220;
        c.px += (dx / dist) * f * dt; c.py += (dy / dist) * f * dt;
      }
      c.px *= 0.92; c.py *= 0.92;
      c.x += c.px * dt * 6; c.y += c.py * dt * 6;
      if (c.x > W + 60) { Object.assign(c, makeRbc(false)); }
      wrapY(c, 60);
    }

    // host cells and infection
    let infectedCount = 0;
    for (const h of hosts) {
      h.x += (h.vx + Math.sin(time * 0.3 + h.phase) * 3) * sdt;
      h.y += (h.vy + Math.cos(time * 0.25 + h.phase) * 3) * sdt;
      wrapX(h, 60); wrapY(h, 60);
      const d = Math.hypot(h.x - germ.x, h.y - germ.y);
      if (!h.infected) {
        if (d < h.r + 16) {
          h.progress += dt / 0.85;
          if (h.progress >= 1) {
            h.infected = true; h.progress = 1; h.glow = 1;
            alert = clamp(alert + 0.12, 0, 1);
            pops.push({ x: h.x, y: h.y, r: h.r, t: 0 });
          }
        } else {
          h.progress = Math.max(0, h.progress - dt * 0.6);
        }
      } else {
        h.glow = Math.max(0, h.glow - dt * 0.8);
        infectedCount++;
      }
      if (h.heal > 0) {
        h.heal -= dt;
        if (h.heal <= 0) { h.infected = false; h.progress = 0; }
      }
    }
    if (infectedCount !== step.lastCount) { emit("infect", infectedCount); step.lastCount = infectedCount; }

    // when the whole sample is infected, the body slowly recovers so the game can go on
    if (infectedCount === hosts.length && hosts.length) {
      if (!allInfectedAt) allInfectedAt = now;
      else if (now - allInfectedAt > 6000) {
        hosts.forEach((h, i) => { h.heal = 0.4 + i * 0.35; });
        allInfectedAt = 0;
      }
    }

    // neutrophils wander; when alert is high they come for the germ
    for (const m of immunes) {
      const dx = germ.x - m.x, dy = germ.y - m.y, dist = Math.hypot(dx, dy) || 1;
      let want;
      if (alert > 0.45) {
        want = Math.atan2(dy, dx);
      } else {
        m.heading += Math.sin(time * 0.6 + m.phase) * 0.6 * sdt;
        want = m.heading;
      }
      const speed = (alert > 0.45 ? 40 + alert * 60 : 16) * slow;
      m.vx += (Math.cos(want) * speed - m.vx) * dt * 1.4;
      m.vy += (Math.sin(want) * speed - m.vy) * dt * 1.4;
      if (dist < m.r + 22) { m.vx -= (dx / dist) * 30 * dt; m.vy -= (dy / dist) * 30 * dt; }
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (alert <= 0.45) { m.heading = Math.atan2(m.vy, m.vx); }
      wrapX(m, 40); wrapY(m, 40);
    }

    for (const s of specks) {
      s.x += s.vx * s.d * sdt; s.y += Math.sin(time + s.phase) * 3 * sdt;
      wrapX(s, 4); wrapY(s, 4);
    }

    // swarm copies (from a burst): fly out, slow down, wiggle, fade
    for (const m of minis) {
      m.t += dt;
      m.vx *= 1 - dt * 1.4; m.vy *= 1 - dt * 1.4;
      m.vy -= 14 * dt; // they drift upward like they're swimming off
      m.x += (m.vx + Math.sin(m.t * 7 + m.phase) * 18) * dt;
      m.y += m.vy * dt;
      m.rot += m.spin * dt;
    }
    minis = minis.filter((m) => m.t < m.life);

    for (const p of pops) p.t += dt;
    pops = pops.filter((p) => p.t < 1.1);

    emit("alert", alert);
  }

  /* ---------- drawing ---------- */
  function membranePath(x, y, r, phase, wobble, points) {
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * TAU;
      const k = 1 + Math.sin(a * 3 + time * 0.9 + phase) * wobble + Math.sin(a * 5 - time * 0.7 + phase * 2) * wobble * 0.6;
      const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawRbc(c) {
    const alpha = 0.22 + c.d * 0.5;
    const squash = 0.55 + Math.abs(Math.sin(time * c.tumble + c.phase)) * 0.45;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.scale(1, squash);
    const g = ctx.createRadialGradient(0, 0, c.r * 0.1, 0, 0, c.r);
    g.addColorStop(0, `rgba(120, 30, 48, ${alpha * 0.55})`);
    g.addColorStop(0.55, `rgba(150, 38, 58, ${alpha * 0.8})`);
    g.addColorStop(0.85, `rgba(176, 52, 70, ${alpha})`);
    g.addColorStop(1, `rgba(176, 52, 70, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, c.r, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawHost(h) {
    const wob = 0.045;
    // infected cells: soft mint body
    if (h.infected) {
      const g = ctx.createRadialGradient(h.x, h.y - h.r * 0.2, h.r * 0.1, h.x, h.y, h.r * 1.05);
      g.addColorStop(0, `rgba(${MINT}, ${0.34 + h.glow * 0.3})`);
      g.addColorStop(1, `rgba(${MINT}, 0.08)`);
      membranePath(h.x, h.y, h.r, h.phase, wob, 36);
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(${MINT}, 0.9)`; ctx.stroke();
      if (h.glow > 0) {
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r * (1.1 + (1 - h.glow) * 0.6), 0, TAU);
        ctx.strokeStyle = `rgba(${MINT}, ${h.glow * 0.5})`; ctx.lineWidth = 1; ctx.stroke();
      }
      // nucleus with the germ's DNA coiled up inside
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.36, 0, TAU);
      ctx.fillStyle = `rgba(${MINT}, 0.32)`; ctx.fill();
      ctx.beginPath();
      const n = h.r * 0.24;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, px = h.x - n + t * n * 2, py = h.y + Math.sin(t * TAU * 1.5 + time * 1.6 + h.phase) * n * 0.35;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "rgba(225, 255, 242, 0.95)"; ctx.lineWidth = 1.6; ctx.stroke();
    } else {
      membranePath(h.x, h.y, h.r, h.phase, wob, 36);
      ctx.fillStyle = `rgba(${CREAM}, ${0.05 + h.d * 0.03})`; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(${CREAM}, ${0.22 + h.d * 0.14})`; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(h.x + h.r * 0.08, h.y - h.r * 0.05, h.r * 0.34, h.r * 0.3, h.phase, 0, TAU);
      ctx.fillStyle = `rgba(${CREAM}, 0.1)`; ctx.fill();
      if (h.progress > 0) {
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r + 7, -Math.PI / 2, -Math.PI / 2 + h.progress * TAU);
        ctx.strokeStyle = `rgba(${MINT}, 0.95)`; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.stroke();
        ctx.lineCap = "butt";
      }
    }
  }

  function drawImmune(m) {
    const hunting = alert > 0.45;
    membranePath(m.x, m.y, m.r, m.phase, 0.12, 28);
    ctx.fillStyle = hunting ? "rgba(255, 236, 228, 0.2)" : `rgba(${CREAM}, 0.12)`;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = hunting ? "rgba(255, 170, 150, 0.85)" : `rgba(${CREAM}, 0.5)`;
    ctx.stroke();
    // lobed nucleus, the neutrophil tell
    ctx.fillStyle = hunting ? "rgba(255, 170, 150, 0.5)" : "rgba(205, 180, 220, 0.38)";
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + m.phase + time * 0.3;
      ctx.beginPath(); ctx.arc(m.x + Math.cos(a) * m.r * 0.32, m.y + Math.sin(a) * m.r * 0.32, m.r * 0.24, 0, TAU); ctx.fill();
    }
  }

  function drawGerm() {
    const x = germ.x, y = germ.y, s = 1;
    ctx.save();
    ctx.translate(x, y);
    // trailing legs, flicking with speed
    const sp = clamp(Math.hypot(germ.vx, germ.vy) / 300, 0, 1);
    const back = germ.look + Math.PI;
    ctx.strokeStyle = `rgba(${CREAM}, 0.85)`; ctx.lineWidth = 1.6; ctx.lineCap = "round";
    for (let i = -1; i <= 1; i += 2) {
      const a = back + i * (0.5 - sp * 0.25) + Math.sin(time * 9) * 0.08 * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(back) * 7, Math.sin(back) * 7);
      ctx.quadraticCurveTo(Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a + i * 0.3) * 19, Math.sin(a + i * 0.3) * 19);
      ctx.stroke();
    }
    // spikes with mint tips
    for (let i = 0; i < 3; i++) {
      const a = germ.look + (i - 1) * 0.75;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9 * s, Math.sin(a) * 9 * s); ctx.lineTo(Math.cos(a) * 15 * s, Math.sin(a) * 15 * s); ctx.stroke();
      ctx.beginPath(); ctx.arc(Math.cos(a) * 16.5 * s, Math.sin(a) * 16.5 * s, 2.6, 0, TAU);
      ctx.fillStyle = `rgb(${MINT})`; ctx.fill();
    }
    // capsid
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      const px = Math.cos(a) * 10, py = Math.sin(a) * 10;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `rgb(${CREAM})`; ctx.fill();
    // eyes look where it's going
    const ex = Math.cos(germ.look) * 1.8, ey = Math.sin(germ.look) * 1.8;
    ctx.fillStyle = "#1a0a14";
    ctx.beginPath(); ctx.arc(-3.2 + ex, -1 + ey, 1.7, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(3.2 + ex, -1 + ey, 1.7, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawMinis() {
    for (const m of minis) {
      const a = Math.min(1, (m.life - m.t) / 0.6) * Math.min(1, m.t / 0.08);
      ctx.save();
      ctx.translate(m.x, m.y); ctx.rotate(m.rot); ctx.scale(m.s, m.s);
      ctx.globalAlpha = a;
      ctx.strokeStyle = `rgb(${CREAM})`; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * TAU - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8); ctx.lineTo(Math.cos(ang) * 13, Math.sin(ang) * 13); ctx.stroke();
        ctx.beginPath(); ctx.arc(Math.cos(ang) * 14.5, Math.sin(ang) * 14.5, 2.6, 0, TAU);
        ctx.fillStyle = `rgb(${MINT})`; ctx.fill();
      }
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + Math.PI / 6;
        if (i === 0) ctx.moveTo(Math.cos(ang) * 9, Math.sin(ang) * 9); else ctx.lineTo(Math.cos(ang) * 9, Math.sin(ang) * 9);
      }
      ctx.closePath(); ctx.fillStyle = `rgb(${CREAM})`; ctx.fill();
      ctx.fillStyle = "#1a0a14";
      ctx.beginPath(); ctx.arc(-3, -1, 1.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(3, -1, 1.5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawPops() {
    for (const p of pops) {
      const k = p.t / 1.1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + p.r;
        const d = p.r + k * 46;
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2.2 * (1 - k) + 0.4, 0, TAU);
        ctx.fillStyle = `rgba(${MINT}, ${1 - k})`; ctx.fill();
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const s of specks) {
      ctx.fillStyle = `rgba(${CREAM}, ${0.05 + s.d * 0.12})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }
    // far blood cells first, then hosts, then near blood cells
    for (const c of rbcs) if (c.d < 0.7) drawRbc(c);
    for (const h of hosts) drawHost(h);
    for (const m of immunes) drawImmune(m);
    drawPops();
    drawGerm();
    drawMinis();
    for (const c of rbcs) if (c.d >= 0.7) drawRbc(c);
  }

  function frame(t) {
    if (!running) return;
    const now = performance.now();
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    step(dt, now);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame((t) => { lastT = t; frame(t); });

  window.LysoField = {
    on(name, fn) { listeners[name].push(fn); },
    get hostCount() { return hosts.length; },
    // a lytic burst: n copies of the germ spray out from (x, y) in viewport pixels
    swarm(x, y, n = 14, spread = Math.PI * 2, dir = -Math.PI / 2) {
      if (reduceMQ.matches) n = Math.min(n, 6);
      for (let i = 0; i < n; i++) {
        const a = dir + (Math.random() - 0.5) * spread;
        const sp = rand(220, 520) * (reduceMQ.matches ? 0.4 : 1);
        minis.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: rand(1.8, 2.8), rot: rand(0, TAU), spin: rand(-3, 3), s: rand(0.7, 1.15), phase: rand(0, TAU) });
      }
      if (minis.length > 160) minis.splice(0, minis.length - 160);
    },
  };
})();
