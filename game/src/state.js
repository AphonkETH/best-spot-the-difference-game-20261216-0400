// state.js — persistent progress (stars + best score per plate, chosen mode)
// in localStorage, plus the star-rating rule. No account, no network.

const KEY = 'marigold-mirrors-v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { stars: parsed.stars || {}, best: parsed.best || {}, mode: parsed.mode || 'classic' };
      }
    }
  } catch { /* private mode etc. — play without saving */ }
  return { stars: {}, best: {}, mode: 'classic' };
}

export function saveProgress(progress) {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* ignore */ }
}

/**
 * 1–3 stars for a finished plate: finishing earns one; a clean run (few
 * wrong clicks and hints) and a fast clock earn the rest.
 */
export function starRating({ wrong, hints, timeLeftFrac }) {
  let stars = 1;
  if (wrong <= 3 && hints <= 1) stars++;
  if (wrong <= 1 && hints === 0 && timeLeftFrac > 0.22) stars++;
  return stars;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
