// Moth & Moonlight — a twin-picture spot-the-difference mystery.
// Six hand-painted procedural scenes. Each scene is drawn twice from the same
// painter; the twin (variant 1) flips a handful of details. Every flip is a
// registered difference with a click target, a label for the found-toast, and a
// marker ring drawn on BOTH panels once found. Screenshots are staged with
// ?shot=garden|bakery|harbor|library so the cover shows real mid-game play:
// markers on found differences, several still hiding, and the big counter.

const W = 600, H = 450;
const $ = (id) => document.getElementById(id);
const left = $('left'), right = $('right');
const lctx = left.getContext('2d'), rctx = right.getContext('2d');
for (const c of [lctx, rctx]) c.scale(2, 2); // canvas backing store is 1200x900

// ---------- tiny painter helpers ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function line(c, x0, y0, x1, y1, col, w = 2) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function star(c, x, y, r, fill, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
// Deterministic scatter so both twins share every speck that is not a difference.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function stars(c, seed, n, yMax, col = '#fff8e0') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * yMax, s = 0.8 + r() * 1.9;
    c.globalAlpha = 0.35 + r() * 0.65; circ(c, x, y, s, col);
  }
  c.globalAlpha = 1;
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 42 * s, 15 * s, fill); ell(c, x - 28 * s, y + 5 * s, 28 * s, 12 * s, fill);
  ell(c, x + 30 * s, y + 5 * s, 30 * s, 12 * s, fill); ell(c, x + 2 * s, y - 9 * s, 26 * s, 13 * s, fill);
}
function tree(c, x, y, s, trunk, leaf, leaf2) {
  poly(c, [[x - 7 * s, y], [x - 3 * s, y - 62 * s], [x + 3 * s, y - 62 * s], [x + 8 * s, y]], trunk);
  line(c, x, y - 48 * s, x - 26 * s, y - 74 * s, trunk, 5 * s);
  line(c, x, y - 52 * s, x + 28 * s, y - 80 * s, trunk, 5 * s);
  const blobs = [[0, -96, 44], [-36, -76, 30], [36, -78, 32], [-14, -116, 30], [20, -114, 28]];
  blobs.forEach(([dx, dy, r], i) => circ(c, x + dx * s, y + dy * s, r * s, i % 2 ? leaf2 : leaf));
}
function lantern(c, x, y, s, body, glow = true) {
  if (glow) { const g = c.createRadialGradient(x, y, 2, x, y, 34 * s); g.addColorStop(0, '#ffd98a55'); g.addColorStop(1, '#ffd98a00'); c.fillStyle = g; c.fillRect(x - 36 * s, y - 36 * s, 72 * s, 72 * s); }
  ell(c, x, y, 13 * s, 16 * s, body);
  c.strokeStyle = '#00000033'; c.lineWidth = 1.4;
  for (const dx of [-8, -4, 0, 4, 8]) { c.beginPath(); c.ellipse(x, y, Math.abs(dx) * s + 2, 16 * s, 0, 0, 7); c.stroke(); }
  rr(c, x - 7 * s, y - 20 * s, 14 * s, 5 * s, 2); c.fillStyle = '#5a3a14'; c.fill();
  rr(c, x - 7 * s, y + 15 * s, 14 * s, 5 * s, 2); c.fill();
  line(c, x, y + 20 * s, x, y + 30 * s, '#d94f4f', 2.5 * s);
}
function cat(c, x, y, s, fur, opts = {}) {
  ell(c, x, y, 26 * s, 17 * s, fur);                       // body
  circ(c, x + 22 * s, y - 15 * s, 14 * s, fur);            // head
  poly(c, [[x + 12 * s, y - 24 * s], [x + 15 * s, y - 38 * s], [x + 22 * s, y - 27 * s]], fur);
  poly(c, [[x + 24 * s, y - 27 * s], [x + 31 * s, y - 38 * s], [x + 33 * s, y - 23 * s]], fur);
  c.beginPath(); c.arc(x - 30 * s, y - 4 * s, 16 * s, 0.4, 2.6);
  c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = 'round'; c.stroke(); // tail
  if (opts.eyesClosed) {
    line(c, x + 17 * s, y - 15 * s, x + 22 * s, y - 15 * s, '#241a2e', 2);
    line(c, x + 26 * s, y - 15 * s, x + 31 * s, y - 15 * s, '#241a2e', 2);
  } else { circ(c, x + 19 * s, y - 16 * s, 2.4 * s, '#241a2e'); circ(c, x + 28 * s, y - 16 * s, 2.4 * s, '#241a2e'); }
  circ(c, x + 24 * s, y - 10 * s, 1.8 * s, '#e88ca0');
  if (opts.bow) { poly(c, [[x + 14 * s, y - 30 * s], [x + 4 * s, y - 36 * s], [x + 5 * s, y - 24 * s]], '#ff5f8f'); poly(c, [[x + 14 * s, y - 30 * s], [x + 24 * s, y - 37 * s], [x + 23 * s, y - 23 * s]], '#ff5f8f'); circ(c, x + 14 * s, y - 30 * s, 3.4 * s, '#d63d6e'); }
  if (opts.collar) { c.beginPath(); c.arc(x + 20 * s, y - 6 * s, 11 * s, 0.3, 2.4); c.strokeStyle = opts.collar; c.lineWidth = 4 * s; c.stroke(); circ(c, x + 24 * s, y + 4 * s, 3.4 * s, '#ffd98a'); }
}
function flower(c, x, y, s, petal, center = '#ffd94d') {
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ell(c, x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s, 5.5 * s, 4 * s, petal, a); }
  circ(c, x, y, 3.6 * s, center);
}
function book(c, x, y, w, h, col) {
  rr(c, x, y, w, h, 2); c.fillStyle = col; c.fill();
  c.fillStyle = '#ffffff2e'; c.fillRect(x + 2, y + 4, w - 4, 3); c.fillRect(x + 2, y + h - 8, w - 4, 3);
}
function vignette(c) {
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, '#00000000'); g.addColorStop(1, '#12081f38');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

// ---------- Scene 1: The Moonlit Garden ----------
function paintGarden(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#1b1440'], [0.55, '#2c2158'], [1, '#3d2a63']]);
  c.fillRect(0, 0, W, H);
  stars(c, 11, 90, 240);
  if (v === 0) star(c, 318, 58, 11, '#ffeeb0');            // diff: wishing star
  // moon (diff: crescent vs full)
  const mg = c.createRadialGradient(512, 72, 8, 512, 72, 78);
  mg.addColorStop(0, '#fff3c455'); mg.addColorStop(1, '#fff3c400');
  c.fillStyle = mg; c.fillRect(430, 0, 170, 160);
  circ(c, 512, 72, 34, '#fdf0bd');
  circ(c, 500, 60, 6, '#ecd9a0'); circ(c, 524, 84, 4.5, '#ecd9a0'); circ(c, 518, 54, 3.5, '#ecd9a0');
  if (v === 1) circ(c, 492, 60, 30, '#241a4e');            // bite -> crescent
  cloud(c, 150, 66, 0.9, '#ffffff14'); cloud(c, 392, 108, 0.7, '#ffffff10');
  // hills + ground
  ell(c, 90, 356, 300, 92, '#24365e'); ell(c, 520, 366, 300, 96, '#1e2f52');
  c.fillStyle = grad(c, 0, 300, 0, H, [[0, '#2e5d43'], [1, '#1d4030']]);
  c.beginPath(); c.moveTo(0, 322); c.quadraticCurveTo(300, 292, W, 326); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  // fence
  c.fillStyle = '#4a3560';
  for (let x = 6; x < W; x += 34) { rr(c, x, 296, 12, 44, 4); c.fill(); }
  c.fillRect(0, 308, W, 7); c.fillRect(0, 326, 300, 7); c.fillRect(360, 326, 240, 7);
  // big tree + hanging lanterns (diff: middle lantern colour)
  tree(c, 108, 356, 1.25, '#3a2748', '#2c6e4f', '#35855e');
  line(c, 66, 236, 66, 258, '#cdbfa4', 1.6); lantern(c, 66, 276, 0.95, '#ffb84d');
  line(c, 150, 224, 150, 246, '#cdbfa4', 1.6); lantern(c, 150, 264, 0.95, v ? '#3fd4c0' : '#ff6b6b');
  line(c, 108, 206, 108, 226, '#cdbfa4', 1.6); lantern(c, 108, 244, 0.8, '#ffd94d');
  // owl on branch (diff: present vs flown away)
  if (v === 0) {
    ell(c, 196, 252, 15, 19, '#8a6a4a'); circ(c, 196, 236, 13, '#a07c55');
    circ(c, 191, 235, 5.5, '#fff6df'); circ(c, 201, 235, 5.5, '#fff6df');
    circ(c, 191, 235, 2.6, '#241a2e'); circ(c, 201, 235, 2.6, '#241a2e');
    poly(c, [[193, 241], [199, 241], [196, 246]], '#ffb84d');
    poly(c, [[185, 226], [188, 216], [193, 224]], '#8a6a4a'); poly(c, [[199, 224], [204, 216], [207, 226]], '#8a6a4a');
  } else { line(c, 176, 268, 222, 262, '#3a2748', 6); }
  // stone path + pond
  ell(c, 300, 404, 168, 40, '#274b73'); ell(c, 300, 398, 156, 34, '#2f5a8a');
  const r = rng(7);
  for (let i = 0; i < 26; i++) { c.globalAlpha = 0.25 + r() * 0.5; ell(c, 170 + r() * 260, 378 + r() * 44, 8 + r() * 16, 1.6, '#bfe0ff'); }
  c.globalAlpha = 1;
  ell(c, 236, 400, 26, 9, '#2e8a5f'); ell(c, 368, 412, 30, 10, '#2e8a5f'); ell(c, 312, 420, 22, 8, '#35996b');
  flower(c, 300, 394, 1.15, v ? '#ffffff' : '#ff8fb5');    // diff: lotus colour
  // stepping stones
  for (const [x, y, s] of [[96, 420, 30], [150, 434, 36], [452, 428, 34], [516, 414, 28]]) ell(c, x, y, s, 10, '#6b6480');
  // mushrooms (diff: cap colour)
  for (const [x, y, s, col] of [[58, 392, 1, v ? '#4d8dff' : '#e84f4f'], [86, 404, 0.7, '#e84f4f']]) {
    rr(c, x - 5 * s, y, 10 * s, 16 * s, 4); c.fillStyle = '#f3e6cf'; c.fill();
    c.beginPath(); c.arc(x, y + 2 * s, 16 * s, Math.PI, 0); c.fillStyle = col; c.fill();
    circ(c, x - 7 * s, y - 7 * s, 3 * s, '#fff'); circ(c, x + 5 * s, y - 10 * s, 2.4 * s, '#fff'); circ(c, x + 9 * s, y - 3 * s, 2 * s, '#fff');
  }
  // flowers + grass tufts
  const fr = rng(23), cols = ['#ff8fb5', '#ffd94d', '#b79cff', '#ff9d6b', '#ffffff'];
  for (let i = 0; i < 46; i++) {
    const x = fr() * W, y = 340 + fr() * 100;
    if (Math.abs(x - 300) < 150 && y > 372) continue;
    flower(c, x, y, 0.55 + fr() * 0.5, cols[i % cols.length]);
  }
  // fireflies (diff: extra swarm in the twin)
  const ff = rng(31);
  for (let i = 0; i < 16; i++) {
    const x = 180 + ff() * 380, y = 170 + ff() * 150, tw = 0.5 + 0.5 * Math.sin(t / 420 + i * 1.7);
    c.globalAlpha = 0.25 + tw * 0.75; circ(c, x, y, 2.6, '#ffe98a');
    c.globalAlpha = tw * 0.22; circ(c, x, y, 7, '#ffe98a');
  }
  c.globalAlpha = 1;
  if (v === 1) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; circ(c, 262 + Math.cos(a) * 26, 196 + Math.sin(a) * 18, 3.2, '#ffe98a'); }
  // cat on the stones (diff: pink bow)
  ell(c, 462, 392, 52, 12, '#00000030');
  cat(c, 452, 372, 1.05, '#2b2440', { bow: v === 0, collar: '#ff5f8f' });
  // teapot picnic (diff: steam swirl vs none) — small table right
  rr(c, 528, 352, 56, 8, 3); c.fillStyle = '#6b4a2a'; c.fill();
  line(c, 536, 360, 532, 392, '#54381c', 5); line(c, 576, 360, 580, 392, '#54381c', 5);
  ell(c, 556, 342, 17, 12, '#3fd4c0'); circ(c, 556, 330, 5, '#2aa896');
  poly(c, [[540, 340], [528, 332], [540, 332]], '#2aa896');
  if (v === 0) { c.beginPath(); c.moveTo(530, 328); c.bezierCurveTo(522, 314, 538, 306, 530, 292); c.strokeStyle = '#ffffffaa'; c.lineWidth = 3; c.stroke(); }
  vignette(c);
}

// ---------- Scene 2: The Bakery Window ----------
function paintBakery(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#ffe3b3'], [0.6, '#ffd9a0'], [1, '#f7c489']]);
  c.fillRect(0, 0, W, H);
  circ(c, 66, 58, 30, '#fff3c4'); circ(c, 66, 58, 42, '#fff3c433');
  cloud(c, 470, 52, 0.8, '#ffffff90'); cloud(c, 250, 38, 0.6, '#ffffff80');
  // neighbouring houses
  rr(c, -10, 130, 86, 250, 4); c.fillStyle = '#e8a2a2'; c.fill();
  rr(c, 524, 118, 90, 262, 4); c.fillStyle = '#a2c8e8'; c.fill();
  for (const [x, y] of [[18, 168], [18, 232], [548, 160], [548, 226]]) { rr(c, x, y, 34, 44, 4); c.fillStyle = '#fff6df'; c.fill(); line(c, x + 17, y, x + 17, y + 44, '#c9a86a', 3); }
  // shop front
  rr(c, 84, 96, 432, 292, 10); c.fillStyle = '#fff1dc'; c.fill();
  rr(c, 84, 96, 432, 292, 10); c.strokeStyle = '#d9a05b'; c.lineWidth = 4; c.stroke();
  // sign (diff: croissant vs cupcake emblem)
  rr(c, 176, 108, 248, 52, 14); c.fillStyle = '#7a3b2e'; c.fill();
  c.fillStyle = '#ffe9bb'; c.font = 'italic 600 27px Georgia, serif'; c.textAlign = 'center';
  c.fillText('The Velvet Crumb', 300, 143);
  if (v === 0) { // croissant
    c.beginPath(); c.arc(196, 134, 13, 0.6, 5.6); c.strokeStyle = '#ffb84d'; c.lineWidth = 9; c.stroke();
    line(c, 188, 124, 204, 144, '#e08a2e', 3);
  } else { // cupcake
    poly(c, [[186, 138], [206, 138], [201, 152], [191, 152]], '#ff8fb5');
    circ(c, 196, 132, 10, '#fff6df'); circ(c, 196, 121, 4, '#e84f4f');
  }
  // awning (diff: one stripe turns teal)
  for (let i = 0; i < 9; i++) {
    const x = 96 + i * 45.3;
    c.fillStyle = (v === 1 && i === 5) ? '#2aa896' : (i % 2 ? '#ffe3ec' : '#e86a6a');
    poly(c, [[x, 168], [x + 45, 168], [x + 40, 204], [x + 5, 204]], c.fillStyle);
    c.beginPath(); c.arc(x + 22.5, 204, 20, 0, Math.PI); c.fill();
  }
  line(c, 96, 168, 504, 168, '#b5503f', 5);
  // big window
  rr(c, 108, 222, 300, 150, 8); c.fillStyle = grad(c, 0, 222, 0, 372, [[0, '#ffeecf'], [1, '#ffd9a8']]); c.fill();
  c.strokeStyle = '#7a3b2e'; c.lineWidth = 5; c.stroke();
  line(c, 258, 222, 258, 372, '#7a3b2e', 4);
  // shelves of cakes
  for (const sy of [282, 338]) { rr(c, 118, sy, 280, 7, 3); c.fillStyle = '#a9713f'; c.fill(); }
  // tiered cake (diff: cherry on top)
  ell(c, 168, 282, 34, 6, '#ffffff'); rr(c, 140, 258, 56, 24, 5); c.fillStyle = '#ffbfd4'; c.fill();
  rr(c, 148, 240, 40, 20, 5); c.fillStyle = '#fff6df'; c.fill();
  if (v === 0) { circ(c, 168, 234, 6.5, '#e8324f'); line(c, 168, 228, 174, 220, '#2e7d4f', 2.5); }
  for (let i = 0; i < 5; i++) circ(c, 148 + i * 10, 262, 3, '#e86a8a');
  // loaves (diff: three vs two)
  const loaves = v ? [228, 268] : [222, 252, 282];
  for (const x of loaves) { ell(c, x, 272, 15, 10, '#d9913f'); line(c, x - 7, 266, x - 2, 272, '#b5712a', 2.5); line(c, x + 1, 265, x + 6, 271, '#b5712a', 2.5); }
  // jars + cupcakes row
  for (let i = 0; i < 4; i++) {
    const x = 330 + i * 20;
    rr(c, x, 252, 15, 30, 4); c.fillStyle = ['#ffb3c8', '#ffe28a', '#b8f0d2', '#c8b8ff'][i]; c.fill();
    rr(c, x - 1, 246, 17, 8, 3); c.fillStyle = '#7a3b2e'; c.fill();
  }
  for (let i = 0; i < 5; i++) {
    const x = 140 + i * 34;
    poly(c, [[x - 11, 322], [x + 11, 322], [x + 7, 338], [x - 7, 338]], '#c97b4a');
    circ(c, x, 316, 11, ['#fff6df', '#ffbfd4', '#b8e6ff', '#ffe28a', '#d9c8ff'][i]);
    circ(c, x, 306, 3.4, '#e8324f');
  }
  // cat in the window (diff: present vs gone)
  if (v === 0) cat(c, 348, 322, 0.72, '#e8913f', { eyesClosed: true });
  else { ell(c, 348, 334, 30, 7, '#e8c9a0'); } // empty cushion
  // door + lamp (diff: lamp lit)
  rr(c, 428, 222, 72, 150, 8); c.fillStyle = '#7a3b2e'; c.fill();
  rr(c, 440, 236, 48, 62, 6); c.fillStyle = '#ffeecf'; c.fill();
  circ(c, 490, 306, 4.5, '#ffd94d');
  c.fillStyle = '#7a3b2e'; c.font = 'italic 15px Georgia, serif'; c.fillText('open', 464, 272);
  line(c, 516, 210, 516, 232, '#5a3a14', 4);
  if (v === 0) { const g = c.createRadialGradient(516, 246, 2, 516, 246, 40); g.addColorStop(0, '#ffd98a88'); g.addColorStop(1, '#ffd98a00'); c.fillStyle = g; c.fillRect(472, 202, 88, 88); }
  lantern(c, 516, 246, 0.85, v ? '#9aa3ad' : '#ffb84d', v === 0);
  // pavement
  c.fillStyle = '#e0b184'; c.fillRect(0, 388, W, 62);
  c.strokeStyle = '#c9973f66'; c.lineWidth = 2;
  for (let x = 0; x <= W; x += 60) line(c, x, 388, x - 14, H, '#c9973f55', 2);
  line(c, 0, 388, W, 388, '#c9973f', 3);
  // price board (diff: number)
  rr(c, 112, 384, 74, 52, 5); c.fillStyle = '#3d4a42'; c.fill(); c.strokeStyle = '#a9713f'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#fff6df'; c.font = 'italic 14px Georgia, serif'; c.fillText('today', 149, 404);
  c.font = '700 20px Georgia, serif'; c.fillText(v ? '5¢' : '3¢', 149, 428);
  // planters + balloons (diff: balloon colour)
  for (const x of [226, 420]) {
    poly(c, [[x - 20, 398], [x + 20, 398], [x + 14, 434], [x - 14, 434]], '#b5503f');
    circ(c, x - 12, 388, 13, '#2e8a5f'); circ(c, x + 12, 388, 13, '#35996b'); circ(c, x, 378, 14, '#2e8a5f');
    flower(c, x - 10, 384, 0.8, '#ff8fb5'); flower(c, x + 12, 380, 0.8, '#ffd94d'); flower(c, x, 392, 0.7, '#ffffff');
  }
  line(c, 486, 398, 470, 330, '#8a7a5f', 1.6); line(c, 486, 398, 492, 322, '#8a7a5f', 1.6); line(c, 486, 398, 512, 336, '#8a7a5f', 1.6);
  ell(c, 468, 312, 17, 21, v ? '#3fd4c0' : '#ff6b8a'); ell(c, 494, 302, 17, 21, '#ffd94d'); ell(c, 516, 318, 16, 20, '#b79cff');
  ell(c, 462, 304, 5, 8, '#ffffff88'); ell(c, 488, 294, 5, 8, '#ffffff88');
  vignette(c);
}

// ---------- Scene 3: The Harbor at Dusk ----------
function paintHarbor(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, 280, [[0, '#3a2a63'], [0.55, '#b5506e'], [1, '#ff9d5c']]);
  c.fillRect(0, 0, W, 280);
  stars(c, 41, 40, 110);
  circ(c, 300, 252, 44, '#ffd98a'); circ(c, 300, 252, 62, '#ffd98a33');
  cloud(c, 120, 92, 1, '#5a3a6e88'); cloud(c, 452, 70, 0.85, '#5a3a6e77'); cloud(c, 300, 140, 0.7, '#7a446e66');
  // gulls (diff: one extra gull in the twin)
  const gull = (x, y, s) => { c.beginPath(); c.arc(x - 9 * s, y, 9 * s, 3.4, 5.9); c.strokeStyle = '#fff6df'; c.lineWidth = 2.6 * s; c.stroke(); c.beginPath(); c.arc(x + 9 * s, y, 9 * s, 3.4, 5.9); c.stroke(); };
  gull(150, 120, 1); gull(206, 96, 0.8); gull(420, 132, 0.9);
  if (v === 1) gull(258, 74, 1.05);
  // sea
  c.fillStyle = grad(c, 0, 268, 0, H, [[0, '#7a446e'], [0.25, '#3d4a7a'], [1, '#22355e']]);
  c.fillRect(0, 268, W, H - 268);
  const r = rng(53);
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = 278 + r() * 160, w = 10 + r() * 34;
    c.globalAlpha = 0.14 + r() * 0.4;
    ell(c, x, y, w, 1.8, Math.abs(x - 300) < 70 ? '#ffb84d' : '#bfe0ff');
  }
  c.globalAlpha = 1;
  // distant headland
  poly(c, [[0, 268], [0, 226], [90, 238], [150, 268]], '#2c2158');
  // lighthouse (diff: beam on/off)
  poly(c, [[496, 268], [512, 150], [540, 150], [556, 268]], '#fff6df');
  poly(c, [[502, 226], [550, 226], [554, 252], [498, 252]], '#e84f4f');
  poly(c, [[507, 186], [545, 186], [548, 208], [504, 208]], '#e84f4f');
  rr(c, 508, 126, 36, 26, 4); c.fillStyle = '#2b2440'; c.fill();
  circ(c, 526, 139, 9, v ? '#8a93a3' : '#ffe98a');
  poly(c, [[504, 126], [526, 104], [548, 126]], '#e84f4f');
  if (v === 0) {
    const g = grad(c, 526, 139, 300, 190, [[0, '#ffe98a55'], [1, '#ffe98a00']]);
    poly(c, [[526, 132], [300, 168], [300, 216], [526, 147]], g);
  }
  ell(c, 526, 272, 52, 12, '#1e2f52');
  // big sailboat (diff: sail stripe + flag)
  line(c, 196, 196, 196, 316, '#5a3a14', 5);
  poly(c, [[202, 202], [202, 306], [268, 306]], '#fff6df');
  poly(c, [[190, 214], [190, 306], [140, 306]], '#ffe9bb');
  if (v === 0) poly(c, [[202, 248], [202, 272], [238, 272], [224, 248]], '#e84f4f');
  poly(c, [[196, 196], [196, 178], [222, 187]], v ? '#3fd4c0' : '#ff6b8a'); // flag
  poly(c, [[128, 314], [276, 314], [250, 344], [152, 344]], '#7a3b2e');
  rr(c, 128, 308, 148, 10, 4); c.fillStyle = '#a9713f'; c.fill();
  for (let i = 0; i < 3; i++) circ(c, 176 + i * 26, 328, 6, '#ffd94d');
  ell(c, 202, 352, 74, 7, '#00000033');
  // little boat (diff: lantern lit)
  poly(c, [[330, 356], [420, 356], [402, 380], [346, 380]], '#2e6e8a');
  line(c, 376, 356, 376, 316, '#5a3a14', 4);
  poly(c, [[380, 320], [380, 352], [408, 352]], '#fff6df');
  if (v === 0) { const g = c.createRadialGradient(352, 340, 2, 352, 340, 34); g.addColorStop(0, '#ffd98a99'); g.addColorStop(1, '#ffd98a00'); c.fillStyle = g; c.fillRect(316, 304, 72, 72); }
  lantern(c, 352, 340, 0.62, v ? '#9aa3ad' : '#ffb84d', v === 0);
  cat(c, 392, 348, 0.55, '#2b2440', {}); // ship's cat, both twins
  // dock foreground
  c.fillStyle = '#5a4030'; c.fillRect(0, 402, W, 48);
  c.strokeStyle = '#3d2812'; c.lineWidth = 2;
  for (let x = 0; x <= W; x += 52) line(c, x, 402, x, H, '#3d2812', 2);
  line(c, 0, 402, W, 402, '#7a5a3a', 4);
  // crates + fish (diff: fish in the top crate)
  for (const [x, y] of [[56, 362], [56, 402 - 40], [108, 362]]) {
    rr(c, x, y, 48, 40, 4); c.fillStyle = '#a9713f'; c.fill(); c.strokeStyle = '#7a4f24'; c.lineWidth = 3; c.stroke();
    line(c, x, y + 13, x + 48, y + 13, '#7a4f24', 2.5); line(c, x, y + 27, x + 48, y + 27, '#7a4f24', 2.5);
  }
  if (v === 0) {
    ell(c, 132, 358, 20, 8, '#bfe0ff', -0.25); poly(c, [[150, 352], [164, 344], [162, 362]], '#8ac8e8');
    circ(c, 120, 355, 2.6, '#22355e');
  }
  // buoy (diff: colour)
  ell(c, 462, 392, 20, 9, '#00000033');
  poly(c, [[448, 392], [462, 352], [476, 392]], v ? '#3fd4c0' : '#e84f4f');
  rr(c, 452, 372, 20, 8, 3); c.fillStyle = '#fff6df'; c.fill();
  circ(c, 462, 350, 5, '#ffd94d');
  // rope coil + barrel (diff: barrel band count via star stamp)
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(258, 424 - i * 5, 26 - i * 5, 8, 0, 0, 7); c.strokeStyle = '#c9a86a'; c.lineWidth = 4; c.stroke(); }
  rr(c, 520, 368, 42, 52, 10); c.fillStyle = '#8a5a33'; c.fill();
  c.fillStyle = '#5a3a14'; c.fillRect(520, 380, 42, 6); c.fillRect(520, 402, 42, 6);
  if (v === 0) star(c, 541, 394, 8, '#ffd94d');
  vignette(c);
}

// ---------- Scene 4: The Cozy Library ----------
function paintLibrary(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#4a3049'], [1, '#33213a']]);
  c.fillRect(0, 0, W, H);
  const wp = rng(61);
  c.fillStyle = '#ffffff08';
  for (let i = 0; i < 60; i++) circ(c, wp() * W, wp() * 330, 2.2, '#ffffff08');
  // window with rain + moon (diff: moon vs cloud cover)
  rr(c, 428, 36, 132, 168, 60); c.fillStyle = '#1b2447'; c.fill();
  c.save(); rr(c, 428, 36, 132, 168, 60); c.clip();
  stars(c, 67, 34, 190);
  if (v === 0) { circ(c, 516, 82, 22, '#fdf0bd'); circ(c, 508, 74, 4, '#ecd9a0'); }
  else cloud(c, 500, 84, 0.95, '#3d4a7a');
  const rain = rng(71);
  c.strokeStyle = '#bfe0ff66'; c.lineWidth = 1.6;
  for (let i = 0; i < 36; i++) { const x = 432 + rain() * 124, y = 40 + rain() * 158; line(c, x, y, x - 4, y + 13, '#bfe0ff55', 1.6); }
  ell(c, 494, 216, 90, 26, '#24365e');
  c.restore();
  rr(c, 428, 36, 132, 168, 60); c.strokeStyle = '#8a5a33'; c.lineWidth = 7; c.stroke();
  line(c, 494, 38, 494, 202, '#8a5a33', 5); line(c, 430, 120, 558, 120, '#8a5a33', 5);
  // bookshelves left
  rr(c, 28, 44, 252, 300, 8); c.fillStyle = '#5a3a22'; c.fill();
  const palette = ['#e86a6a', '#ffb84d', '#6fd3a0', '#6ba8e8', '#b79cff', '#ff8fb5', '#3fd4c0', '#e8d06b'];
  const br = rng(73); let goldDone = false;
  for (let shelf = 0; shelf < 4; shelf++) {
    const yBase = 112 + shelf * 72;
    let x = 42;
    while (x < 252) {
      const bw = 13 + br() * 10, bh = 44 + br() * 16;
      const col = palette[Math.floor(br() * palette.length)];
      // diff: one tall book turns gold in the twin
      const isDiff = !goldDone && shelf === 1 && x > 120 && x < 150;
      if (isDiff) goldDone = true;
      book(c, x, yBase - bh, bw, bh, isDiff && v === 1 ? '#ffd94d' : col);
      if (isDiff && v === 1) star(c, x + bw / 2, yBase - bh / 2, 6, '#b57600');
      x += bw + 2.5;
      if (br() < 0.12) x += 12;
    }
    rr(c, 36, yBase, 236, 9, 3); c.fillStyle = '#7a4f24'; c.fill();
  }
  // clock (diff: time)
  circ(c, 352, 86, 38, '#fff6df'); circ(c, 352, 86, 38, '#00000000');
  c.beginPath(); c.arc(352, 86, 38, 0, 7); c.strokeStyle = '#8a5a33'; c.lineWidth = 7; c.stroke();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; circ(c, 352 + Math.sin(a) * 30, 86 - Math.cos(a) * 30, 2.2, '#7a3b2e'); }
  const hourA = (v ? 9 : 7) / 12 * Math.PI * 2, minA = (v ? 0.5 : 0.08) * Math.PI * 2;
  line(c, 352, 86, 352 + Math.sin(hourA) * 19, 86 - Math.cos(hourA) * 19, '#33213a', 5);
  line(c, 352, 86, 352 + Math.sin(minA) * 27, 86 - Math.cos(minA) * 27, '#33213a', 3.5);
  circ(c, 352, 86, 4, '#e84f4f');
  // framed picture (diff: mountain vs sailboat)
  rr(c, 306, 148, 92, 72, 4); c.fillStyle = '#bfe0ff'; c.fill(); c.strokeStyle = '#c9973f'; c.lineWidth = 6; c.stroke();
  if (v === 0) {
    poly(c, [[312, 214], [344, 168], [368, 214]], '#4a6e8a');
    poly(c, [[344, 168], [354, 182], [336, 182]], '#ffffff');
    poly(c, [[348, 214], [376, 182], [394, 214]], '#5a7f9e');
    circ(c, 384, 162, 8, '#ffd94d');
  } else {
    c.fillStyle = '#3d6e9e'; c.fillRect(310, 196, 84, 20);
    poly(c, [[352, 158], [352, 194], [376, 194]], '#ffffff');
    poly(c, [[348, 166], [348, 194], [330, 194]], '#ffe9bb');
    poly(c, [[326, 196], [380, 196], [370, 208], [334, 208]], '#7a3b2e');
  }
  // floor + rug (diff: rug medallion)
  c.fillStyle = '#4a2f22'; c.fillRect(0, 344, W, H - 344);
  c.strokeStyle = '#38220f'; for (let x = 0; x <= W; x += 74) line(c, x, 344, x - 20, H, '#38220f', 2.5);
  ell(c, 300, 404, 218, 40, '#8a3b4f'); ell(c, 300, 404, 192, 32, '#a34a63'); ell(c, 300, 404, 150, 23, '#8a3b4f');
  if (v === 0) star(c, 300, 404, 15, '#ffd94d'); else { circ(c, 300, 404, 10, '#ffd94d'); circ(c, 300, 404, 5, '#8a3b4f'); }
  // armchair + sleeping cat (diff: cat present)
  rr(c, 96, 268, 128, 96, 26); c.fillStyle = '#2e6e5e'; c.fill();
  rr(c, 84, 302, 34, 66, 16); c.fillStyle = '#35806c'; c.fill();
  rr(c, 202, 302, 34, 66, 16); c.fillStyle = '#35806c'; c.fill();
  rr(c, 112, 322, 96, 34, 14); c.fillStyle = '#3d9478'; c.fill();
  for (let i = 0; i < 3; i++) circ(c, 132 + i * 28, 296, 4, '#1d4a3e');
  if (v === 0) cat(c, 152, 330, 0.78, '#e8913f', { eyesClosed: true });
  else { rr(c, 128, 314, 52, 12, 5); c.fillStyle = '#e86a6a'; c.fill(); rr(c, 134, 306, 40, 10, 5); c.fillStyle = '#6ba8e8'; c.fill(); }
  // floor lamp (diff: shade colour / lit)
  line(c, 268, 356, 268, 252, '#2b2440', 6); ell(c, 268, 360, 22, 6, '#2b2440');
  if (v === 0) { const g = c.createRadialGradient(268, 238, 4, 268, 238, 86); g.addColorStop(0, '#ffd98a66'); g.addColorStop(1, '#ffd98a00'); c.fillStyle = g; c.fillRect(178, 148, 180, 180); }
  poly(c, [[240, 254], [296, 254], [282, 214], [254, 214]], v ? '#6ba8e8' : '#ffb84d');
  // side table: teapot + cup (diff: steam) and plant (diff: flower)
  ell(c, 452, 330, 58, 10, '#7a4f24'); line(c, 420, 336, 414, 384, '#5a3a22', 6); line(c, 484, 336, 490, 384, '#5a3a22', 6);
  ell(c, 436, 316, 19, 13, '#e86a8a'); circ(c, 436, 303, 5.5, '#c94f74');
  poly(c, [[419, 314], [406, 305], [419, 304]], '#c94f74');
  if (v === 0) { c.beginPath(); c.moveTo(408, 300); c.bezierCurveTo(400, 286, 416, 278, 408, 264); c.strokeStyle = '#ffffffbb'; c.lineWidth = 3; c.stroke(); }
  rr(c, 468, 314, 24, 15, 4); c.fillStyle = '#fff6df'; c.fill();
  c.beginPath(); c.arc(494, 321, 6, -1.2, 1.2); c.strokeStyle = '#fff6df'; c.lineWidth = 3.5; c.stroke();
  // plant on sill
  poly(c, [[516, 356], [548, 356], [542, 386], [522, 386]], '#b5503f');
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; ell(c, 532 + Math.cos(a) * 20, 344 + Math.sin(a) * 20, 13, 6, i % 2 ? '#2e8a5f' : '#35996b', a); }
  if (v === 1) flower(c, 532, 322, 1.1, '#ff8fb5');
  // globe (diff: continent shape -> simpler: island dot)
  circ(c, 352, 300, 34, '#6ba8e8');
  ell(c, 338, 288, 15, 10, '#6fd3a0', -0.5); ell(c, 366, 312, 12, 8, '#6fd3a0', 0.4); ell(c, 344, 318, 8, 6, '#8fe0b8');
  if (v === 1) circ(c, 376, 282, 7, '#ffd94d');
  c.beginPath(); c.arc(352, 300, 40, 0.4, 2.7); c.strokeStyle = '#c9973f'; c.lineWidth = 4; c.stroke();
  line(c, 352, 340, 352, 358, '#8a5a33', 6); ell(c, 352, 362, 24, 6, '#8a5a33');
  vignette(c);
}

// ---------- Scene 5: The Mountain Camp ----------
function pine(c, x, y, s, col, snow) {
  rr(c, x - 4 * s, y - 18 * s, 8 * s, 20 * s, 3); c.fillStyle = '#4a3020'; c.fill();
  for (let i = 0; i < 3; i++) {
    const w = (46 - i * 11) * s, ty = y - 16 * s - i * 30 * s;
    poly(c, [[x - w / 2, ty], [x + w / 2, ty], [x, ty - 40 * s]], col);
    if (snow) poly(c, [[x - w * 0.22, ty - 26 * s], [x + w * 0.22, ty - 26 * s], [x, ty - 40 * s]], '#eef6ff');
  }
}
function paintCamp(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#141c3d'], [0.6, '#2c3a63'], [1, '#3d4a73']]);
  c.fillRect(0, 0, W, H);
  stars(c, 83, 110, 210);
  circ(c, 88, 66, 26, '#fdf0bd'); circ(c, 100, 58, 22, '#1a2447'); // crescent, both
  // aurora ribbons
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(120, 60 + i * 22);
    c.bezierCurveTo(260, 20 + i * 26, 380, 96 + i * 18, 600, 44 + i * 24);
    c.strokeStyle = ['#3fd4c033', '#6fd3a02b', '#b79cff24'][i]; c.lineWidth = 17; c.stroke();
  }
  // mountains
  poly(c, [[-20, 300], [130, 128], [280, 300]], '#33456e');
  poly(c, [[130, 128], [168, 176], [140, 188], [116, 170], [98, 182]], '#eef6ff');
  poly(c, [[190, 300], [380, 104], [570, 300]], '#2b3c63');
  poly(c, [[380, 104], [428, 162], [396, 176], [366, 156], [340, 170]], '#eef6ff');
  poly(c, [[440, 300], [540, 180], [630, 300]], '#33456e');
  poly(c, [[540, 180], [566, 214], [540, 224], [518, 210]], '#eef6ff');
  // lake strip
  c.fillStyle = grad(c, 0, 292, 0, 330, [[0, '#2e4a73'], [1, '#22355e']]); c.fillRect(0, 292, W, 40);
  const r = rng(89);
  for (let i = 0; i < 34; i++) { c.globalAlpha = 0.15 + r() * 0.4; ell(c, r() * W, 298 + r() * 28, 12 + r() * 26, 1.7, '#bfe0ff'); }
  c.globalAlpha = 1;
  // ground
  c.fillStyle = grad(c, 0, 326, 0, H, [[0, '#2c4a3e'], [1, '#1d352c']]);
  c.beginPath(); c.moveTo(0, 334); c.quadraticCurveTo(300, 318, W, 338); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  // pines (diff: snow on the tall pine)
  pine(c, 52, 372, 1.15, '#1e4a3a', false); pine(c, 104, 356, 0.85, '#25604a', false);
  pine(c, 548, 366, 1.25, '#1e4a3a', v === 0);
  pine(c, 498, 350, 0.8, '#25604a', false); pine(c, 150, 344, 0.62, '#25604a', false);
  // tent (diff: patch colour + flag)
  poly(c, [[150, 404], [238, 300], [326, 404]], '#e86a4a');
  poly(c, [[238, 300], [326, 404], [238, 404]], '#d95a3d');
  poly(c, [[238, 330], [272, 404], [204, 404]], '#5a2e22');
  poly(c, [[238, 330], [272, 404], [238, 404]], '#7a4030');
  const fg = c.createRadialGradient(238, 386, 2, 238, 386, 40); fg.addColorStop(0, '#ffd98a77'); fg.addColorStop(1, '#ffd98a00');
  c.fillStyle = fg; c.fillRect(196, 344, 84, 84);
  rr(c, 176, 356, 26, 22, 4); c.fillStyle = v ? '#3fd4c0' : '#ffd94d'; c.fill();
  c.strokeStyle = '#00000033'; c.lineWidth = 2; c.strokeRect(176, 356, 26, 22);
  line(c, 238, 300, 238, 276, '#cdbfa4', 3);
  poly(c, [[238, 276], [238, 292], [264, 284]], v ? '#ff6b8a' : '#3fd4c0');
  // string lights tent -> pine (diff: one bulb colour)
  c.beginPath(); c.moveTo(300, 322); c.quadraticCurveTo(420, 356, 520, 312);
  c.strokeStyle = '#00000055'; c.lineWidth = 2; c.stroke();
  const bulbCols = ['#ffd94d', '#ff8fb5', '#6fd3a0', '#6ba8e8', '#ffb84d', '#b79cff', '#ffd94d'];
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7, x = (1 - u) * (1 - u) * 300 + 2 * (1 - u) * u * 420 + u * u * 520;
    const y = (1 - u) * (1 - u) * 322 + 2 * (1 - u) * u * 356 + u * u * 312;
    circ(c, x, y + 7, 5.5, (v === 1 && i === 3) ? '#ffffff' : bulbCols[i]);
    circ(c, x, y + 7, 11, '#ffd98a22');
  }
  // campfire (diff: marshmallow on a stick)
  ell(c, 402, 416, 66, 13, '#00000033');
  for (const a of [-0.5, -0.15, 0.25, 0.6]) line(c, 402 - Math.cos(a) * 34, 414 - Math.sin(a) * 8, 402 + Math.cos(a) * 34, 414 + Math.sin(a) * 8, '#5a3a22', 9);
  const flick = Math.sin(t / 130) * 3;
  poly(c, [[382, 412], [402, 362 + flick], [422, 412]], '#ff8a3d');
  poly(c, [[390, 412], [402, 380 - flick], [414, 412]], '#ffb84d');
  poly(c, [[396, 412], [402, 394], [408, 412]], '#ffe98a');
  const cg = c.createRadialGradient(402, 396, 4, 402, 396, 92); cg.addColorStop(0, '#ffb84d44'); cg.addColorStop(1, '#ffb84d00');
  c.fillStyle = cg; c.fillRect(306, 300, 192, 150);
  if (v === 0) { line(c, 448, 428, 420, 388, '#8a6a4a', 3); rr(c, 410, 376, 17, 14, 5); c.fillStyle = '#fff6df'; c.fill(); }
  // log seat + mug (diff: mug colour) + guitar (diff: present)
  rr(c, 452, 414, 92, 20, 10); c.fillStyle = '#6b4a2a'; c.fill();
  ell(c, 452, 424, 10, 10, '#c9a86a'); ell(c, 452, 424, 5, 5, '#a97c2f');
  rr(c, 486, 396, 17, 18, 4); c.fillStyle = v ? '#ff6b8a' : '#3fd4c0'; c.fill();
  c.beginPath(); c.arc(505, 405, 6, -1.2, 1.2); c.strokeStyle = v ? '#ff6b8a' : '#3fd4c0'; c.lineWidth = 3.5; c.stroke();
  if (v === 0) {
    ell(c, 122, 404, 21, 26, '#c97b4a', 0.5); ell(c, 122, 404, 9, 11, '#5a2e22', 0.5);
    line(c, 134, 384, 158, 352, '#8a5a33', 8); rr(c, 152, 340, 13, 18, 4); c.fillStyle = '#5a2e22'; c.fill();
  }
  // backpack (diff: bedroll colour)
  rr(c, 330, 386, 40, 48, 12); c.fillStyle = '#2e6e8a'; c.fill();
  rr(c, 338, 404, 24, 22, 7); c.fillStyle = '#3d8ab0'; c.fill();
  rr(c, 326, 374, 48, 16, 8); c.fillStyle = v ? '#b79cff' : '#e86a6a'; c.fill();
  // owl in pine (diff: eyes) — small, on left pine
  ell(c, 52, 300, 11, 14, '#8a6a4a'); circ(c, 52, 288, 10, '#a07c55');
  if (v === 0) { circ(c, 48, 287, 4.2, '#fff6df'); circ(c, 56, 287, 4.2, '#fff6df'); circ(c, 48, 287, 2, '#241a2e'); circ(c, 56, 287, 2, '#241a2e'); }
  else { line(c, 44, 287, 50, 287, '#241a2e', 2.4); line(c, 54, 287, 60, 287, '#241a2e', 2.4); }
  vignette(c);
}

// ---------- Scene 6: The Rainy Market ----------
function paintMarket(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, '#2c3a5e'], [0.55, '#4a4a73'], [1, '#5e5570']]);
  c.fillRect(0, 0, W, H);
  // rooftops silhouette
  poly(c, [[0, 150], [70, 96], [150, 150], [150, 300], [0, 300]], '#232c47');
  poly(c, [[450, 300], [450, 140], [530, 92], [600, 140], [600, 300]], '#232c47');
  for (const [x, y] of [[36, 176], [92, 196], [486, 172], [540, 200], [36, 236], [540, 252]]) {
    rr(c, x, y, 26, 34, 3); c.fillStyle = '#ffd98a'; c.fill(); line(c, x + 13, y, x + 13, y + 34, '#8a5a33', 2.5);
  }
  // string lights across (diff: one bulb out in twin)
  for (const [y0, sag] of [[64, 44], [104, 38]]) {
    c.beginPath(); c.moveTo(-6, y0); c.quadraticCurveTo(300, y0 + sag * 2, 606, y0 - 8);
    c.strokeStyle = '#141c33'; c.lineWidth = 2.5; c.stroke();
    const cols = ['#ffd94d', '#ff8fb5', '#3fd4c0', '#ffb84d', '#b79cff'];
    for (let i = 0; i < 11; i++) {
      const u = (i + 0.5) / 11;
      const x = (1 - u) * (1 - u) * -6 + 2 * (1 - u) * u * 300 + u * u * 606;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * (y0 - 8);
      const out = v === 1 && y0 === 64 && i === 6;
      circ(c, x, y + 8, 6, out ? '#5e6a80' : cols[i % cols.length]);
      if (!out) circ(c, x, y + 8, 13, '#ffd98a20');
    }
  }
  // left stall: fruit (diff: apples vs oranges)
  rr(c, 52, 238, 196, 128, 8); c.fillStyle = '#6b4a2a'; c.fill();
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#fff6df' : '#2aa896';
    poly(c, [[44 + i * 36, 196], [80 + i * 36, 196], [74 + i * 36, 232], [50 + i * 36, 232]], c.fillStyle);
    c.beginPath(); c.arc(62 + i * 36, 232, 16, 0, Math.PI); c.fill();
  }
  line(c, 44, 196, 260, 196, '#1d7a6b', 5);
  rr(c, 66, 286, 168, 12, 4); c.fillStyle = '#8a5a33'; c.fill();
  rr(c, 66, 330, 168, 12, 4); c.fillStyle = '#8a5a33'; c.fill();
  const fruit = (x, y, col) => { circ(c, x, y, 11, col); line(c, x, y - 10, x + 3, y - 16, '#2e7d4f', 2.5); ell(c, x + 7, y - 13, 6, 3.4, '#3fae6b', -0.5); };
  for (let i = 0; i < 6; i++) fruit(86 + i * 27, 274, v ? '#ff9d3d' : '#e8324f');
  for (let i = 0; i < 6; i++) fruit(86 + i * 27, 318, ['#ffd94d', '#b79cff', '#6fd3a0'][i % 3]);
  // price sign (diff: number)
  rr(c, 196, 244, 44, 34, 4); c.fillStyle = '#fff6df'; c.fill(); c.strokeStyle = '#8a5a33'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#7a3b2e'; c.font = '700 19px Georgia, serif'; c.textAlign = 'center';
  c.fillText(v ? '9' : '6', 218, 268);
  // right stall: flowers + jars
  rr(c, 356, 238, 196, 128, 8); c.fillStyle = '#6b4a2a'; c.fill();
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#fff6df' : '#e86a8a';
    poly(c, [[348 + i * 36, 196], [384 + i * 36, 196], [378 + i * 36, 232], [354 + i * 36, 232]], c.fillStyle);
    c.beginPath(); c.arc(366 + i * 36, 232, 16, 0, Math.PI); c.fill();
  }
  line(c, 348, 196, 564, 196, '#b5503f', 5);
  rr(c, 370, 286, 168, 12, 4); c.fillStyle = '#8a5a33'; c.fill();
  rr(c, 370, 330, 168, 12, 4); c.fillStyle = '#8a5a33'; c.fill();
  for (let i = 0; i < 5; i++) {
    const x = 396 + i * 32;
    poly(c, [[x - 10, 258], [x + 10, 258], [x + 6, 286], [x - 6, 286]], '#3d6e9e');
    flower(c, x - 6, 250, 0.95, ['#ff8fb5', '#ffd94d', '#b79cff', '#ffffff', '#ff9d6b'][i]);
    flower(c, x + 7, 244, 0.8, ['#ffffff', '#ff8fb5', '#ffd94d', '#ff9d6b', '#b79cff'][i]);
  }
  for (let i = 0; i < 6; i++) {
    const x = 384 + i * 27;
    rr(c, x, 302, 18, 28, 5); c.fillStyle = ['#ffb84d', '#e86a6a', '#6fd3a0', '#ffd94d', '#ff8fb5', '#b79cff'][i]; c.fill();
    rr(c, x - 1, 296, 20, 8, 3); c.fillStyle = '#5a3a14'; c.fill();
  }
  // hanging lantern between stalls (diff: colour)
  line(c, 302, 150, 302, 176, '#141c33', 3);
  lantern(c, 302, 198, 1.05, v ? '#3fd4c0' : '#ff6b6b');
  // cobblestones + puddles (diff: paper boat in puddle)
  c.fillStyle = '#3d4257'; c.fillRect(0, 366, W, H - 366);
  const cr = rng(97);
  for (let i = 0; i < 60; i++) ell(c, cr() * W, 374 + cr() * 68, 20 + cr() * 22, 7 + cr() * 5, '#ffffff0d');
  ell(c, 150, 414, 86, 15, '#5e7aa8'); ell(c, 150, 412, 74, 12, '#6e8cbc');
  ell(c, 452, 424, 96, 14, '#5e7aa8'); ell(c, 452, 422, 84, 11, '#6e8cbc');
  ell(c, 150, 410, 40, 4, '#ffd98a55'); ell(c, 452, 420, 46, 4, '#ff8fb544');
  if (v === 0) {
    poly(c, [[132, 414], [150, 396], [168, 414]], '#fff6df');
    poly(c, [[150, 396], [150, 414], [166, 414]], '#e8dcc4');
    poly(c, [[126, 414], [174, 414], [162, 422], [138, 422]], '#d9c9a8');
  }
  // umbrella figure centre (diff: umbrella colour)
  line(c, 302, 330, 302, 398, '#2b2440', 7);           // coat body hint
  poly(c, [[286, 398], [302, 322], [318, 398]], '#e8b13d'); // yellow raincoat
  circ(c, 302, 312, 13, '#f2c9a0');
  poly(c, [[290, 306], [314, 306], [306, 292], [298, 292]], '#e8b13d'); // hood
  line(c, 302, 300, 302, 262, '#5a3a14', 4);
  c.beginPath(); c.arc(302, 266, 62, Math.PI, 0); c.closePath();
  c.fillStyle = v ? '#ff6b8a' : '#2aa896'; c.fill();
  c.beginPath(); c.arc(302, 266, 62, Math.PI, 0); c.strokeStyle = '#0000002a'; c.lineWidth = 3; c.stroke();
  for (const dx of [-40, -14, 14, 40]) line(c, 302, 206, 302 + dx * 1.45, 264, '#00000022', 2.5);
  circ(c, 302, 202, 4.5, '#ffd94d');
  // cat under left stall (diff: present)
  if (v === 0) cat(c, 108, 356, 0.62, '#2b2440', { collar: '#ffd94d' });
  // bicycle right (diff: basket flowers)
  c.beginPath(); c.arc(516, 402, 24, 0, 7); c.strokeStyle = '#c8d4e8'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.arc(572, 402, 24, 0, 7); c.stroke();
  line(c, 516, 402, 542, 362, '#e86a6a', 5); line(c, 542, 362, 572, 402, '#e86a6a', 5);
  line(c, 516, 402, 548, 402, '#e86a6a', 5); line(c, 548, 402, 542, 362, '#e86a6a', 5);
  line(c, 534, 356, 550, 356, '#2b2440', 6);
  poly(c, [[556, 366], [588, 366], [582, 390], [562, 390]], '#a9713f');
  if (v === 1) { flower(c, 566, 360, 0.9, '#ff8fb5'); flower(c, 580, 356, 0.8, '#ffd94d'); }
  // rain
  const rain = rng(103);
  c.strokeStyle = '#bfe0ff40'; c.lineWidth = 1.7;
  for (let i = 0; i < 80; i++) { const x = rain() * W, y = rain() * H; line(c, x, y, x - 5, y + 16, '#bfe0ff38', 1.7); }
  vignette(c);
}

// ---------- scene registry: painter + every registered difference ----------
const SCENES = [
  { name: 'The Moonlit Garden', paint: paintGarden, par: 90, diffs: [
    [318, 58, 34, 'The wishing star vanished'],
    [512, 72, 46, 'The moon took a bite'],
    [150, 264, 34, 'A lantern changed colour'],
    [196, 245, 38, 'The owl flew away'],
    [262, 196, 44, 'A firefly swarm gathered'],
    [300, 394, 36, 'The lotus turned white'],
    [58, 386, 36, 'A mushroom turned blue'],
    [467, 341, 36, 'The cat lost her bow'],
    [530, 308, 36, 'The teapot stopped steaming'],
  ]},
  { name: 'The Velvet Crumb Bakery', paint: paintBakery, par: 95, diffs: [
    [196, 134, 34, 'Croissant became a cupcake'],
    [345, 188, 42, 'An awning stripe turned teal'],
    [168, 232, 34, 'The cherry is missing'],
    [282, 272, 36, 'A loaf went missing'],
    [348, 318, 42, 'The window cat left'],
    [516, 246, 36, 'The door lamp went out'],
    [149, 414, 42, 'The price board changed'],
    [468, 312, 38, 'A balloon changed colour'],
  ]},
  { name: 'The Harbor at Dusk', paint: paintHarbor, par: 95, diffs: [
    [258, 74, 38, 'An extra gull arrived'],
    [526, 139, 42, 'The lighthouse went dark'],
    [209, 187, 34, 'The flag changed colour'],
    [220, 260, 40, 'The sail lost its stripe'],
    [352, 340, 34, 'The boat lantern went out'],
    [132, 356, 38, 'The fish flopped away'],
    [462, 374, 38, 'The buoy changed colour'],
    [541, 394, 36, 'The barrel lost its star'],
  ]},
  { name: 'The Cozy Library', paint: paintLibrary, par: 110, diffs: [
    [508, 83, 46, 'Clouds covered the moon'],
    [135, 160, 38, 'A book turned to gold'],
    [352, 86, 46, 'The clock tells another time'],
    [352, 184, 48, 'The painting changed'],
    [268, 234, 42, 'The lamp shade changed'],
    [152, 326, 46, 'The chair cat wandered off'],
    [408, 282, 36, 'The teapot stopped steaming'],
    [376, 282, 36, 'A golden island appeared'],
    [532, 322, 38, 'The plant bloomed'],
    [300, 404, 44, 'The rug medallion changed'],
  ]},
  { name: 'The Mountain Camp', paint: paintCamp, par: 100, diffs: [
    [548, 292, 48, 'Snow melted off the pine'],
    [189, 367, 38, 'The tent patch changed'],
    [251, 284, 34, 'The tent flag changed'],
    [410, 347, 38, 'A string light went white'],
    [418, 383, 36, 'The marshmallow vanished'],
    [494, 405, 34, 'The mug changed colour'],
    [138, 378, 44, 'The guitar is gone'],
    [350, 382, 40, 'The bedroll changed colour'],
    [52, 292, 34, 'The owl fell asleep'],
  ]},
  { name: 'The Rainy Market', paint: paintMarket, par: 95, diffs: [
    [355, 112, 40, 'A festival bulb went out'],
    [150, 274, 52, 'Apples became oranges'],
    [218, 261, 38, 'The price sign changed'],
    [302, 198, 40, 'The lantern changed colour'],
    [302, 238, 56, 'The umbrella changed colour'],
    [150, 408, 44, 'The paper boat sailed away'],
    [108, 352, 40, 'The market cat slipped off'],
    [572, 366, 40, 'Flowers filled the basket'],
  ]},
];

// ---------- game state ----------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let sceneIdx = 0, found = new Set(), hints = 3, mistakes = 0, streak = 0;
let score = 0, elapsed = 0, running = false, lastTick = 0, hintIdx = -1, hintUntil = 0;
let wrongMark = null, ring = { x: 300, y: 225, show: false };
let starsWon = JSON.parse(localStorage.getItem('moth-moonlight-stars') || '{}');
let soundOn = true, audio = null;

function beep(freq, dur = 0.16, type = 'sine', gain = 0.12, when = 0) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + when + dur);
    o.connect(g).connect(audio.destination);
    o.start(audio.currentTime + when); o.stop(audio.currentTime + when + dur);
  } catch (e) { /* sound is optional */ }
}
const chime = () => { beep(880, 0.18); beep(1318, 0.24, 'sine', 0.1, 0.09); };
const thud = () => beep(160, 0.2, 'triangle', 0.14);
const fanfare = () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.3, 'sine', 0.12, i * 0.13));

function fmtTime(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }

function updateHud() {
  const total = SCENES[sceneIdx].diffs.length;
  $('countBig').textContent = found.size + ' / ' + total;
  $('remainBig').textContent = total - found.size;
  $('score').textContent = score;
  $('timer').textContent = fmtTime(elapsed);
  $('hintsLeft').textContent = hints;
  $('hintBtn').disabled = hints <= 0 || found.size >= total;
  $('streak').textContent = streak >= 2 ? '🔥 ' + streak + ' in a row!' : '';
  const dots = $('dots'); dots.innerHTML = '';
  for (let i = 0; i < total; i++) { const d = document.createElement('i'); if (i < found.size) d.className = 'on'; dots.appendChild(d); }
  $('status').textContent = found.size + ' of ' + total + ' differences found, ' + (total - found.size) + ' remain.';
}

function buildSceneButtons() {
  const box = $('scenes'); box.innerHTML = '';
  SCENES.forEach((s, i) => {
    const b = document.createElement('button');
    b.className = 'sceneBtn ghost' + (i === sceneIdx ? ' cur' : '');
    const st = starsWon[i] || 0;
    b.innerHTML = (i + 1) + '. ' + s.name.replace('The ', '') + (st ? ' <span class="stars">' + '★'.repeat(st) + '</span>' : '');
    b.onclick = () => startScene(i);
    box.appendChild(b);
  });
}

function startScene(i) {
  sceneIdx = i; found = new Set(); hints = 3; mistakes = 0; streak = 0;
  elapsed = 0; running = true; hintIdx = -1; wrongMark = null;
  $('overlay').classList.remove('show');
  $('sceneName').textContent = 'Scene ' + (i + 1) + ' of 6 · ' + SCENES[i].name;
  $('msg').textContent = SCENES[i].diffs.length + ' differences are hiding in the twin…';
  buildSceneButtons(); updateHud();
}

function markFound(idx, x, y) {
  found.add(idx); streak++;
  const gained = 100 + Math.min(streak - 1, 5) * 20;
  score += gained;
  $('msg').textContent = '✦ ' + SCENES[sceneIdx].diffs[idx][3] + '  (+' + gained + ')';
  chime(); updateHud();
  if (found.size >= SCENES[sceneIdx].diffs.length) finishScene();
}

function finishScene() {
  running = false; fanfare();
  const par = SCENES[sceneIdx].par;
  let stars = 1;
  if (mistakes <= 2 && hints >= 1) stars = 2;
  if (mistakes === 0 && hints === 3 && elapsed <= par) stars = 3;
  else if (mistakes <= 1 && elapsed <= par * 1.6) stars = Math.max(stars, 2);
  const bonus = Math.max(0, Math.round((par - elapsed) * 2)) + hints * 50;
  score += bonus;
  starsWon[sceneIdx] = Math.max(starsWon[sceneIdx] || 0, stars);
  localStorage.setItem('moth-moonlight-stars', JSON.stringify(starsWon));
  const doneCount = Object.keys(starsWon).length;
  $('ovTitle').textContent = doneCount >= 6 ? 'The whole mystery solved! 🦋' : 'Scene complete!';
  $('ovStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('ovText').textContent = 'All ' + SCENES[sceneIdx].diffs.length + ' differences found in ' + fmtTime(elapsed) +
    ' · ' + mistakes + ' wrong guess' + (mistakes === 1 ? '' : 'es') + ' · time & hint bonus +' + bonus +
    (doneCount >= 6 ? ' · Every scene cleared — the moth rests.' : ' · ' + doneCount + ' of 6 scenes cleared.');
  $('ovNext').textContent = sceneIdx >= 5 ? 'Back to Scene 1' : 'Next scene →';
  buildSceneButtons(); updateHud();
  setTimeout(() => $('overlay').classList.add('show'), 650);
}

function guess(x, y) {
  if (!running) return;
  const diffs = SCENES[sceneIdx].diffs;
  let best = -1, bestD = 1e9;
  diffs.forEach((d, i) => {
    if (found.has(i)) return;
    const dist = Math.hypot(x - d[0], y - d[1]);
    if (dist < Math.max(d[2], 34) && dist < bestD) { best = i; bestD = dist; }
  });
  if (best >= 0) { if (hintIdx === best) hintIdx = -1; markFound(best, x, y); }
  else {
    // clicking an already-found spot is forgiven
    for (const i of found) if (Math.hypot(x - diffs[i][0], y - diffs[i][1]) < 40) { $('msg').textContent = 'Already found that one.'; return; }
    mistakes++; streak = 0; score = Math.max(0, score - 25); elapsed += 5;
    wrongMark = { x, y, until: performance.now() + 700 };
    $('msg').textContent = 'Not there — the twins agree. (−25, +5s)';
    thud(); updateHud();
  }
}

function useHint() {
  if (hints <= 0 || !running) return;
  const leftIdx = SCENES[sceneIdx].diffs.map((d, i) => i).filter((i) => !found.has(i));
  if (!leftIdx.length) return;
  hints--; score = Math.max(0, score - 50);
  hintIdx = leftIdx[Math.floor(Math.random() * leftIdx.length)];
  hintUntil = performance.now() + 2600;
  $('msg').textContent = 'The moth circles somewhere… (−50)';
  beep(1174, 0.2); updateHud();
}

// ---------- rendering ----------
function drawMarkers(c, t) {
  const diffs = SCENES[sceneIdx].diffs;
  for (const i of found) {
    const [x, y] = diffs[i];
    c.beginPath(); c.arc(x, y, 27, 0, 7);
    c.strokeStyle = '#2e9e6b'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.arc(x, y, 27, 0, 7);
    c.strokeStyle = '#ffffffcc'; c.lineWidth = 1.8; c.stroke();
    circ(c, x + 20, y - 20, 11, '#2e9e6b');
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + 14.5, y - 20); c.lineTo(x + 18.5, y - 15.5); c.lineTo(x + 26, y - 25); c.stroke();
  }
  if (hintIdx >= 0 && performance.now() < hintUntil) {
    const [x, y] = diffs[hintIdx];
    const pulse = 30 + Math.sin(t / 160) * 7;
    c.beginPath(); c.arc(x, y, pulse, 0, 7);
    c.strokeStyle = '#ffd94d'; c.lineWidth = 4; c.setLineDash([9, 7]); c.stroke(); c.setLineDash([]);
    c.font = '22px serif'; c.textAlign = 'center';
    c.fillText('🦋', x + Math.cos(t / 300) * pulse, y + Math.sin(t / 300) * pulse - 6);
  }
  if (wrongMark && performance.now() < wrongMark.until) {
    const { x, y } = wrongMark;
    line(c, x - 13, y - 13, x + 13, y + 13, '#e8324f', 6);
    line(c, x + 13, y - 13, x - 13, y + 13, '#e8324f', 6);
  }
  if (ring.show) {
    c.beginPath(); c.arc(ring.x, ring.y, 24, 0, 7);
    c.strokeStyle = '#ffffffdd'; c.lineWidth = 3; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
    circ(c, ring.x, ring.y, 3, '#ffffffdd');
  }
}

function frame(t) {
  if (running && lastTick) {
    elapsed += Math.min((t - lastTick) / 1000, 0.1);
    if (Math.floor(elapsed) !== Math.floor(elapsed - (t - lastTick) / 1000)) $('timer').textContent = fmtTime(elapsed);
  }
  lastTick = t;
  const paint = SCENES[sceneIdx].paint;
  paint(lctx, 0, t); drawMarkers(lctx, t);
  paint(rctx, 1, t); drawMarkers(rctx, t);
  requestAnimationFrame(frame);
}

// ---------- input ----------
function canvasPos(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H];
}
for (const canvas of [left, right]) {
  canvas.addEventListener('click', (ev) => { const [x, y] = canvasPos(ev, canvas); ring.show = false; guess(x, y); });
  canvas.addEventListener('mousemove', (ev) => { const [x, y] = canvasPos(ev, canvas); ring.x = x; ring.y = y; });
}
$('hintBtn').onclick = useHint;
$('restartBtn').onclick = () => startScene(sceneIdx);
$('soundBtn').onclick = () => { soundOn = !soundOn; $('soundBtn').textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; };
$('ovNext').onclick = () => startScene((sceneIdx + 1) % 6);
$('ovReplay').onclick = () => startScene(sceneIdx);
window.addEventListener('keydown', (ev) => {
  const step = ev.shiftKey ? 42 : 16;
  if (ev.key.startsWith('Arrow')) {
    ring.show = true;
    if (ev.key === 'ArrowLeft') ring.x = Math.max(10, ring.x - step);
    if (ev.key === 'ArrowRight') ring.x = Math.min(W - 10, ring.x + step);
    if (ev.key === 'ArrowUp') ring.y = Math.max(10, ring.y - step);
    if (ev.key === 'ArrowDown') ring.y = Math.min(H - 10, ring.y + step);
    ev.preventDefault();
  } else if (ev.key === 'Enter' || ev.key === ' ') { ring.show = true; guess(ring.x, ring.y); ev.preventDefault(); }
  else if (ev.key === 'h' || ev.key === 'H') useHint();
  else if (ev.key === 'r' || ev.key === 'R') startScene(sceneIdx);
  else if (ev.key === 'n' || ev.key === 'N') startScene((sceneIdx + 1) % 6);
  else if (ev.key >= '1' && ev.key <= '6') startScene(Number(ev.key) - 1);
});

// ---------- staged screenshots: real mid-game states, several still hiding ----------
const SHOTS = {
  garden:  { scene: 0, found: [1, 2, 7], score: 340, time: 47, msg: '✦ The cat lost her bow  (+120)' },
  bakery:  { scene: 1, found: [2, 4, 5, 7], score: 470, time: 63, msg: '✦ The window cat left  (+140)' },
  harbor:  { scene: 2, found: [1, 3, 6], score: 330, time: 52, msg: '✦ The sail lost its stripe  (+120)' },
  library: { scene: 3, found: [2, 3, 5, 9], score: 520, time: 78, msg: '✦ The painting changed  (+160)' },
  camp:    { scene: 4, found: [1, 4, 6], score: 340, time: 55, msg: '✦ The marshmallow vanished  (+120)' },
  market:  { scene: 5, found: [0, 3, 4], score: 330, time: 49, msg: '✦ The umbrella changed colour  (+120)' },
};
if (shot && SHOTS[shot]) {
  const s = SHOTS[shot];
  startScene(s.scene);
  found = new Set(s.found); score = s.score; elapsed = s.time; streak = 3;
  $('msg').textContent = s.msg;
  updateHud();
} else {
  startScene(0);
}
requestAnimationFrame(frame);
