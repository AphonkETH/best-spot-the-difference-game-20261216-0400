// shots.js — deterministic staging for screenshots (?shot=cover|scene|map|win).
// A shot freezes the clock and pre-finds some differences so the cover shows
// a game mid-play: gold rings on found lies, several still hidden, and the
// big LEFT counter. Normal play never passes ?shot=.

export function shotRequest() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return {
    name: shot,
    plate: Math.max(0, Math.min(11, Number(params.get('plate') || 0))),
  };
}

/** How many differences a staged shot pre-finds, and its frozen clock. */
export function shotStaging(name, totalDiffs) {
  switch (name) {
    case 'cover': return { preFound: Math.min(5, totalDiffs - 4), clockFrac: 0.62, score: 2450, streak: 4 };
    case 'scene': return { preFound: 3, clockFrac: 0.78, score: 1350, streak: 2 };
    case 'hint': return { preFound: 4, clockFrac: 0.55, score: 1900, streak: 3, showHint: true };
    case 'win': return { preFound: totalDiffs, clockFrac: 0.41, score: 5200, streak: 6, showEnd: true };
    default: return { preFound: 0, clockFrac: 1, score: 0, streak: 0 };
  }
}
