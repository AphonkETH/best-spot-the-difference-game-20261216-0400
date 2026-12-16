// backdrop.js — paints everything behind the sprites: sky gradient,
// celestial body, distant silhouettes, ground or water, scatter detail and
// a vignette. Identical on both panels (same seed), so only the registered
// differences ever differ.

import { mulberry32, range, shade, withAlpha } from './rng.js';
import { PANEL_W, PANEL_H } from './plates.js';

function skyGradient(ctx, plate) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, plate.sky[0]);
  g.addColorStop(0.62, plate.sky[1]);
  g.addColorStop(1, shade(plate.ground[0], 6));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

function celestial(ctx, plate, rng) {
  if (plate.celestial === 'none') return;
  const x = range(rng, 560, 670), y = range(rng, 62, 104), r = plate.celestial === 'sun' ? 42 : 34;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3.1);
  halo.addColorStop(0, plate.celestial === 'sun' ? 'rgba(255,214,120,0.75)' : 'rgba(230,238,255,0.5)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, r * 3.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = plate.celestial === 'sun' ? '#ffd873' : '#f2f5ff';
  ctx.fill();
  if (plate.celestial === 'moon') {
    ctx.beginPath(); ctx.arc(x + r * 0.42, y - r * 0.3, r * 0.82, 0, 7);
    ctx.fillStyle = plate.sky[0]; ctx.globalAlpha = 0.88; ctx.fill(); ctx.globalAlpha = 1;
    for (const [dx, dy, dr] of [[-0.4, 0.3, 0.14], [-0.1, 0.55, 0.1], [-0.55, -0.1, 0.09]]) {
      ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, dr * r, 0, 7);
      ctx.fillStyle = 'rgba(170,185,220,0.55)'; ctx.fill();
    }
  } else {
    ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, 7);
    ctx.fillStyle = '#ffe9a8'; ctx.fill();
  }
}

function clouds(ctx, plate, rng) {
  const dark = ['market', 'alpine', 'desert', 'alley', 'aurora', 'clocktower', 'hollow'].includes(plate.backdrop);
  ctx.fillStyle = dark ? 'rgba(255,246,227,0.10)' : 'rgba(255,255,255,0.72)';
  for (let i = 0; i < 7; i++) {
    const x = range(rng, 30, PANEL_W - 30), y = range(rng, 34, 190), s = range(rng, 0.7, 1.5);
    for (const [dx, dy, r] of [[0, 0, 30], [-34, 7, 22], [34, 8, 24], [-12, -12, 24], [16, -9, 20]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.58 * s, 0, 0, 7);
      ctx.fill();
    }
  }
}

function auroraRibbons(ctx, rng) {
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    const baseY = 60 + band * 44;
    ctx.moveTo(-20, baseY + 40);
    for (let x = 0; x <= PANEL_W; x += 60) {
      ctx.lineTo(x, baseY + Math.sin(x / 130 + band * 1.7) * 34);
    }
    ctx.lineTo(PANEL_W + 20, baseY + 120);
    ctx.lineTo(-20, baseY + 150);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 150);
    const hues = ['rgba(94,242,184,0.34)', 'rgba(55,200,180,0.26)', 'rgba(179,136,255,0.22)'];
    g.addColorStop(0, hues[band]);
    g.addColorStop(1, 'rgba(94,242,184,0)');
    ctx.fillStyle = g;
    ctx.fill();
  }
  void rng;
}

function silhouettes(ctx, plate, rng) {
  const horizon = 392;
  const colour = shade(plate.sky[0], -34);
  ctx.fillStyle = withAlpha(colour.startsWith('#') ? colour : plate.sky[0], 0.5);
  if (plate.silhouette === 'peaks') {
    ctx.beginPath(); ctx.moveTo(0, horizon);
    let x = 0;
    while (x < PANEL_W) {
      const peakX = x + range(rng, 60, 130), peakY = horizon - range(rng, 90, 210);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(peakX + range(rng, 50, 110), horizon - range(rng, 10, 60));
      x = peakX + 90;
    }
    ctx.lineTo(PANEL_W, horizon); ctx.closePath(); ctx.fill();
    // snow caps
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 6; i++) {
      const px = range(rng, 40, PANEL_W - 40), py = horizon - range(rng, 130, 205);
      ctx.beginPath();
      ctx.moveTo(px - 26, py + 34); ctx.lineTo(px, py); ctx.lineTo(px + 26, py + 34);
      ctx.lineTo(px + 10, py + 26); ctx.lineTo(px, py + 36); ctx.lineTo(px - 12, py + 25);
      ctx.closePath(); ctx.fill();
    }
  } else if (plate.silhouette === 'roofs') {
    let x = -10;
    while (x < PANEL_W) {
      const w = range(rng, 62, 118), h = range(rng, 80, 190);
      ctx.fillRect(x, horizon - h, w, h);
      ctx.beginPath();
      ctx.moveTo(x - 6, horizon - h);
      ctx.lineTo(x + w / 2, horizon - h - range(rng, 24, 52));
      ctx.lineTo(x + w + 6, horizon - h);
      ctx.closePath(); ctx.fill();
      // lit windows in the distance
      ctx.fillStyle = 'rgba(255,217,138,0.85)';
      for (let wy = horizon - h + 22; wy < horizon - 16; wy += 30) {
        for (let wx = x + 12; wx < x + w - 12; wx += 26) {
          if (rng() < 0.55) ctx.fillRect(wx, wy, 9, 13);
        }
      }
      ctx.fillStyle = withAlpha(colour.startsWith('#') ? colour : plate.sky[0], 0.5);
      x += w + range(rng, 2, 14);
    }
  } else if (plate.silhouette === 'trees') {
    for (let x = 6; x < PANEL_W; x += range(rng, 34, 58)) {
      const h = range(rng, 90, 190);
      ctx.fillRect(x + 8, horizon - h * 0.45, 9, h * 0.45);
      for (const [dx, dy, r] of [[0, 0, 34], [-24, 18, 26], [24, 16, 27], [0, -30, 28]]) {
        ctx.beginPath();
        ctx.arc(x + 12 + dx, horizon - h * 0.45 + dy - 26, r, 0, 7);
        ctx.fill();
      }
    }
  } else if (plate.silhouette === 'dunes' || plate.silhouette === 'hills') {
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let x = 0; x <= PANEL_W; x += 40) {
        ctx.lineTo(x, horizon - 40 - layer * 34 + Math.sin(x / 150 + layer * 2.1) * (34 - layer * 6));
      }
      ctx.lineTo(PANEL_W, horizon); ctx.closePath();
      ctx.fillStyle = withAlpha(plate.ground[0], 0.34 + layer * 0.16);
      ctx.fill();
    }
  } else if (plate.silhouette === 'reef') {
    for (let x = 10; x < PANEL_W; x += range(rng, 46, 84)) {
      const h = range(rng, 60, 170);
      ctx.beginPath();
      ctx.ellipse(x, horizon - h / 2 + 60, range(rng, 26, 48), h / 2, 0, 0, 7);
      ctx.fill();
    }
  }
}

function ground(ctx, plate, rng) {
  const horizon = plate.backdrop === 'lagoon' ? 470 : 392;
  const g = ctx.createLinearGradient(0, horizon, 0, PANEL_H);
  g.addColorStop(0, plate.ground[0]);
  g.addColorStop(1, plate.ground[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 14);
  for (let x = 0; x <= PANEL_W; x += 50) {
    ctx.lineTo(x, horizon + Math.sin(x / 170 + plate.seed) * 12);
  }
  ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H);
  ctx.closePath(); ctx.fill();

  if (plate.backdrop === 'harbour') {
    // sun glitter path on the water
    ctx.fillStyle = 'rgba(255,233,168,0.5)';
    for (let i = 0; i < 46; i++) {
      const y = range(rng, horizon + 16, PANEL_H - 14);
      const spread = 26 + (y - horizon) * 0.55;
      const x = 615 + range(rng, -spread, spread);
      ctx.fillRect(x, y, range(rng, 12, 44), 3.2);
    }
  }
  if (plate.backdrop === 'lagoon') {
    // god rays
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 5; i++) {
      const x = 80 + i * 150 + range(rng, -30, 30);
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 52, 0); ctx.lineTo(x + 150, PANEL_H); ctx.lineTo(x + 40, PANEL_H);
      ctx.closePath(); ctx.fill();
    }
  }
  if (plate.backdrop === 'alley' || plate.backdrop === 'market') {
    // wet-stone / plaza sheen
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.ellipse(range(rng, 20, PANEL_W - 20), range(rng, horizon + 30, PANEL_H - 12),
        range(rng, 24, 70), range(rng, 4, 9), 0, 0, 7);
      ctx.fill();
    }
  }
}

function scatter(ctx, plate, rng) {
  const kind = plate.scatter;
  for (let i = 0; i < 110; i++) {
    const x = range(rng, 8, PANEL_W - 8);
    const inSky = ['star', 'rain', 'petal', 'firefly'].includes(kind);
    const y = inSky ? range(rng, 10, PANEL_H - 40) : range(rng, 400, PANEL_H - 10);
    if (kind === 'star') {
      const r = range(rng, 1.2, 3.2);
      ctx.fillStyle = `rgba(255,246,227,${range(rng, 0.4, 1)})`;
      ctx.beginPath(); ctx.arc(x, Math.min(y, 380), r, 0, 7); ctx.fill();
      if (r > 2.6) {
        ctx.strokeStyle = 'rgba(255,246,227,0.55)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - 7, Math.min(y, 380)); ctx.lineTo(x + 7, Math.min(y, 380));
        ctx.moveTo(x, Math.min(y, 380) - 7); ctx.lineTo(x, Math.min(y, 380) + 7);
        ctx.stroke();
      }
    } else if (kind === 'wave') {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, range(rng, 9, 18), Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    } else if (kind === 'bubble') {
      const yy = range(rng, 20, PANEL_H - 30);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, yy, range(rng, 2.5, 7), 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(x - 2, yy - 2, 1.4, 0, 7); ctx.fill();
    } else if (kind === 'leaf' || kind === 'petal') {
      const yy = range(rng, 30, PANEL_H - 16);
      ctx.save(); ctx.translate(x, yy); ctx.rotate(range(rng, 0, 6.3));
      ctx.fillStyle = kind === 'petal' ? 'rgba(255,196,220,0.85)' : 'rgba(232,137,90,0.8)';
      ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 3.4, 0, 0, 7); ctx.fill();
      ctx.restore();
    } else if (kind === 'rain') {
      const yy = range(rng, 0, PANEL_H - 30);
      ctx.strokeStyle = 'rgba(168,216,240,0.4)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - 5, yy + 17); ctx.stroke();
    } else if (kind === 'firefly') {
      const yy = range(rng, 60, PANEL_H - 30);
      const halo = ctx.createRadialGradient(x, yy, 0, x, yy, 11);
      halo.addColorStop(0, 'rgba(220,255,150,0.95)');
      halo.addColorStop(1, 'rgba(220,255,150,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(x, yy, 11, 0, 7); ctx.fill();
    }
  }
}

function vignette(ctx, plate) {
  const g = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42,
    PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.92);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(20,10,34,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // inner gilt keyline, like a mounted plate
  ctx.strokeStyle = withAlpha(plate.accent, 0.85);
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, PANEL_W - 18, PANEL_H - 18);
  ctx.strokeStyle = 'rgba(255,246,227,0.5)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(16, 16, PANEL_W - 32, PANEL_H - 32);
}

/** Paint the full backdrop of a plate into ctx (760x600 space). */
export function paintBackdrop(ctx, plate) {
  const rng = mulberry32(plate.seed * 7 + 13);
  skyGradient(ctx, plate);
  if (plate.backdrop === 'aurora') auroraRibbons(ctx, rng);
  celestial(ctx, plate, rng);
  clouds(ctx, plate, rng);
  silhouettes(ctx, plate, rng);
  ground(ctx, plate, rng);
  scatter(ctx, plate, rng);
  vignette(ctx, plate);
}
