// sprites.js — every painted thing on a plate, drawn with canvas paths.
// A sprite is drawn centred on (0,0) inside radius r; the renderer applies
// position, flip, tilt and mirror mutations around it. `o` carries the
// resolved colour, a pattern flag and a dark (light-out) flag.

import { shade, withAlpha } from './rng.js';

const INK = 'rgba(36,22,49,0.55)';

function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, w, stroke) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.lineWidth = w; c.strokeStyle = stroke; c.lineCap = 'round'; c.stroke();
}
function glow(c, x, y, r, colour) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, withAlpha(colour.startsWith('#') ? colour : '#ffd98a', 0.55));
  g.addColorStop(1, 'rgba(255,217,138,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
function stripes(c, r, colour) {
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
  c.fillStyle = colour;
  for (let x = -r; x < r; x += r * 0.42) c.fillRect(x, -r, r * 0.2, r * 2);
  c.restore();
}
function dots(c, r, colour) {
  c.fillStyle = colour;
  for (const [x, y] of [[-0.45, -0.3], [0.1, -0.55], [0.5, -0.05], [-0.15, 0.15], [0.35, 0.45], [-0.55, 0.4]]) {
    circ(c, x * r, y * r, r * 0.13, colour);
  }
}
function windowLit(c, x, y, w, h, dark) {
  rr(c, x - w / 2, y - h / 2, w, h, 2, dark ? '#3a3450' : '#ffd98a');
  if (!dark) glow(c, x, y, w * 1.5, '#ffd98a');
  line(c, x, y - h / 2, x, y + h / 2, 1.6, INK);
}

const DRAW = {
  boat(c, r, o) {
    poly(c, [[-r, r * 0.25], [r, r * 0.25], [r * 0.68, r * 0.78], [-r * 0.68, r * 0.78]], shade(o.colour, -18));
    rr(c, -r, r * 0.08, r * 2, r * 0.22, 4, shade(o.colour, 26));
    line(c, 0, r * 0.1, 0, -r * 1.15, 4, '#6e4a2a');
    poly(c, [[4, -r * 1.12], [4, -r * 0.05], [r * 0.82, -r * 0.05]], o.pattern ? shade(o.colour, 60) : '#fff6e3');
    poly(c, [[-4, -r * 1.0], [-4, -r * 0.08], [-r * 0.62, -r * 0.08]], shade(o.colour, 40));
    if (o.pattern) dots(c, r * 0.7, shade(o.colour, -30));
    circ(c, 0, -r * 1.18, r * 0.12, '#ef6f8f');
  },
  sail(c, r, o) { DRAW.boat(c, r, o); },
  lighthouse(c, r, o) {
    poly(c, [[-r * 0.42, r], [-r * 0.3, -r * 0.62], [r * 0.3, -r * 0.62], [r * 0.42, r]], '#fff6e3');
    for (let i = 0; i < 3; i++) {
      const y = -r * 0.62 + i * r * 0.54;
      poly(c, [[-r * (0.32 + i * 0.04), y + r * 0.27], [r * (0.32 + i * 0.04), y + r * 0.27],
        [r * (0.35 + i * 0.04), y + r * 0.54], [-r * (0.35 + i * 0.04), y + r * 0.54]], o.colour);
    }
    rr(c, -r * 0.4, -r * 0.86, r * 0.8, r * 0.26, 4, '#33304a');
    if (!o.dark) {
      glow(c, 0, -r * 0.98, r * 1.5, '#ffd98a');
      poly(c, [[0, -r * 0.98], [r * 1.5, -r * 1.3], [r * 1.5, -r * 0.62]], 'rgba(255,233,168,0.35)');
    }
    rr(c, -r * 0.26, -r * 1.18, r * 0.52, r * 0.34, 4, o.dark ? '#45405e' : '#ffe9a8');
    poly(c, [[-r * 0.4, -r * 1.16], [0, -r * 1.52], [r * 0.4, -r * 1.16]], shade(o.colour, -30));
    rr(c, -r * 0.14, r * 0.55, r * 0.28, r * 0.45, 6, '#4a2f18');
    if (o.pattern) circ(c, 0, r * 0.1, r * 0.14, '#ffd93b');
  },
  buoy(c, r, o) {
    poly(c, [[-r * 0.55, r * 0.7], [r * 0.55, r * 0.7], [r * 0.3, -r * 0.5], [-r * 0.3, -r * 0.5]], o.colour);
    rr(c, -r * 0.46, -r * 0.05, r * 0.92, r * 0.3, 3, '#fff6e3');
    circ(c, 0, -r * 0.72, r * 0.2, o.dark ? '#555' : '#ffd93b');
    if (!o.dark) glow(c, 0, -r * 0.72, r * 0.9, '#ffd93b');
    ell(c, 0, r * 0.85, r * 0.9, r * 0.18, 'rgba(255,255,255,0.35)');
  },
  gull(c, r, o) {
    c.beginPath(); c.arc(-r * 0.45, 0, r * 0.5, Math.PI * 1.05, Math.PI * 1.95);
    c.lineWidth = r * 0.16; c.strokeStyle = o.colour; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.arc(r * 0.45, 0, r * 0.5, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    ell(c, 0, r * 0.12, r * 0.34, r * 0.2, '#fff6e3');
    circ(c, r * 0.34, -r * 0.02, r * 0.16, '#fff6e3');
    poly(c, [[r * 0.48, 0], [r * 0.78, r * 0.08], [r * 0.48, r * 0.16]], '#f2a93b');
  },
  lamp(c, r, o) {
    line(c, 0, r, 0, -r * 0.55, r * 0.14, '#33304a');
    poly(c, [[-r * 0.42, -r * 0.55], [r * 0.42, -r * 0.55], [r * 0.26, -r * 1.0], [-r * 0.26, -r * 1.0]], '#33304a');
    if (!o.dark) glow(c, 0, -r * 0.72, r * 1.25, '#ffd98a');
    rr(c, -r * 0.3, -r * 0.92, r * 0.6, r * 0.42, 4, o.dark ? '#45405e' : '#ffe9a8');
    rr(c, -r * 0.3, r * 0.92, r * 0.6, r * 0.14, 3, '#33304a');
  },
  crate(c, r, o) {
    rr(c, -r * 0.8, -r * 0.7, r * 1.6, r * 1.5, 5, shade(o.colour, -6));
    c.strokeStyle = shade(o.colour, -55); c.lineWidth = r * 0.1;
    c.strokeRect(-r * 0.8, -r * 0.7, r * 1.6, r * 1.5);
    line(c, -r * 0.8, -r * 0.7, r * 0.8, r * 0.8, r * 0.09, shade(o.colour, -55));
    line(c, r * 0.8, -r * 0.7, -r * 0.8, r * 0.8, r * 0.09, shade(o.colour, -55));
    if (o.pattern) circ(c, 0, 0, r * 0.24, '#fff6e3');
  },
  barrel(c, r, o) {
    ell(c, 0, 0, r * 0.62, r * 0.85, shade(o.colour, -10));
    ell(c, 0, -r * 0.82, r * 0.55, r * 0.16, shade(o.colour, 34));
    for (const y of [-0.45, 0, 0.45]) {
      c.beginPath(); c.ellipse(0, y * r, r * 0.64, r * 0.16, 0, 0, Math.PI);
      c.lineWidth = r * 0.11; c.strokeStyle = shade(o.colour, -60); c.stroke();
    }
    if (o.pattern) dots(c, r * 0.55, '#fff6e3');
  },
  house(c, r, o) {
    rr(c, -r * 0.78, -r * 0.1, r * 1.56, r * 1.0, 4, shade(o.colour, 46));
    poly(c, [[-r * 1.02, -r * 0.08], [0, -r * 1.05], [r * 1.02, -r * 0.08]], shade(o.colour, -28));
    rr(c, r * 0.42, -r * 0.95, r * 0.26, r * 0.5, 3, shade(o.colour, -50));
    rr(c, -r * 0.2, r * 0.28, r * 0.4, r * 0.62, 6, shade(o.colour, -40));
    circ(c, r * 0.1, r * 0.6, r * 0.06, '#ffd98a');
    windowLit(c, -r * 0.48, r * 0.28, r * 0.34, r * 0.4, o.dark);
    windowLit(c, r * 0.5, r * 0.28, r * 0.34, r * 0.4, o.dark);
    if (o.pattern) stripes(c, r * 0.8, 'rgba(255,246,227,0.5)');
  },
  lantern(c, r, o) {
    line(c, 0, -r * 1.25, 0, -r * 0.72, 2.5, INK);
    if (!o.dark) glow(c, 0, 0, r * 1.5, o.colour);
    ell(c, 0, 0, r * 0.68, r * 0.82, o.dark ? shade(o.colour, -70) : o.colour);
    c.strokeStyle = 'rgba(36,22,49,0.35)'; c.lineWidth = 2;
    for (const k of [-0.45, 0, 0.45]) {
      c.beginPath(); c.ellipse(0, 0, Math.abs(k) * r + r * 0.12, r * 0.82, 0, 0, 7); c.stroke();
    }
    rr(c, -r * 0.3, -r * 0.92, r * 0.6, r * 0.16, 3, '#8a6530');
    rr(c, -r * 0.3, r * 0.78, r * 0.6, r * 0.16, 3, '#8a6530');
    line(c, 0, r * 0.94, 0, r * 1.3, 3, '#c94f36');
    if (o.pattern) dots(c, r * 0.6, '#fff6e3');
  },
  stall(c, r, o) {
    rr(c, -r * 0.85, r * 0.05, r * 1.7, r * 0.85, 4, shade(o.colour, -34));
    for (let i = 0; i < 5; i++) {
      circ(c, -r * 0.6 + i * r * 0.3, r * 0.28, r * 0.15, ['#ef6f8f', '#ffd93b', '#37c8b4', '#ff9e6f', '#b388ff'][i]);
    }
    line(c, -r * 0.8, r * 0.9, -r * 0.8, -r * 0.5, 5, '#6e4a2a');
    line(c, r * 0.8, r * 0.9, r * 0.8, -r * 0.5, 5, '#6e4a2a');
    for (let i = 0; i < 6; i++) {
      const x = -r * 1.05 + i * r * 0.35;
      poly(c, [[x, -r * 0.42], [x + r * 0.35, -r * 0.42], [x + r * 0.24, -r * 0.95], [x + r * 0.1, -r * 0.95]],
        i % 2 ? '#fff6e3' : o.colour);
    }
    if (!o.dark) glow(c, 0, -r * 0.1, r * 1.1, '#ffd98a');
  },
  tent(c, r, o) {
    poly(c, [[-r, r * 0.85], [0, -r * 0.95], [r, r * 0.85]], o.colour);
    poly(c, [[0, -r * 0.95], [r, r * 0.85], [r * 0.25, r * 0.85]], shade(o.colour, -34));
    poly(c, [[-r * 0.3, r * 0.85], [0, -r * 0.1], [r * 0.3, r * 0.85]], o.dark ? '#2c1838' : '#ffd98a');
    line(c, 0, -r * 0.95, 0, -r * 1.3, 3, '#6e4a2a');
    poly(c, [[0, -r * 1.3], [r * 0.42, -r * 1.18], [0, -r * 1.05]], '#ef6f8f');
    if (o.pattern) dots(c, r * 0.75, '#fff6e3');
  },
  candle(c, r, o) {
    rr(c, -r * 0.34, -r * 0.15, r * 0.68, r * 1.05, 6, shade(o.colour, 30));
    ell(c, 0, -r * 0.15, r * 0.34, r * 0.1, '#fff6e3');
    if (!o.dark) {
      glow(c, 0, -r * 0.62, r * 1.2, '#ffb84d');
      ell(c, 0, -r * 0.62, r * 0.2, r * 0.42, '#ffb84d');
      ell(c, 0, -r * 0.55, r * 0.1, r * 0.24, '#fff3c4');
    } else {
      c.beginPath(); c.moveTo(0, -r * 0.2);
      c.quadraticCurveTo(r * 0.2, -r * 0.55, 0, -r * 0.85);
      c.lineWidth = 3; c.strokeStyle = 'rgba(200,200,220,0.7)'; c.stroke();
    }
    if (o.pattern) stripes(c, r * 0.55, shade(o.colour, -40));
  },
  kite(c, r, o) {
    poly(c, [[0, -r], [r * 0.72, -r * 0.1], [0, r * 0.85], [-r * 0.72, -r * 0.1]], o.colour);
    poly(c, [[0, -r], [r * 0.72, -r * 0.1], [0, -r * 0.1]], shade(o.colour, 42));
    poly(c, [[0, r * 0.85], [-r * 0.72, -r * 0.1], [0, -r * 0.1]], shade(o.colour, -30));
    c.beginPath(); c.moveTo(0, r * 0.85);
    c.quadraticCurveTo(r * 0.5, r * 1.3, r * 0.1, r * 1.7);
    c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    for (const t of [0.25, 0.55, 0.85]) circ(c, r * 0.32 * Math.sin(t * 5), r * (0.95 + t * 0.7), r * 0.1, '#ffd93b');
    if (o.pattern) circ(c, 0, -r * 0.1, r * 0.2, '#fff6e3');
  },
  star(c, r, o) {
    if (!o.dark) glow(c, 0, 0, r * 1.3, o.colour);
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    poly(c, pts, o.dark ? shade(o.colour, -80) : o.colour);
    circ(c, 0, 0, r * 0.18, '#fff6e3');
  },
  pine(c, r, o) {
    rr(c, -r * 0.12, r * 0.55, r * 0.24, r * 0.45, 3, '#6e4a2a');
    for (let i = 0; i < 3; i++) {
      const w = r * (1.05 - i * 0.26), y = r * (0.72 - i * 0.52);
      poly(c, [[-w, y], [0, y - r * 0.85], [w, y]], shade(o.colour, -i * 14 - 10));
    }
    if (o.pattern) for (const [x, y] of [[-0.4, 0.3], [0.35, 0], [-0.2, -0.45], [0.15, -0.8]]) {
      circ(c, x * r, y * r, r * 0.1, '#ffd93b');
    }
    circ(c, 0, -r * 1.28, r * 0.1, '#ef6f8f');
  },
  roundTree(c, r, o) {
    line(c, 0, r, 0, -r * 0.1, r * 0.22, '#6e4a2a');
    line(c, 0, r * 0.3, -r * 0.5, -r * 0.25, r * 0.13, '#6e4a2a');
    line(c, 0, r * 0.2, r * 0.5, -r * 0.35, r * 0.13, '#6e4a2a');
    for (const [x, y, rad] of [[-0.55, -0.45, 0.62], [0.55, -0.5, 0.66], [0, -0.95, 0.72], [0, -0.35, 0.7]]) {
      circ(c, x * r, y * r, rad * r, shade(o.colour, Math.round(x * 20)));
    }
    for (const [x, y] of [[-0.6, -0.6], [0.4, -0.9], [0.65, -0.3], [-0.15, -0.2], [0.1, -1.25]]) {
      circ(c, x * r, y * r, r * 0.11, o.pattern ? '#fff6e3' : '#ef6f8f');
    }
  },
  blossomTree(c, r, o) {
    line(c, 0, r, r * 0.1, -r * 0.2, r * 0.2, '#5e3a2e');
    line(c, r * 0.05, r * 0.2, -r * 0.65, -r * 0.45, r * 0.11, '#5e3a2e');
    line(c, r * 0.08, r * 0.05, r * 0.7, -r * 0.55, r * 0.11, '#5e3a2e');
    for (const [x, y, rad] of [[-0.7, -0.6, 0.55], [0.7, -0.7, 0.58], [0, -1.0, 0.68], [-0.25, -0.45, 0.6], [0.35, -0.4, 0.55]]) {
      circ(c, x * r, y * r, rad * r, shade(o.colour, Math.round((x + y) * 16)));
    }
    for (const [x, y] of [[-0.8, -0.8], [0.2, -1.3], [0.85, -0.5], [-0.1, -0.55]]) {
      circ(c, x * r, y * r, r * 0.12, '#fff6e3');
    }
  },
  palm(c, r, o) {
    c.beginPath(); c.moveTo(0, r); c.quadraticCurveTo(r * 0.25, 0, r * 0.45, -r * 0.75);
    c.lineWidth = r * 0.18; c.strokeStyle = '#8a6530'; c.lineCap = 'round'; c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.05 + i * 0.18);
      c.beginPath(); c.moveTo(r * 0.45, -r * 0.75);
      c.quadraticCurveTo(r * 0.45 + Math.cos(a) * r * 0.7, -r * 0.75 - Math.sin(a) * r * 0.55,
        r * 0.45 + Math.cos(a) * r * 1.15, -r * 0.75 - Math.sin(a) * r * 0.3 + r * 0.35);
      c.lineWidth = r * 0.13; c.strokeStyle = shade(o.colour, -i * 6); c.stroke();
    }
    circ(c, r * 0.32, -r * 0.62, r * 0.15, '#6e4a2a');
    circ(c, r * 0.58, -r * 0.6, r * 0.14, '#6e4a2a');
  },
  telescope(c, r, o) {
    line(c, 0, r * 0.1, -r * 0.6, r, r * 0.11, '#4a3a2a');
    line(c, 0, r * 0.1, r * 0.6, r, r * 0.11, '#4a3a2a');
    line(c, 0, r * 0.1, 0, r, r * 0.11, '#4a3a2a');
    c.save(); c.rotate(-0.62);
    rr(c, -r * 0.95, -r * 0.2, r * 1.9, r * 0.4, r * 0.18, o.colour);
    rr(c, r * 0.62, -r * 0.26, r * 0.34, r * 0.52, 4, shade(o.colour, -45));
    rr(c, -r * 0.2, -r * 0.2, r * 0.18, r * 0.4, 2, '#ffd98a');
    if (o.pattern) rr(c, r * 0.25, -r * 0.2, r * 0.16, r * 0.4, 2, '#fff6e3');
    c.restore();
    circ(c, 0, r * 0.05, r * 0.16, '#8a6530');
  },
  snowman(c, r, o) {
    circ(c, 0, r * 0.5, r * 0.62, '#f4f9ff');
    circ(c, 0, -r * 0.42, r * 0.44, '#ffffff');
    circ(c, -r * 0.15, -r * 0.52, r * 0.06, '#241631');
    circ(c, r * 0.15, -r * 0.52, r * 0.06, '#241631');
    poly(c, [[0, -r * 0.42], [r * 0.55, -r * 0.34], [0, -r * 0.3]], '#f28a4b');
    rr(c, -r * 0.42, -r * 0.92, r * 0.84, r * 0.14, 4, o.colour);
    rr(c, -r * 0.28, -r * 1.3, r * 0.56, r * 0.42, 4, o.colour);
    line(c, -r * 0.5, r * 0.15, -r * 1.05, -r * 0.25, r * 0.09, '#6e4a2a');
    line(c, r * 0.5, r * 0.15, r * 1.05, -r * 0.4, r * 0.09, '#6e4a2a');
    for (const y of [0.3, 0.55, 0.8]) circ(c, 0, y * r, r * 0.07, o.pattern ? '#ffd93b' : '#241631');
    rr(c, -r * 0.3, -r * 0.12, r * 0.6, r * 0.2, 6, '#ef6f8f');
  },
  crystal(c, r, o) {
    if (!o.dark) glow(c, 0, 0, r * 1.2, o.colour);
    poly(c, [[-r * 0.55, r * 0.85], [-r * 0.4, -r * 0.5], [0, -r * 1.15], [r * 0.45, -r * 0.4], [r * 0.6, r * 0.85]],
      o.dark ? shade(o.colour, -70) : o.colour);
    poly(c, [[0, -r * 1.15], [r * 0.45, -r * 0.4], [r * 0.15, r * 0.85], [-r * 0.1, r * 0.85]],
      shade(o.colour, 46));
    poly(c, [[-r * 0.85, r * 0.9], [-r * 0.7, r * 0.1], [-r * 0.4, r * 0.9]], shade(o.colour, -26));
    poly(c, [[r * 0.45, r * 0.9], [r * 0.78, r * 0.25], [r * 0.92, r * 0.9]], shade(o.colour, -16));
  },
  fish(c, r, o) {
    ell(c, 0, 0, r * 0.95, r * 0.52, o.colour);
    poly(c, [[-r * 0.8, 0], [-r * 1.35, -r * 0.55], [-r * 1.35, r * 0.55]], shade(o.colour, -34));
    poly(c, [[-r * 0.1, -r * 0.45], [r * 0.3, -r * 0.85], [r * 0.45, -r * 0.4]], shade(o.colour, -20));
    ell(c, r * 0.25, r * 0.14, r * 0.55, r * 0.3, shade(o.colour, 44));
    circ(c, r * 0.58, -r * 0.14, r * 0.13, '#fff6e3');
    circ(c, r * 0.6, -r * 0.14, r * 0.07, '#241631');
    if (o.pattern) {
      c.save(); c.beginPath(); c.ellipse(0, 0, r * 0.95, r * 0.52, 0, 0, 7); c.clip();
      c.fillStyle = 'rgba(255,246,227,0.75)';
      for (const x of [-0.45, -0.05, 0.35]) c.fillRect(x * r, -r, r * 0.16, r * 2);
      c.restore();
    }
    circ(c, r * 1.05, -r * 0.5, r * 0.11, 'rgba(255,255,255,0.65)');
    circ(c, r * 1.2, -r * 0.85, r * 0.08, 'rgba(255,255,255,0.5)');
  },
  coral(c, r, o) {
    c.lineCap = 'round';
    const branch = (x, y, len, ang, w, col) => {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      line(c, x, y, x2, y2, w, col);
      circ(c, x2, y2, w * 0.62, shade(col.startsWith('#') ? col : o.colour, 36));
      if (len > r * 0.34) {
        branch(x2, y2, len * 0.68, ang - 0.5, w * 0.72, col);
        branch(x2, y2, len * 0.62, ang + 0.45, w * 0.72, col);
      }
    };
    branch(0, r * 0.9, r * 0.85, -Math.PI / 2, r * 0.24, o.colour);
    branch(-r * 0.45, r * 0.92, r * 0.55, -Math.PI / 2 - 0.35, r * 0.18, shade(o.colour, -22));
    branch(r * 0.48, r * 0.92, r * 0.5, -Math.PI / 2 + 0.4, r * 0.18, shade(o.colour, 18));
  },
  shell(c, r, o) {
    c.beginPath(); c.arc(0, r * 0.35, r * 0.85, Math.PI, 0); c.closePath();
    c.fillStyle = o.colour; c.fill();
    c.strokeStyle = shade(o.colour, -45); c.lineWidth = 2.5;
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI + i * Math.PI / 6;
      line(c, 0, r * 0.35, Math.cos(a) * r * 0.85, r * 0.35 + Math.sin(a) * r * 0.85, 2.5, shade(o.colour, -45));
    }
    ell(c, 0, r * 0.42, r * 0.5, r * 0.18, shade(o.colour, 40));
    circ(c, 0, r * 0.05, r * 0.2, '#fff6e3');
    if (o.pattern) dots(c, r * 0.6, '#fff6e3');
  },
  starfish(c, r, o) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.5 : r * 0.98;
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    poly(c, pts, o.colour);
    for (const [x, y] of [[0, 0], [0, -0.55], [-0.5, 0.3], [0.5, 0.3], [-0.25, -0.2], [0.25, -0.2]]) {
      circ(c, x * r, y * r, r * 0.09, o.pattern ? '#fff6e3' : shade(o.colour, -46));
    }
  },
  kelp(c, r, o) {
    for (const off of [-0.45, 0, 0.45]) {
      c.beginPath(); c.moveTo(off * r, r);
      c.bezierCurveTo(off * r - r * 0.4, r * 0.3, off * r + r * 0.4, -r * 0.3, off * r, -r * 1.05);
      c.lineWidth = r * 0.2; c.strokeStyle = shade(o.colour, Math.round(off * 40));
      c.lineCap = 'round'; c.stroke();
      ell(c, off * r + r * 0.22, -r * 0.35, r * 0.16, r * 0.3, shade(o.colour, 30), 0.5);
    }
  },
  book(c, r, o) {
    rr(c, -r * 0.72, -r * 0.88, r * 1.44, r * 1.76, 6, shade(o.colour, -22));
    rr(c, -r * 0.58, -r * 0.74, r * 1.16, r * 1.48, 4, '#fff6e3');
    rr(c, -r * 0.72, -r * 0.88, r * 0.24, r * 1.76, 6, shade(o.colour, -52));
    for (let i = 0; i < 4; i++) line(c, -r * 0.28, -r * 0.45 + i * r * 0.32, r * 0.42, -r * 0.45 + i * r * 0.32, 3, '#b8a888');
    circ(c, r * 0.07, -r * 0.52, r * 0.17, o.pattern ? '#ef6f8f' : o.colour);
    poly(c, [[r * 0.3, r * 0.88], [r * 0.52, r * 0.88], [r * 0.52, r * 1.25], [r * 0.41, r * 1.1], [r * 0.3, r * 1.25]], '#ef6f8f');
  },
  pumpkin(c, r, o) {
    for (const k of [-0.62, -0.32, 0, 0.32, 0.62]) {
      ell(c, k * r, 0, r * 0.42, r * 0.78, shade(o.colour, Math.round(-Math.abs(k) * 44)));
    }
    rr(c, -r * 0.1, -r * 1.02, r * 0.2, r * 0.34, 4, '#4f6e26');
    if (!o.dark) glow(c, 0, 0, r * 1.15, '#ffb84d');
    poly(c, [[-r * 0.42, -r * 0.2], [-r * 0.14, -r * 0.2], [-r * 0.28, r * 0.08]], o.dark ? '#5e3418' : '#ffe9a8');
    poly(c, [[r * 0.14, -r * 0.2], [r * 0.42, -r * 0.2], [r * 0.28, r * 0.08]], o.dark ? '#5e3418' : '#ffe9a8');
    c.beginPath(); c.arc(0, r * 0.18, r * 0.42, 0.25, Math.PI - 0.25);
    c.lineWidth = r * 0.13; c.strokeStyle = o.dark ? '#5e3418' : '#ffe9a8'; c.stroke();
  },
  mushroom(c, r, o) {
    rr(c, -r * 0.3, -r * 0.05, r * 0.6, r * 0.95, r * 0.24, '#fff0d6');
    c.beginPath(); c.arc(0, r * 0.02, r * 0.98, Math.PI, 0); c.closePath();
    c.fillStyle = o.colour; c.fill();
    ell(c, 0, r * 0.04, r * 0.98, r * 0.16, shade(o.colour, -40));
    for (const [x, y, rad] of [[-0.5, -0.45, 0.17], [0.05, -0.72, 0.2], [0.55, -0.38, 0.15], [-0.15, -0.25, 0.12]]) {
      circ(c, x * r, y * r, rad * r, o.pattern ? '#ffd93b' : '#fff6e3');
    }
    circ(c, -r * 0.12, r * 0.42, r * 0.07, '#241631');
    circ(c, r * 0.14, r * 0.42, r * 0.07, '#241631');
    c.beginPath(); c.arc(0, r * 0.5, r * 0.16, 0.3, Math.PI - 0.3);
    c.lineWidth = 2.5; c.strokeStyle = '#241631'; c.stroke();
  },
  flower(c, r, o) {
    line(c, 0, r, 0, -r * 0.1, r * 0.13, '#4f7e35');
    ell(c, -r * 0.3, r * 0.45, r * 0.34, r * 0.16, '#5e9a45', -0.6);
    ell(c, r * 0.3, r * 0.62, r * 0.34, r * 0.16, '#4f7e35', 0.6);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ell(c, Math.cos(a) * r * 0.42, -r * 0.45 + Math.sin(a) * r * 0.42, r * 0.34, r * 0.22, o.colour, a);
    }
    circ(c, 0, -r * 0.45, r * 0.3, o.pattern ? '#fff6e3' : '#ffd93b');
    circ(c, 0, -r * 0.45, r * 0.14, shade(o.colour, -40));
  },
  sunflower(c, r, o) {
    line(c, 0, r * 1.1, 0, -r * 0.15, r * 0.14, '#4f7e35');
    ell(c, -r * 0.34, r * 0.55, r * 0.38, r * 0.17, '#5e9a45', -0.6);
    ell(c, r * 0.34, r * 0.75, r * 0.38, r * 0.17, '#4f7e35', 0.6);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      ell(c, Math.cos(a) * r * 0.62, -r * 0.5 + Math.sin(a) * r * 0.62, r * 0.36, r * 0.17,
        o.pattern && i % 2 ? '#fff6e3' : o.colour, a);
    }
    circ(c, 0, -r * 0.5, r * 0.46, '#6e4a2a');
    for (const [x, y] of [[-0.2, -0.65], [0.15, -0.7], [0, -0.4], [-0.25, -0.35], [0.28, -0.38]]) {
      circ(c, x * r, y * r, r * 0.07, '#4a2f18');
    }
  },
  cactus(c, r, o) {
    rr(c, -r * 0.26, -r * 1.0, r * 0.52, r * 1.95, r * 0.26, o.colour);
    rr(c, -r * 0.85, -r * 0.45, r * 0.36, r * 0.8, r * 0.18, shade(o.colour, -14));
    rr(c, -r * 0.85, r * 0.05, r * 0.62, r * 0.32, r * 0.16, shade(o.colour, -14));
    rr(c, r * 0.5, -r * 0.7, r * 0.36, r * 0.85, r * 0.18, shade(o.colour, 12));
    rr(c, r * 0.24, -r * 0.18, r * 0.62, r * 0.32, r * 0.16, shade(o.colour, 12));
    circ(c, 0, -r * 1.08, r * 0.2, '#ef6f8f');
    circ(c, 0, -r * 1.08, r * 0.09, '#ffd93b');
    if (o.pattern) dots(c, r * 0.5, '#fff6e3');
  },
  umbrella(c, r, o) {
    c.beginPath(); c.arc(0, r * 0.1, r * 1.05, Math.PI, 0); c.closePath();
    c.fillStyle = o.colour; c.fill();
    for (let i = 0; i < 4; i++) {
      const a = Math.PI + (i + 0.5) * Math.PI / 4;
      poly(c, [[0, r * 0.1], [Math.cos(a - 0.39) * r * 1.05, r * 0.1 + Math.sin(a - 0.39) * r * 1.05],
        [Math.cos(a + 0.39) * r * 1.05, r * 0.1 + Math.sin(a + 0.39) * r * 1.05]],
        i % 2 ? shade(o.colour, 44) : o.colour);
    }
    line(c, 0, -r * 0.95, 0, -r * 1.2, 4, '#33304a');
    line(c, 0, r * 0.1, 0, r * 0.95, 4.5, '#33304a');
    c.beginPath(); c.arc(r * 0.18, r * 0.95, r * 0.18, Math.PI, 0, true);
    c.lineWidth = 4.5; c.strokeStyle = '#33304a'; c.stroke();
  },
  sign(c, r, o) {
    line(c, 0, r, 0, -r * 0.9, r * 0.13, '#33304a');
    rr(c, -r * 0.85, -r * 0.95, r * 1.7, r * 0.72, 8, o.dark ? shade(o.colour, -70) : o.colour);
    if (!o.dark) glow(c, 0, -r * 0.6, r * 1.25, o.colour);
    c.fillStyle = '#fff6e3'; c.font = `900 ${r * 0.5}px Georgia, serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.pattern ? '?' : '✦', 0, -r * 0.57);
    rr(c, -r * 0.6, -r * 0.08, r * 1.2, r * 0.44, 6, shade(o.colour, -36));
  },
  pagoda(c, r, o) {
    rr(c, -r * 0.55, r * 0.25, r * 1.1, r * 0.72, 3, shade(o.colour, 52));
    rr(c, -r * 0.42, -r * 0.42, r * 0.84, r * 0.62, 3, shade(o.colour, 66));
    rr(c, -r * 0.3, -r * 1.0, r * 0.6, r * 0.52, 3, shade(o.colour, 80));
    for (const [y, w] of [[0.28, 1.05], [-0.4, 0.85], [-0.98, 0.65]]) {
      poly(c, [[-w * r, y * r], [-w * r * 0.7, (y - 0.34) * r], [w * r * 0.7, (y - 0.34) * r], [w * r, y * r],
        [w * r * 0.55, (y - 0.12) * r], [-w * r * 0.55, (y - 0.12) * r]], shade(o.colour, -30));
    }
    windowLit(c, 0, r * 0.6, r * 0.3, r * 0.42, o.dark);
    windowLit(c, 0, -r * 0.12, r * 0.24, r * 0.34, o.dark);
    line(c, 0, -r * 1.32, 0, -r * 1.58, 3.5, '#8a6530');
    circ(c, 0, -r * 1.62, r * 0.1, '#ffd93b');
  },
  gate(c, r, o) {
    rr(c, -r * 0.78, -r * 0.55, r * 0.24, r * 1.55, 4, o.colour);
    rr(c, r * 0.54, -r * 0.55, r * 0.24, r * 1.55, 4, o.colour);
    rr(c, -r * 1.05, -r * 1.02, r * 2.1, r * 0.3, 6, shade(o.colour, -26));
    rr(c, -r * 0.85, -r * 0.42, r * 1.7, r * 0.2, 5, shade(o.colour, -12));
    rr(c, -r * 0.11, -r * 0.72, r * 0.22, r * 0.5, 3, shade(o.colour, -12));
    if (o.pattern) circ(c, 0, -r * 0.87, r * 0.13, '#ffd93b');
    if (!o.dark) { glow(c, -r * 0.66, -r * 0.2, r * 0.7, '#ffd98a'); glow(c, r * 0.66, -r * 0.2, r * 0.7, '#ffd98a'); }
  },
  igloo(c, r, o) {
    c.beginPath(); c.arc(0, r * 0.72, r * 1.02, Math.PI, 0); c.closePath();
    c.fillStyle = shade(o.colour, 60); c.fill();
    c.strokeStyle = 'rgba(90,130,180,0.5)'; c.lineWidth = 2.5;
    for (const k of [0.35, 0.65]) {
      c.beginPath(); c.arc(0, r * 0.72, r * 1.02 * k + r * 0.2, Math.PI, 0); c.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const a = Math.PI + i * Math.PI / 6;
      line(c, Math.cos(a) * r * 0.35, r * 0.72 + Math.sin(a) * r * 0.35,
        Math.cos(a) * r * 1.0, r * 0.72 + Math.sin(a) * r * 1.0, 2.5, 'rgba(90,130,180,0.5)');
    }
    c.beginPath(); c.arc(0, r * 0.72, r * 0.34, Math.PI, 0); c.closePath();
    c.fillStyle = o.dark ? '#33506e' : '#ffd98a'; c.fill();
    if (!o.dark) glow(c, 0, r * 0.5, r * 0.85, '#ffd98a');
  },
  windmill(c, r, o) {
    poly(c, [[-r * 0.55, r], [-r * 0.3, -r * 0.55], [r * 0.3, -r * 0.55], [r * 0.55, r]], shade(o.colour, 40));
    poly(c, [[-r * 0.42, -r * 0.5], [0, -r * 1.0], [r * 0.42, -r * 0.5]], shade(o.colour, -34));
    rr(c, -r * 0.16, r * 0.45, r * 0.32, r * 0.55, 6, shade(o.colour, -44));
    windowLit(c, 0, -r * 0.05, r * 0.26, r * 0.34, o.dark);
    c.save(); c.translate(0, -r * 0.72); c.rotate(o.variant * 0.4);
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(i * Math.PI / 2);
      poly(c, [[0, 0], [r * 0.2, -r * 0.28], [r * 0.16, -r * 1.05], [-r * 0.05, -r * 1.0]],
        o.pattern && i % 2 ? '#ef6f8f' : '#fff6e3');
      c.restore();
    }
    c.restore();
    circ(c, 0, -r * 0.72, r * 0.13, '#8a6530');
  },
  clock(c, r, o) {
    rr(c, -r * 0.52, -r * 0.35, r * 1.04, r * 1.35, 5, shade(o.colour, -18));
    poly(c, [[-r * 0.72, -r * 0.32], [0, -r * 1.25], [r * 0.72, -r * 0.32]], shade(o.colour, -52));
    if (!o.dark) glow(c, 0, -r * 0.02, r * 1.05, '#ffd98a');
    circ(c, 0, -r * 0.02, r * 0.52, o.dark ? '#8a84a8' : '#fff6e3');
    c.beginPath(); c.arc(0, -r * 0.02, r * 0.52, 0, 7);
    c.lineWidth = r * 0.09; c.strokeStyle = '#8a6530'; c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      circ(c, Math.cos(a) * r * 0.4, -r * 0.02 + Math.sin(a) * r * 0.4, r * 0.045, '#4a2f18');
    }
    const hourA = (o.variant * 1.7) - Math.PI / 2;
    line(c, 0, -r * 0.02, Math.cos(hourA) * r * 0.3, -r * 0.02 + Math.sin(hourA) * r * 0.3, r * 0.09, '#241631');
    const minA = hourA + 2.2;
    line(c, 0, -r * 0.02, Math.cos(minA) * r * 0.42, -r * 0.02 + Math.sin(minA) * r * 0.42, r * 0.06, '#241631');
    windowLit(c, 0, r * 0.68, r * 0.3, r * 0.4, o.dark);
    circ(c, 0, -r * 1.32, r * 0.1, '#ffd93b');
  },
};

/** Draw one sprite. opts: { colour, pattern, dark, variant }. */
export function drawSprite(ctx, kind, r, opts) {
  const draw = DRAW[kind] || DRAW.star;
  draw(ctx, r, opts);
}

export const SPRITE_KINDS = Object.keys(DRAW);
