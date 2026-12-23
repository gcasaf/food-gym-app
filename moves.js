// Moving 3D figures for the workout. x is forward, y is up, z is to the side; everything is in the same units as the 320 x 212 picture.
// Use: put <svg data-move="legpress"></svg> in the page, then call Moves.mount(). Drag sideways to turn a figure.
const Moves = (() => {
  const V = (x, y, z = 0) => [x - 160, 186 - y, z];           // from picture coordinates of the side view
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const sub = (a, b) => a.map((v, i) => v - b[i]), dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a) || 1;
  // Knee or elbow between a and b, bone lengths p and q, bending towards the pole direction.
  const bend = (a, b, p, q, pole) => {
    const v = sub(b, a), D = len(v), u = v.map(n => n / D), d = Math.min(D, p + q - 0.1), x = (p * p - q * q + d * d) / (2 * d), h = Math.sqrt(Math.max(0, p * p - x * x)), k = dotp(pole, u), w = pole.map((n, i) => n - k * u[i]), l = len(w);
    return a.map((n, i) => n + u[i] * x + w[i] / l * h);
  };
  const BODY = "var(--soft)", HOT = "var(--p)", METAL = "var(--mach)", GRIP = "var(--c)", EDGE = "var(--fish)";
  // Collects the parts of one picture: tubes, boards and body parts. They are sorted by distance when drawn.
  const kit = () => {
    const parts = [], tube = (w, c, ...p) => { for (let i = 1; i < p.length; i++) parts.push({ w, c, p: [p[i - 1], p[i]] }); }, ball = (r, c, p) => parts.push({ r, c, p: [p] }), board = (...p) => parts.push({ board: true, p });
    const pad = (a, b, z, w = 9) => parts.push({ w, c: METAL, soft: true, fill: true, p: [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], -z], [a[0], a[1], -z]] });
    const slab = (c, a, za, b, zb) => parts.push({ w: 16, c, fill: true, p: [[a[0], a[1], za], [b[0], b[1], zb], [b[0], b[1], -zb], [a[0], a[1], -za]] });
    const torso = (sh, hip, up, low = false) => { const m = mix(sh, hip, 0.52); slab(low ? HOT : BODY, m, 11, hip, 9); slab(up ? HOT : BODY, sh, 15, m, 11); tube(9, BODY, sh, mix(sh, hip, -0.18)); };
    const arm = (s, sh, hand, pole, hot) => { const a = [sh[0], sh[1], 19 * s], e = bend(a, hand, 35, 35, [pole[0], pole[1], pole[2] * s]); tube(10, hot ? HOT : BODY, a, e); tube(8.5, BODY, e, hand); ball(5.5, BODY, hand); if (hot) ball(7.5, HOT, a); };
    const leg = (s, hip, foot, pole, thigh, shin, toe = [15, -2, 0], p = 63, q = 63) => { const a = [hip[0], hip[1], 10 * s], k = bend(a, foot, p, q, [pole[0], pole[1], pole[2] * s]); tube(15, thigh, a, k); tube(12, shin, k, foot); tube(9, BODY, foot, foot.map((n, i) => n + toe[i])); };
    return { tube, ball, board, pad, torso, arm, leg, parts, head: p => ball(13, BODY, p) };
  };
  const SIDES = [1, -1];
  const sit = (k, hip, knee, foot) => SIDES.forEach(s => { const a = [hip[0], hip[1], 10 * s], b = [knee[0], knee[1], 14 * s], f = [foot[0], foot[1], 15 * s]; k.tube(15, BODY, a, b); k.tube(12, BODY, b, f); k.tube(9, BODY, f, [f[0] + 15, f[1] - 2, f[2]]); });
  const MOVES = {
    legpress: { works: "Thighs and glutes", go: "Push", back: "Back slowly", corner: 38, build(t, k) {
      const hip = V(98, 138), sh = V(70, 84), foot = mix(V(176, 120), V(217, 112), t), x = foot[0], y = foot[1];
      k.pad(V(54, 70), V(85, 150), 15); k.pad(V(86, 154), V(124, 157), 15); k.torso(sh, hip); k.head(V(60, 56));
      k.board([x + 11, y + 36, 34], [x + 14, y - 28, 34], [x + 14, y - 28, -34], [x + 11, y + 36, -34]);
      SIDES.forEach(s => { k.tube(4.5, METAL, V(56, 176, 20 * s), V(286, 176, 20 * s)); k.tube(4.5, METAL, [x + 14, y - 28, 20 * s], [x + 14, 10, 20 * s]); k.leg(s, hip, [x, y, 15 * s], [0.2, 1, 0.12], HOT, HOT, [2, 14, 0]); k.arm(s, sh, V(114, 146, 27 * s), [-0.6, -0.6, 0.6]); k.tube(6, GRIP, V(108, 147, 27 * s), V(124, 147, 27 * s)); }); } },
    chest: { works: "Chest, shoulders and back of the arms", go: "Push", back: "Back slowly", corner: 42, build(t, k) {
      const hip = V(112, 146), sh = V(108, 88);
      k.pad(V(92, 62), V(94, 150), 15); k.pad(V(96, 157), V(146, 157), 16); k.tube(6, METAL, V(82, 18), V(82, 184)); k.tube(5, METAL, V(82, 18, 42), V(82, 18, -42)); k.torso(sh, hip, true); k.head(V(110, 58)); sit(k, hip, V(162, 146), V(164, 180));
      SIDES.forEach(s => { const h = mix(V(130, 98, 40 * s), V(172, 92, 21 * s), t); k.tube(4.5, METAL, V(82, 18, 42 * s), [h[0], h[1] + 16, h[2] + 5 * s], [h[0], h[1], h[2] + 5 * s]); k.tube(7, GRIP, [h[0], h[1] + 10, h[2]], [h[0], h[1] - 10, h[2]]); k.arm(s, sh, h, [-0.5, -0.5, 1], true); }); } },
    row: { works: "Upper back and front of the arms", go: "Pull", back: "Back slowly", corner: 142, build(t, k) {
      const hip = V(104, 146), sh = V(102 - 4 * t, 88);
      k.pad(V(84, 157), V(136, 157), 16); k.pad(V(131, 84), V(131, 116), 11); k.tube(5, METAL, V(134, 114), V(166, 184)); k.torso(sh, hip, true); k.head(V(105 - 2 * t, 59)); sit(k, hip, V(154, 146), V(162, 180));
      SIDES.forEach(s => { const h = mix(V(168, 100, 22 * s), V(118, 116, 28 * s), t); k.tube(4.5, METAL, V(196, 184, 34 * s), [h[0] + 6, h[1], h[2] + 5 * s]); k.tube(7, GRIP, [h[0], h[1] + 9, h[2]], [h[0], h[1] - 9, h[2]]); k.arm(s, sh, h, [-0.6, -0.8, 0.35], true); }); } },
    legcurl: { works: "Back of the thighs", go: "Curl down", back: "Up slowly", corner: 35, build(t, k) {
      const hip = V(104, 112), knee = V(164, 112), a = -(6 + 96 * t) * Math.PI / 180, at = r => [knee[0] + r * Math.cos(a), knee[1] + r * Math.sin(a)], nx = Math.sin(a), ny = -Math.cos(a), f = at(58), p = at(46);
      k.pad(V(76, 44), V(85, 122), 15); k.pad(V(88, 126), V(146, 126), 17); k.tube(6, METAL, V(112, 130), V(112, 184)); k.torso(V(91, 58), hip); k.head(V(91, 29)); k.pad(V(138, 97), V(156, 97), 20, 8);
      k.tube(4.5, METAL, [knee[0], knee[1], 27], [p[0] + nx * 14, p[1] + ny * 14, 27]); k.tube(15, GRIP, [p[0] + nx * 14, p[1] + ny * 14, 23], [p[0] + nx * 14, p[1] + ny * 14, -23]);
      SIDES.forEach(s => { k.tube(17, HOT, [hip[0], hip[1], 10 * s], [knee[0], knee[1], 13 * s]); k.tube(12, BODY, [knee[0], knee[1], 13 * s], [f[0], f[1], 13 * s]); k.tube(9, BODY, [f[0], f[1], 13 * s], [f[0] - nx * 14, f[1] - ny * 14, 13 * s]); k.arm(s, V(91, 58), V(126, 104, 25 * s), [-0.5, -0.8, 0.6]); }); } },
    lat: { works: "Sides of the back and front of the arms", go: "Pull down", back: "Up slowly", corner: 145, build(t, k) {
      const hip = V(138, 148), sh = V(134, 90), y = 28 + 54 * t, X = 154 + 4 * t;
      k.tube(5.5, METAL, V(66, 184), V(66, 6), V(154, 6)); k.tube(2, METAL, V(154, 6), V(X, y)); k.pad(V(116, 159), V(166, 159), 16); k.pad(V(174, 134), V(192, 134), 20, 8); k.tube(4.5, METAL, V(183, 138), V(183, 184)); k.torso(sh, hip, true); k.head(V(135, 61)); sit(k, hip, V(186, 148), V(188, 180));
      k.tube(6, GRIP, V(X, y, 52), V(X, y, -52));
      SIDES.forEach(s => k.arm(s, sh, V(X, y, 39 * s), [-0.25, -1, 0.7], true)); } },
    shoulder: { works: "Shoulders and back of the arms", go: "Push up", back: "Down slowly", corner: 40, build(t, k) {
      const hip = V(130, 150), sh = V(128, 94);
      k.pad(V(110, 64), V(112, 154), 15); k.pad(V(114, 161), V(162, 161), 16); k.tube(6, METAL, V(84, 58), V(84, 184)); k.tube(5, METAL, V(84, 58, 46), V(84, 58, -46)); k.torso(sh, hip); k.head(V(129, 64)); sit(k, hip, V(180, 150), V(182, 180));
      SIDES.forEach(s => { const h = mix(V(146, 72, 40 * s), V(136, 30, 27 * s), t); k.tube(4.5, METAL, V(84, 58, 46 * s), [h[0] - 6, h[1], h[2] + 6 * s]); k.tube(7, GRIP, [h[0], h[1], h[2] - 9], [h[0], h[1], h[2] + 9]); k.arm(s, sh, h, [0.15, -1, 0.75], true); }); } },
    plank: { works: "Stomach and lower back", go: "Hold", back: "Keep breathing", corner: 35, flip: true, build(t, k) {
      const sh = V(96, 130 + t), hip = V(170, 142 + 1.5 * t);
      k.torso(sh, hip, true, true); k.head(V(68, 122 + t));
      SIDES.forEach(s => { const z = 10 * s, e = V(96, 176, 18 * s); k.tube(14, BODY, [hip[0], hip[1], z], V(226, 153, z)); k.tube(11, BODY, V(226, 153, z), V(276, 165, z)); k.tube(8, BODY, V(276, 165, z), V(281, 180, z)); k.tube(10, BODY, [sh[0], sh[1], 18 * s], e); k.tube(8.5, BODY, e, V(62, 178, 13 * s)); }); } },
    walk: { works: "Heart, calves and glutes", go: "Steady steps", back: "Steady steps", loop: true, corner: 38, build(t, k) {
      const deck = x => 176 - (x - 60) * 0.1, hip = V(150, 91 + Math.abs(Math.sin(t * 2 * Math.PI)) * 2), sh = V(156, 41);
      const step = p => { p %= 1; const s = p < 0.58, u = s ? p / 0.58 : (p - 0.58) / 0.42, x = 150 + (s ? 27 - 54 * u : -27 + 54 * u); return [x, deck(x) - 8 - (s ? 0 : 15 * Math.sin(u * Math.PI))]; };
      k.pad(V(58, 178), V(262, 158), 26, 6); SIDES.forEach(s => k.tube(4.5, METAL, V(250, 160, 32 * s), V(258, 78, 32 * s), V(206, 92, 32 * s))); k.tube(8, METAL, V(258, 74, 32), V(258, 74, -32)); k.torso(sh, hip); k.head(V(161, 13));
      SIDES.forEach((s, i) => { const f = step(t + i * 0.5), w = Math.cos((t + i * 0.5 + 0.5) * 2 * Math.PI); k.leg(s, hip, V(f[0], f[1], 10 * s), [1, 0.1, 0], HOT, HOT, [13, 1, 0], 36, 36); const a = [sh[0], sh[1], 19 * s], h = [sh[0] + 26 * w + 6, sh[1] - 34 - 6 * Math.abs(w), 20 * s], e = bend(a, h, 25, 24, [-1, -0.2, 0]); k.tube(9, BODY, a, e); k.tube(8, BODY, e, h); }); } },
  };
  const VIEWS = { corner: null, side: [0, 4], front: [90, 6], back: [270, 8], top: [20, 72] };
  const cam = {}, camOf = id => cam[id] ??= { yaw: MOVES[id].corner, pitch: 14, to: null, name: "corner" };
  const paint = (id, t) => {
    const c = camOf(id), y = c.yaw * Math.PI / 180, f = c.pitch * Math.PI / 180, cy = Math.cos(y), sy = Math.sin(y), cf = Math.cos(f), sf = Math.sin(f);
    const pro = ([X, Y, Z]) => { Y -= 80; const x = X * cy - Z * sy, d = X * sy + Z * cy, up = Y * cf - d * sf, near = d * cf + Y * sf, s = 0.9 * 760 / (760 - near); return [160 + x * s, 110 - up * s, near, s]; };
    const xy = q => q[0].toFixed(1) + "," + q[1].toFixed(1), k = kit(); MOVES[id].build(t, k);
    const floor = [[-140, 0, 62], [140, 0, 62], [140, 0, -62], [-140, 0, -62]].map(pro).map(xy).join(" ");
    return `<polygon points="${floor}" fill="var(--mach)" fill-opacity=".16" stroke="var(--mach)" stroke-opacity=".35" stroke-width="2" stroke-linejoin="round"/>` + k.parts.map(o => { const q = o.p.map(pro); return { o, q, d: q.reduce((a, b) => a + b[2], 0) / q.length }; }).sort((a, b) => a.d - b.d).map(({ o, q }) => {
      const s = q.reduce((a, b) => a + b[3], 0) / q.length;
      if (o.r) return `<circle cx="${q[0][0].toFixed(1)}" cy="${q[0][1].toFixed(1)}" r="${(o.r * s).toFixed(1)}" fill="${o.c}" stroke="${EDGE}" stroke-width="1.5"/>`;
      const pts = q.map(xy).join(" ");
      if (o.board) return `<polygon points="${pts}" fill="${GRIP}" fill-opacity=".72" stroke="${GRIP}" stroke-width="6" stroke-linejoin="round"/>`;
      const tag = o.fill ? "polygon" : "polyline", w = o.w * s, main = `<${tag} points="${pts}" fill="${o.fill ? o.c : "none"}" stroke="${o.c}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      return o.soft ? `<g opacity=".78">${main}</g>` : `<${tag} points="${pts}" fill="none" stroke="${EDGE}" stroke-width="${(w + 2.6).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>` + main;
    }).join("");
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // One cycle: 1.1 s out, 0.4 s hold, 2.6 s back, 0.4 s rest. The return is slower on purpose.
  const pose = (m, ms) => {
    if (m.loop) return { t: ms / 1250 % 1, say: m.go };
    if (m === MOVES.plank) return { t: (1 - Math.cos(ms / 1900 * Math.PI)) / 2, say: ms % 3800 < 1900 ? m.go : m.back };
    const c = ms % 4500, e = x => x * x * (3 - 2 * x);
    return c < 1100 ? { t: e(c / 1100), say: m.go } : c < 1500 ? { t: 1, say: "Hold" } : c < 4100 ? { t: 1 - e((c - 1500) / 2600), say: m.back } : { t: 0, say: "Ready" };
  };
  const label = s => `<text x="312" y="206" text-anchor="end" font-size="15" font-weight="700" fill="var(--ink)">${s}</text>`;
  const clock = {}, stopped = new Set();
  const show = (s, now) => { const id = s.dataset.move, m = MOVES[id], p = still.matches ? { t: m.loop ? 0.2 : 1, say: m.go } : pose(m, stopped.has(id) ? clock[id] ??= 1300 : clock[id] = now); s.innerHTML = paint(id, p.t) + label(p.say); };
  // Turn towards the chosen view, or keep turning.
  const turn = (id, dt) => { const c = camOf(id); if (c.name === "spin") { if (!still.matches) c.yaw = (c.yaw + dt * 0.04) % 360; return true; } if (!c.to) return false; const dy = ((c.to[0] - c.yaw + 540) % 360) - 180, dp = c.to[1] - c.pitch; if (Math.abs(dy) + Math.abs(dp) < 0.4 || still.matches) { [c.yaw, c.pitch] = c.to; c.to = null; return true; } const e = 1 - Math.exp(-dt / 130); c.yaw += dy * e; c.pitch += dp * e; return true; };
  let list = [], going = false, last = 0;
  const frame = now => {
    const dt = Math.min(60, now - last); last = now; list = list.filter(s => s.isConnected);
    if (!list.length) { going = false; return; }
    list.forEach(s => { const id = s.dataset.move, r = s.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const moved = turn(id, dt); if (moved || !(stopped.has(id) || still.matches) || s.dataset.dirty) { delete s.dataset.dirty; show(s, now); } } });
    requestAnimationFrame(frame);
  };
  const mark = id => document.querySelectorAll(`[data-view-of="${id}"]`).forEach(b => b.setAttribute("aria-pressed", b.dataset.view === camOf(id).name));
  const drag = s => {
    let from = null, far = 0;
    s.addEventListener("pointerdown", e => { from = [e.clientX, e.clientY]; far = 0; });
    s.addEventListener("pointermove", e => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1], mouse = e.pointerType === "mouse"; far += Math.abs(dx) + (mouse ? Math.abs(dy) : 0); if (far < 6) return; try { s.setPointerCapture(e.pointerId); } catch {} const c = camOf(s.dataset.move); c.to = null; if (c.name) { c.name = ""; mark(s.dataset.move); } c.yaw = (c.yaw - dx * 0.7 + 360) % 360; if (mouse) c.pitch = Math.max(0, Math.min(80, c.pitch + dy * 0.4)); from = [e.clientX, e.clientY]; s.dataset.dirty = 1; });
    ["pointerup", "pointercancel"].forEach(n => s.addEventListener(n, () => from = null));
    s.addEventListener("click", e => { if (far >= 6) { e.stopPropagation(); e.preventDefault(); far = 0; } }, true);
  };
  return {
    works: id => MOVES[id].works,
    views: id => [...Object.keys(VIEWS), "spin"].map(v => [v, v[0].toUpperCase() + v.slice(1), camOf(id).name === v]),
    look(id, v) { const c = camOf(id); c.name = v; c.to = v === "spin" ? null : v === "corner" ? [MOVES[id].corner, 14] : MOVES[id].flip && (v === "front" || v === "back") ? VIEWS[v === "front" ? "back" : "front"] : VIEWS[v]; if (v === "spin") c.pitch = 14; mark(id); },
    yaw: id => camOf(id).yaw,
    mount(root = document) {
      list = [...root.querySelectorAll("svg[data-move]")].filter(s => MOVES[s.dataset.move]);
      list.forEach(s => { s.setAttribute("viewBox", "0 0 320 212"); if (!s.dataset.live) { s.dataset.live = 1; drag(s); } show(s, performance.now()); });
      if (!going && list.length) { going = true; last = performance.now(); requestAnimationFrame(frame); }
    },
    toggle(id) { stopped.has(id) ? stopped.delete(id) : stopped.add(id); return !stopped.has(id); },
    // For a test picture: a move at a fixed point, from a fixed side.
    at(s, t, yaw, pitch) { const id = s.dataset.move, c = camOf(id); c.yaw = yaw; c.pitch = pitch; s.innerHTML = paint(id, t); },
  };
})();
