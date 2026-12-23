// Moving figures for the workout. Each move has a start (t=0) and an end (t=1); joints are worked out from there.
// Use: put <svg data-move="legpress"></svg> in the page, then call Moves.mount().
const Moves = (() => {
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // Middle joint (knee, elbow) of a limb from a to b with bone lengths p and q. side 1 or -1 is the way it bends.
  const bend = (a, b, p, q, side) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy) || 1, d = Math.min(D, p + q - 0.1), x = (p * p - q * q + d * d) / (2 * d), h = Math.sqrt(Math.max(0, p * p - x * x)) * side;
    return [a[0] + dx / D * x - dy / D * h, a[1] + dy / D * x + dx / D * h];
  };
  const pts = p => p.map(v => v.map(n => n.toFixed(1)).join(",")).join(" ");
  const limb = (w, c, ...p) => `<polyline points="${pts(p)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (c, r, p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${c}"/>`;
  const B = "var(--soft)", HOT = "var(--p)", M = "var(--mach)", GRIP = "var(--c)";
  const head = p => dot(B, 13, p);
  const floor = limb(3, M, [16, 186], [304, 186]);
  const sitLegs = (hip, knee, foot) => limb(15, B, hip, knee) + limb(12, B, knee, foot, [foot[0] + 14, foot[1] + 1]);
  const MOVES = {
    legpress: { works: "Thighs and glutes", go: "Push", back: "Back slowly", draw(t) {
      const hip = [98, 138], sh = [70, 82], foot = mix([176, 120], [217, 112], t), knee = bend(hip, foot, 63, 63, -1), hand = [112, 150];
      return limb(12, M, [54, 74], [84, 152], [124, 156]) + limb(5, M, [60, 172], [286, 172]) + limb(5, M, [foot[0] + 13, 146], [foot[0] + 13, 172]) + limb(9, GRIP, [foot[0] + 10, foot[1] - 30], [foot[0] + 13, foot[1] + 32])
        + limb(20, B, sh, hip) + head([64, 56]) + limb(15, HOT, hip, knee) + limb(12, HOT, knee, foot) + limb(9, B, sh, bend(sh, hand, 38, 38, 1), hand); } },
    chest: { works: "Chest, shoulders, back of the arms", go: "Push", back: "Back slowly", draw(t) {
      const hip = [112, 146], sh = [108, 86], hand = mix([137, 98], [174, 92], t), el = bend(sh, hand, 35, 35, 1);
      return limb(11, M, [90, 62], [92, 152]) + limb(11, M, [92, 156], [150, 156]) + limb(5, M, [100, 160], [100, 184]) + limb(5, M, [232, 26], [232, 184]) + limb(5, M, [232, 30], [hand[0] + 4, hand[1] - 14]) + sitLegs(hip, [162, 146], [164, 180])
        + limb(21, HOT, sh, [110, 118]) + limb(20, B, [110, 118], hip) + head([110, 58]) + limb(8, GRIP, [hand[0] + 3, hand[1] - 14], [hand[0] + 3, hand[1] + 14]) + limb(10, HOT, sh, el) + limb(9, B, el, hand); } },
    row: { works: "Upper back and front of the arms", go: "Pull", back: "Back slowly", draw(t) {
      const hip = [104, 146], sh = [102 - 3 * t, 88], hand = mix([168, 100], [124, 118], t), el = bend(sh, hand, 35, 35, 1);
      return limb(11, M, [84, 156], [140, 156]) + limb(5, M, [112, 160], [112, 184]) + limb(10, M, [130, 84], [130, 112]) + limb(5, M, [130, 112], [150, 184]) + limb(5, M, [268, 40], [268, 184]) + limb(2.5, M, hand, [268, 104]) + `<rect x="256" y="${(150 - 34 * t).toFixed(1)}" width="24" height="26" rx="4" fill="${M}"/>` + sitLegs(hip, [154, 146], [162, 180])
        + limb(21, HOT, sh, [103, 122]) + limb(20, B, [103, 122], hip) + head([106, 60]) + limb(10, HOT, sh, el) + limb(9, B, el, hand) + limb(8, GRIP, [hand[0], hand[1] - 11], [hand[0], hand[1] + 11]); } },
    legcurl: { works: "Back of the thighs", go: "Curl down", back: "Up slowly", draw(t) {
      const hip = [104, 112], knee = [164, 112], a = (6 + 96 * t) * Math.PI / 180, at = r => [knee[0] + r * Math.cos(a), knee[1] + r * Math.sin(a)], foot = at(58), nx = -Math.sin(a), ny = Math.cos(a), pad = at(48), hand = [142, 88];
      return limb(12, M, [74, 44], [84, 124], [146, 128]) + limb(6, M, [112, 132], [112, 184]) + limb(4, M, knee, [pad[0] + nx * 13, pad[1] + ny * 13]) + dot(GRIP, 9, [pad[0] + nx * 14, pad[1] + ny * 14]) + limb(20, B, [90, 56], hip) + head([90, 30]) + limb(17, HOT, hip, knee) + limb(12, B, knee, foot)
        + limb(9, B, foot, [foot[0] - nx * 13, foot[1] - ny * 13]) + limb(9, GRIP, [138, 97], [156, 97]) + limb(9, B, [90, 60], bend([90, 60], hand, 34, 34, 1), hand); } },
    lat: { works: "Sides of the back and front of the arms", go: "Pull down", back: "Up slowly", draw(t) {
      const hip = [138, 148], sh = [134, 90], hand = mix([156, 28], [160, 84], t), el = bend(sh, hand, 35, 35, 1);
      return limb(5, M, [252, 8], [252, 184]) + limb(5, M, [150, 8], [252, 8]) + limb(2.5, M, [158, 8], hand) + `<rect x="240" y="${(150 - 40 * t).toFixed(1)}" width="24" height="26" rx="4" fill="${M}"/>` + limb(11, M, [118, 158], [172, 158]) + limb(5, M, [146, 162], [146, 184]) + limb(9, GRIP, [172, 133], [190, 133]) + limb(4, M, [182, 137], [182, 184]) + sitLegs(hip, [186, 148], [188, 180])
        + limb(21, HOT, sh, [136, 122]) + limb(20, B, [136, 122], hip) + head([136, 62]) + limb(10, HOT, sh, el) + limb(9, B, el, hand) + limb(8, GRIP, [hand[0] - 9, hand[1] + 3], [hand[0] + 11, hand[1] - 3]); } },
    shoulder: { works: "Shoulders and back of the arms", go: "Push up", back: "Down slowly", draw(t) {
      const hip = [130, 150], sh = [128, 94], hand = mix([152, 74], [140, 28], t), el = bend(sh, hand, 35, 35, 1);
      return limb(11, M, [108, 66], [110, 156]) + limb(11, M, [110, 160], [166, 160]) + limb(5, M, [118, 164], [118, 184]) + limb(5, M, [72, 60], [72, 184]) + limb(5, M, [72, 64], [hand[0] - 8, hand[1]]) + sitLegs(hip, [180, 150], [182, 180])
        + limb(20, B, sh, hip) + head([128, 66]) + dot(HOT, 11, sh) + limb(10, HOT, sh, el) + limb(9, B, el, hand) + limb(8, GRIP, [hand[0] - 9, hand[1]], [hand[0] + 9, hand[1]]); } },
    plank: { works: "Stomach and lower back", go: "Hold", back: "Keep breathing", draw(t) {
      const sh = [96, 130 + t], hip = [170, 142 + 1.5 * t], an = [276, 164];
      return limb(14, B, hip, [226, 153], an) + limb(9, B, an, [280, 178]) + limb(21, HOT, sh, hip) + head([70, 122 + t]) + limb(10, B, sh, [96, 174], [66, 176]) + `<path d="M84 104 L288 146" stroke="${GRIP}" stroke-width="2.5" stroke-dasharray="6 7" fill="none"/>`; } },
    walk: { works: "Heart, calves and glutes", go: "Steady steps", back: "Steady steps", loop: true, draw(t) {
      const deck = x => 176 - (x - 60) * 0.1, hip = [156, 91 + Math.abs(Math.sin(t * 2 * Math.PI)) * 2], sh = [161, 43];
      const leg = p => { p %= 1; const s = p < 0.58, u = s ? p / 0.58 : (p - 0.58) / 0.42, x = 156 + (s ? 27 - 54 * u : -27 + 54 * u); return [x, deck(x) - 8 - (s ? 0 : 15 * Math.sin(u * Math.PI))]; };
      const one = (p, c) => { const f = leg(p); return limb(14, c, hip, bend(hip, f, 36, 36, -1)) + limb(11, c, bend(hip, f, 36, 36, -1), f, [f[0] + 12, f[1] - 1]); }, arm = (p, c) => { const h = [sh[0] + 30 * Math.cos(p * 2 * Math.PI) + 4, 80]; return limb(9, c, sh, bend(sh, h, 24, 23, 1), h); };
      return limb(11, M, [58, 180], [262, 160]) + limb(5, M, [250, 160], [262, 76], [240, 70]) + `<g opacity=".5">${one(t + 0.5, B)}${arm(t, B)}</g>` + limb(19, B, sh, hip) + head([165, 17]) + one(t, HOT) + arm(t + 0.5, B); } },
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // One cycle: 1.1 s out, 0.4 s hold, 2.6 s back, 0.4 s rest. The return is slower on purpose.
  const pose = (m, ms) => {
    if (m.loop) return { t: ms / 1250 % 1, say: m.go };
    if (m === MOVES.plank) return { t: (1 - Math.cos(ms / 1900 * Math.PI)) / 2, say: ms % 3800 < 1900 ? m.go : m.back };
    const c = ms % 4500, e = x => x * x * (3 - 2 * x);
    return c < 1100 ? { t: e(c / 1100), say: m.go } : c < 1500 ? { t: 1, say: "Hold" } : c < 4100 ? { t: 1 - e((c - 1500) / 2600), say: m.back } : { t: 0, say: "Ready" };
  };
  const label = s => `<text x="304" y="206" text-anchor="end" font-size="15" font-weight="700" fill="var(--ink)">${s}</text>`;
  const show = (svg, ms) => { const m = MOVES[svg.dataset.move], p = pose(m, ms); svg.innerHTML = floor + m.draw(p.t) + label(p.say); };
  const both = svg => { const m = MOVES[svg.dataset.move]; svg.innerHTML = floor + `<g opacity=".3">${m.draw(0)}</g>` + m.draw(m.loop ? 0.25 : 1) + label(m.go); };
  let list = [], going = false;
  const stopped = new Set();
  const frame = now => {
    list = list.filter(s => s.isConnected);
    if (!list.length || still.matches) { going = false; return; }
    list.forEach(s => { const id = s.dataset.move, r = s.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && !stopped.has(id)) show(s, now); });
    requestAnimationFrame(frame);
  };
  return {
    works: id => MOVES[id].works,
    mount(root = document) {
      list = [...root.querySelectorAll("svg[data-move]")].filter(s => MOVES[s.dataset.move]);
      list.forEach(s => { s.setAttribute("viewBox", "0 0 320 212"); if (still.matches) both(s); else show(s, stopped.has(s.dataset.move) ? 1300 : performance.now()); });
      if (!going && list.length && !still.matches) { going = true; requestAnimationFrame(frame); }
    },
    toggle(id) { stopped.has(id) ? stopped.delete(id) : stopped.add(id); return !stopped.has(id); },
    playing: id => !stopped.has(id) && !still.matches,
    // For a test picture: a move at a fixed point.
    at(svg, t) { svg.innerHTML = floor + MOVES[svg.dataset.move].draw(t); },
  };
})();
