// render.js — paints a finished plate once to an offscreen canvas (backdrop
// + sprites, with the mirror's mutations on side B), then each frame blits
// it and draws the living layer: found rings, hint pulse, wrong-click X,
// keyboard reticle, magnifier and celebration particles.

import { paintBackdrop } from './backdrop.js';
import { drawSprite } from './sprites.js';
import { mutationFor } from './objects.js';
import { PANEL_W, PANEL_H } from './plates.js';

function resolveObjectStyle(plate, obj, mutation, side) {
  let colour = plate.palette[obj.colour % plate.palette.length];
  let pattern = false;
  let dark = false;
  let scale = 1;
  let flip = obj.flip;
  let tilt = obj.tilt;
  let visible = true;
  if (side === 'B' && mutation) {
    switch (mutation) {
      case 'recolour':
        colour = plate.palette[(obj.colour + 3) % plate.palette.length];
        break;
      case 'vanish': visible = false; break;
      case 'shrink': scale = 0.62; break;
      case 'grow': scale = 1.42; break;
      case 'flip': flip = -flip; break;
      case 'tilt': tilt += 0.34; break;
      case 'pattern': pattern = true; break;
      case 'dark': dark = true; break;
      default: break;
    }
  }
  if (side === 'A' && mutation === 'appear') visible = false;
  return { colour, pattern, dark, scale, flip, tilt, visible };
}

/** Paint one side ('A' original, 'B' mirror) into a fresh offscreen canvas. */
export function paintPlate(plate, layout, side) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_W;
  canvas.height = PANEL_H;
  const ctx = canvas.getContext('2d');
  paintBackdrop(ctx, plate);

  // Painter's order: back rows first, landmarks among their row.
  const ordered = layout.objects.slice().sort((a, b) => (a.y - b.y));
  for (const obj of ordered) {
    const mutation = mutationFor(layout.differences, obj.id);
    const style = resolveObjectStyle(plate, obj, mutation, side);
    if (!style.visible) continue;
    // soft contact shadow (not for things that fly or swim)
    if (!['gull', 'kite', 'star', 'fish'].includes(obj.kind)) {
      ctx.beginPath();
      ctx.ellipse(obj.x, obj.y + obj.r * 0.92, obj.r * 0.72, obj.r * 0.17, 0, 0, 7);
      ctx.fillStyle = 'rgba(20,10,34,0.22)';
      ctx.fill();
    }
    ctx.save();
    ctx.translate(obj.x, obj.y);
    ctx.rotate(style.tilt);
    ctx.scale(style.flip * style.scale, style.scale);
    drawSprite(ctx, obj.kind, obj.r, {
      colour: style.colour, pattern: style.pattern, dark: style.dark, variant: obj.variant,
    });
    ctx.restore();
  }
  return canvas;
}

function foundRing(ctx, diff, now, foundAt) {
  const age = Math.min(1, (now - foundAt) / 380);
  const pop = 1 + Math.sin(age * Math.PI) * 0.22;
  const r = (diff.r * 0.78) * pop;
  ctx.save();
  ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, 7);
  ctx.lineWidth = 6; ctx.strokeStyle = '#ffd93b'; ctx.stroke();
  ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, 7);
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#fff6e3'; ctx.stroke();
  // check badge at the ring's shoulder
  const bx = diff.x + r * 0.74, by = diff.y - r * 0.74;
  ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7);
  ctx.fillStyle = '#37c8b4'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff6e3'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 7, by + 0.5); ctx.lineTo(bx - 2, by + 6); ctx.lineTo(bx + 8, by - 6);
  ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

function hintPulse(ctx, diff, now) {
  const phase = (now % 1100) / 1100;
  for (const k of [0, 0.5]) {
    const p = (phase + k) % 1;
    ctx.beginPath();
    ctx.arc(diff.x, diff.y, 26 + p * 74, 0, 7);
    ctx.lineWidth = 5 - p * 3;
    ctx.strokeStyle = `rgba(55,224,200,${0.95 - p * 0.85})`;
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(diff.x, diff.y, 10, 0, 7);
  ctx.fillStyle = 'rgba(55,224,200,0.9)'; ctx.fill();
}

function wrongMark(ctx, mark, now) {
  const age = (now - mark.at) / 650;
  if (age >= 1) return;
  const r = 20 * (1 + age * 0.5);
  ctx.save();
  ctx.globalAlpha = 1 - age;
  ctx.lineWidth = 7; ctx.strokeStyle = '#e84d6f'; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mark.x - r, mark.y - r); ctx.lineTo(mark.x + r, mark.y + r);
  ctx.moveTo(mark.x + r, mark.y - r); ctx.lineTo(mark.x - r, mark.y + r);
  ctx.stroke();
  ctx.restore();
}

function reticle(ctx, pos) {
  ctx.save();
  ctx.beginPath(); ctx.arc(pos.x, pos.y, 26, 0, 7);
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffd93b'; ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,246,227,0.9)';
  for (const [dx, dy] of [[0, -38], [0, 38], [-38, 0], [38, 0]]) {
    ctx.beginPath();
    ctx.moveTo(pos.x + dx * 0.72, pos.y + dy * 0.72);
    ctx.lineTo(pos.x + dx, pos.y + dy);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(pos.x, pos.y, 3.5, 0, 7);
  ctx.fillStyle = '#ffd93b'; ctx.fill();
  ctx.restore();
}

function magnifier(ctx, source, pos) {
  const R = 118, zoom = 2.1;
  ctx.save();
  ctx.beginPath(); ctx.arc(pos.x, pos.y, R, 0, 7); ctx.clip();
  ctx.drawImage(source,
    pos.x - R / zoom, pos.y - R / zoom, (R * 2) / zoom, (R * 2) / zoom,
    pos.x - R, pos.y - R, R * 2, R * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(pos.x, pos.y, R, 0, 7);
  ctx.lineWidth = 7; ctx.strokeStyle = '#caa15e'; ctx.stroke();
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#fff6e3'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pos.x + R * 0.72, pos.y + R * 0.72);
  ctx.lineTo(pos.x + R * 1.12, pos.y + R * 1.12);
  ctx.lineWidth = 15; ctx.strokeStyle = '#8a6530'; ctx.lineCap = 'round'; ctx.stroke();
}

/**
 * Draw one panel frame. view: { found: Map<diffId, foundAtMs>, hintDiff,
 * wrongMarks: [{x,y,at,side}], side, reticle: {x,y,side}|null,
 * magnifier: {x,y,side}|null, particles: [...] }
 */
export function drawPanel(ctx, painted, layout, view, now) {
  ctx.clearRect(0, 0, PANEL_W, PANEL_H);
  ctx.drawImage(painted, 0, 0);
  for (const diff of layout.differences) {
    if (view.found.has(diff.id)) foundRing(ctx, diff, now, view.found.get(diff.id));
  }
  if (view.hintDiff && now < view.hintUntil) hintPulse(ctx, view.hintDiff, now);
  for (const mark of view.wrongMarks) {
    if (mark.side === view.side) wrongMark(ctx, mark, now);
  }
  for (const p of view.particles) {
    if (p.side !== view.side) continue;
    const age = (now - p.at) / p.life;
    if (age >= 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age * 60, p.y + p.vy * age * 60 + age * age * 46, p.r * (1 - age * 0.5), 0, 7);
    ctx.fill();
    ctx.restore();
  }
  if (view.magnifier && view.magnifier.side === view.side) {
    magnifier(ctx, painted, view.magnifier);
  }
  if (view.reticle && view.reticle.side === view.side) reticle(ctx, view.reticle);
}
