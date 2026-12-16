// main.js — Marigold Mirrors: wires the twin panels, HUD, modes, plate map,
// timer, streak scoring, hints, magnifier, keyboard reticle and overlays.
// The painting lives in backdrop/sprites/render; layout in objects; this
// file is the game loop and the rules.

import { PLATES, MODES, PANEL_W, PANEL_H } from './plates.js';
import { buildPlateLayout, MUTATIONS } from './objects.js';
import { paintPlate, drawPanel } from './render.js';
import { sound } from './audio.js';
import { loadProgress, saveProgress, starRating, formatClock } from './state.js';
import { shotRequest, shotStaging } from './shots.js';

const $ = (id) => document.getElementById(id);
const els = {
  plateName: $('plateName'), remainNum: $('remainNum'), score: $('scoreVal'),
  streak: $('streakVal'), hintBtn: $('hintBtn'), hintCost: $('hintCost'),
  zoomBtn: $('zoomBtn'), soundBtn: $('soundBtn'), pauseBtn: $('pauseBtn'),
  mapBtn: $('mapBtn'), timerBar: $('timerBar'), timerText: $('timerText'),
  dots: $('foundDots'), message: $('message'), status: $('status'),
  panelA: $('panelA'), panelB: $('panelB'),
  title: $('titleOverlay'), end: $('endOverlay'), pause: $('pauseOverlay'),
  modeRow: $('modeRow'), plateGrid: $('plateGrid'), playBtn: $('playBtn'),
  endTitle: $('endTitle'), endStars: $('endStars'), endSub: $('endSub'),
  endStats: $('endStats'), nextBtn: $('nextBtn'), replayBtn: $('replayBtn'),
  endMapBtn: $('endMapBtn'), resumeBtn: $('resumeBtn'), pauseMapBtn: $('pauseMapBtn'),
};
const ctxA = els.panelA.getContext('2d');
const ctxB = els.panelB.getContext('2d');

const progress = loadProgress();
const shot = shotRequest();

const game = {
  plateIndex: 0,
  mode: MODES.find((m) => m.id === progress.mode) || MODES[1],
  layout: null,
  paintedA: null,
  paintedB: null,
  found: new Map(), // diffId -> performance.now() when found
  score: 0,
  streak: 0,
  wrong: 0,
  hintsUsed: 0,
  timeLeft: 0,
  timeTotal: 0,
  playing: false,
  paused: false,
  finished: false,
  hintDiff: null,
  hintUntil: 0,
  hintReadyAt: 0,
  wrongMarks: [],
  particles: [],
  reticle: null,
  magnifierOn: false,
  magnifier: null,
  lastTickSecond: -1,
};

const PRAISE = ['Found it!', 'Sharp eyes!', 'The mirror blinks.', 'There it is!',
  'Beautifully spotted!', 'One less lie.', 'The atelier approves.'];

function say(text) {
  els.message.textContent = text;
  els.status.textContent = text;
}

function remaining() {
  return game.layout.differences.length - game.found.size;
}

function refreshHud() {
  els.remainNum.textContent = String(remaining());
  els.score.textContent = game.score.toLocaleString('en-US');
  els.streak.textContent = `×${1 + Math.min(game.streak, 8) * 0.5}`.replace('.0', '');
  els.hintCost.textContent = `−${game.mode.hintCost}`;
  const frac = game.timeTotal > 0 ? game.timeLeft / game.timeTotal : 1;
  els.timerBar.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  els.timerBar.classList.toggle('low', game.mode.timeMul > 0 && frac < 0.22);
  els.timerText.textContent = game.mode.timeMul === 0 ? '∞' : formatClock(game.timeLeft);
  els.dots.innerHTML = game.layout.differences
    .map((d) => `<span class="dot${game.found.has(d.id) ? ' on' : ''}"></span>`).join('');
  const hintCooling = performance.now() < game.hintReadyAt;
  els.hintBtn.disabled = !game.playing || game.finished || hintCooling || remaining() === 0;
}

function startPlate(index) {
  const plate = PLATES[index];
  game.plateIndex = index;
  game.layout = buildPlateLayout(plate);
  game.paintedA = paintPlate(plate, game.layout, 'A');
  game.paintedB = paintPlate(plate, game.layout, 'B');
  game.found = new Map();
  game.score = 0;
  game.streak = 0;
  game.wrong = 0;
  game.hintsUsed = 0;
  game.timeTotal = Math.round(plate.time * game.mode.timeMul);
  game.timeLeft = game.timeTotal;
  game.playing = true;
  game.paused = false;
  game.finished = false;
  game.hintDiff = null;
  game.hintUntil = 0;
  game.hintReadyAt = 0;
  game.wrongMarks = [];
  game.particles = [];
  game.reticle = null;
  game.lastTickSecond = -1;
  els.plateName.innerHTML =
    `Plate ${index + 1} of ${PLATES.length} · <b>${plate.name}</b> — ${plate.sub}`;
  els.title.classList.remove('show');
  els.end.classList.remove('show');
  els.pause.classList.remove('show');
  say(`${plate.diffs} differences hide between the twins. Click one on either plate!`);
  refreshHud();
}

function burst(diff, side) {
  const colours = ['#ffd93b', '#37c8b4', '#ef6f8f', '#fff6e3', '#f2b64b'];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    game.particles.push({
      x: diff.x, y: diff.y, side,
      vx: Math.cos(a) * (1.4 + (i % 5) * 0.5),
      vy: Math.sin(a) * (1.4 + (i % 5) * 0.5) - 0.8,
      r: 3 + (i % 4), colour: colours[i % colours.length],
      at: performance.now(), life: 750,
    });
  }
}

function markAt(x, y, side) {
  if (!game.playing || game.paused || game.finished) return;
  sound.unlock();
  const hit = game.layout.differences.find((d) =>
    !game.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    game.found.set(hit.id, performance.now());
    game.streak++;
    const gained = Math.round(200 * (1 + Math.min(game.streak - 1, 8) * 0.5));
    game.score += gained;
    if (game.hintDiff && game.hintDiff.id === hit.id) game.hintUntil = 0;
    burst(hit, side);
    burst(hit, side === 'A' ? 'B' : 'A');
    sound.found(game.streak);
    const left = remaining();
    say(left === 0
      ? 'Every lie found!'
      : `${PRAISE[game.streak % PRAISE.length]} The ${hit.kind} ${MUTATIONS[hit.mutation]}. +${gained} · ${left} left.`);
    if (left === 0) finishPlate(true);
  } else {
    game.wrong++;
    game.streak = 0;
    game.wrongMarks.push({ x, y, side, at: performance.now() });
    if (game.mode.wrongCost > 0) {
      game.timeLeft = Math.max(0, game.timeLeft - game.mode.wrongCost);
      say(`Not there — the mirror keeps its secret. −${game.mode.wrongCost}s.`);
    } else {
      say('Not there — keep studying the twins.');
    }
    sound.wrong();
    if (game.mode.timeMul > 0 && game.timeLeft <= 0) finishPlate(false);
  }
  refreshHud();
}

function useHint() {
  if (!game.playing || game.paused || game.finished) return;
  const now = performance.now();
  if (now < game.hintReadyAt) return;
  const unfound = game.layout.differences.filter((d) => !game.found.has(d.id));
  if (!unfound.length) return;
  sound.unlock();
  game.hintDiff = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintUntil = now + 2600;
  game.hintReadyAt = now + 8000;
  game.hintsUsed++;
  game.score = Math.max(0, game.score - game.mode.hintCost);
  game.streak = 0;
  sound.hint();
  say(`The atelier lamp glows near a ${game.hintDiff.kind}… (−${game.mode.hintCost})`);
  refreshHud();
}

function finishPlate(won) {
  game.finished = true;
  game.playing = false;
  const plate = PLATES[game.plateIndex];
  if (won) {
    const timeBonus = game.mode.timeMul > 0 ? Math.round(game.timeLeft) * 10 : 500;
    game.score += timeBonus;
    const stars = starRating({
      wrong: game.wrong, hints: game.hintsUsed,
      timeLeftFrac: game.timeTotal ? game.timeLeft / game.timeTotal : 0.5,
    });
    progress.stars[game.plateIndex] = Math.max(progress.stars[game.plateIndex] || 0, stars);
    progress.best[game.plateIndex] = Math.max(progress.best[game.plateIndex] || 0, game.score);
    saveProgress(progress);
    sound.plateComplete();
    els.endTitle.textContent = game.plateIndex === PLATES.length - 1
      ? 'The atelier is yours!' : 'Plate complete!';
    els.endStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    els.endSub.textContent = game.plateIndex === PLATES.length - 1
      ? 'All twelve mirrors confessed. You are a master of the twin plates.'
      : `"${plate.name}" confessed every lie. Time bonus +${timeBonus}.`;
  } else {
    sound.timeUp();
    els.endTitle.textContent = 'The clock wins this plate';
    els.endStars.textContent = '☆☆☆';
    els.endSub.textContent = `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden in "${plate.name}". Study and retry.`;
  }
  const stats = [
    ['SCORE', game.score.toLocaleString('en-US')],
    ['FOUND', `${game.found.size}/${game.layout.differences.length}`],
    ['WRONG', String(game.wrong)],
    ['HINTS', String(game.hintsUsed)],
    ['TIME LEFT', game.mode.timeMul === 0 ? '∞' : formatClock(game.timeLeft)],
  ];
  els.endStats.innerHTML = stats
    .map(([k, v]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
  els.nextBtn.textContent = game.plateIndex >= PLATES.length - 1 ? '↺ First plate' : 'Next plate →';
  els.end.classList.add('show');
  refreshHud();
}

// ---------- plate map / title ----------
function buildTitle() {
  els.modeRow.innerHTML = '';
  for (const mode of MODES) {
    const btn = document.createElement('button');
    btn.className = `mode${mode.id === game.mode.id ? ' sel' : ''}`;
    btn.innerHTML = `<b>${mode.name}</b><span>${mode.blurb}</span>`;
    btn.addEventListener('click', () => {
      game.mode = mode;
      progress.mode = mode.id;
      saveProgress(progress);
      sound.unlock();
      buildTitle();
      startPlate(game.plateIndex);
      showTitle();
    });
    els.modeRow.appendChild(btn);
  }
  els.plateGrid.innerHTML = '';
  PLATES.forEach((plate, i) => {
    const card = document.createElement('button');
    card.className = 'plateCard';
    const thumb = document.createElement('canvas');
    thumb.width = 380; thumb.height = 220;
    const layout = buildPlateLayout(plate);
    const painted = paintPlate(plate, layout, 'A');
    thumb.getContext('2d').drawImage(painted, 0, 40, PANEL_W, 440, 0, 0, 380, 220);
    const stars = progress.stars[i] || 0;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.innerHTML = `<b>${i + 1}. ${plate.name}</b>
      <span>${plate.diffs} differences · ${formatClock(plate.time)} clock</span>
      <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>`;
    card.append(thumb, meta);
    card.addEventListener('click', () => { sound.unlock(); startPlate(i); });
    els.plateGrid.appendChild(card);
  });
  const firstUnfinished = PLATES.findIndex((_, i) => !progress.stars[i]);
  els.playBtn.textContent = firstUnfinished <= 0
    ? '▶  Open the first plate'
    : `▶  Continue at plate ${firstUnfinished + 1}`;
  els.playBtn.onclick = () => {
    sound.unlock();
    startPlate(firstUnfinished < 0 ? 0 : firstUnfinished);
  };
}

function showTitle() {
  buildTitle();
  els.end.classList.remove('show');
  els.pause.classList.remove('show');
  els.title.classList.add('show');
  game.paused = true;
}

// ---------- input ----------
function panelCoords(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * PANEL_W,
    y: (event.clientY - rect.top) / rect.height * PANEL_H,
  };
}

for (const [canvas, side] of [[els.panelA, 'A'], [els.panelB, 'B']]) {
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = panelCoords(event, canvas);
    markAt(x, y, side);
  });
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = panelCoords(event, canvas);
    game.magnifier = game.magnifierOn ? { x, y, side } : null;
  });
  canvas.addEventListener('pointerleave', () => { game.magnifier = null; });
}

els.hintBtn.addEventListener('click', useHint);
els.zoomBtn.addEventListener('click', () => {
  game.magnifierOn = !game.magnifierOn;
  els.zoomBtn.textContent = game.magnifierOn ? '🔍✓' : '🔍';
  say(game.magnifierOn ? 'Magnifier on — hover a plate to inspect it closely.' : 'Magnifier off.');
});
els.soundBtn.addEventListener('click', () => {
  els.soundBtn.textContent = sound.toggleMute() ? '🔇' : '🔊';
});
function togglePause(force) {
  if (!game.playing || game.finished) return;
  game.paused = force !== undefined ? force : !game.paused;
  els.pause.classList.toggle('show', game.paused);
}
els.pauseBtn.addEventListener('click', () => togglePause());
els.resumeBtn.addEventListener('click', () => togglePause(false));
els.mapBtn.addEventListener('click', showTitle);
els.endMapBtn.addEventListener('click', showTitle);
els.pauseMapBtn.addEventListener('click', showTitle);
els.replayBtn.addEventListener('click', () => startPlate(game.plateIndex));
els.nextBtn.addEventListener('click', () =>
  startPlate((game.plateIndex + 1) % PLATES.length));

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') useHint();
  else if (key === 'z') els.zoomBtn.click();
  else if (key === 'p' || key === 'escape') togglePause();
  else if (key.startsWith('arrow')) {
    event.preventDefault();
    if (!game.reticle) game.reticle = { x: PANEL_W / 2, y: PANEL_H / 2, side: 'A' };
    const step = event.shiftKey ? 42 : 18;
    if (key === 'arrowleft') game.reticle.x -= step;
    if (key === 'arrowright') game.reticle.x += step;
    if (key === 'arrowup') game.reticle.y -= step;
    if (key === 'arrowdown') game.reticle.y += step;
    game.reticle.x = Math.max(10, Math.min(PANEL_W - 10, game.reticle.x));
    game.reticle.y = Math.max(10, Math.min(PANEL_H - 10, game.reticle.y));
    // crossing the gutter swaps the reticle to the other twin
    if (event.key === 'ArrowRight' && game.reticle.x >= PANEL_W - 12 && game.reticle.side === 'A') {
      game.reticle.side = 'B'; game.reticle.x = 30;
    }
    if (event.key === 'ArrowLeft' && game.reticle.x <= 12 && game.reticle.side === 'B') {
      game.reticle.side = 'A'; game.reticle.x = PANEL_W - 30;
    }
  } else if ((key === 'enter' || key === ' ') && game.reticle) {
    event.preventDefault();
    markAt(game.reticle.x, game.reticle.y, game.reticle.side);
  }
});

// ---------- main loop ----------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.playing && !game.paused && !game.finished && !shot) {
    if (game.mode.timeMul > 0) {
      game.timeLeft -= dt;
      const whole = Math.ceil(game.timeLeft);
      if (whole <= 10 && whole > 0 && whole !== game.lastTickSecond) {
        game.lastTickSecond = whole;
        sound.tick();
      }
      if (game.timeLeft <= 0) {
        game.timeLeft = 0;
        finishPlate(false);
      }
    }
    if (game.hintBtn.disabled && now >= game.hintReadyAt) refreshHud();
    else if (game.mode.timeMul > 0) refreshHud();
  }
  game.wrongMarks = game.wrongMarks.filter((m) => now - m.at < 700);
  game.particles = game.particles.filter((p) => now - p.at < p.life);
  const view = {
    found: game.found, hintDiff: game.hintDiff, hintUntil: game.hintUntil,
    wrongMarks: game.wrongMarks, particles: game.particles,
    reticle: game.reticle, magnifier: game.magnifier,
  };
  drawPanel(ctxA, game.paintedA, game.layout, { ...view, side: 'A' }, now);
  drawPanel(ctxB, game.paintedB, game.layout, { ...view, side: 'B' }, now);
  requestAnimationFrame(frame);
}

// ---------- boot ----------
startPlate(shot ? shot.plate : 0);
if (shot) {
  // staged screenshot: freeze the clock, pre-find some lies, no title card
  const staging = shotStaging(shot.name, game.layout.differences.length);
  const now = performance.now();
  game.layout.differences.slice(0, staging.preFound)
    .forEach((d, i) => game.found.set(d.id, now - 4000 + i * 10));
  game.score = staging.score;
  game.streak = staging.streak;
  game.timeLeft = Math.round(game.timeTotal * staging.clockFrac);
  if (staging.showHint) {
    game.hintDiff = game.layout.differences[staging.preFound];
    game.hintUntil = now + 60000;
  }
  say(shot.name === 'win'
    ? 'Every lie found!'
    : `Found it! ${remaining()} differences still hide between the twins.`);
  refreshHud();
  if (shot.name === 'map') showTitle();
  if (staging.showEnd) {
    game.wrong = 1;
    game.hintsUsed = 0;
    finishPlate(true);
  }
} else {
  showTitle();
}
requestAnimationFrame(frame);

// exposed for automated smoke tests (clicking a known difference)
window.__marigold = { game, startPlate, markAt, PLATES };
