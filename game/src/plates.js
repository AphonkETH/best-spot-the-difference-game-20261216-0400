// plates.js — the twelve twin plates of the Marigold atelier.
// Each plate is a recipe: a palette, a backdrop kind, the sprite kinds that
// populate it, and how many lies its mirror tells. All art is procedural;
// nothing here loads from the network.

export const PANEL_W = 760;
export const PANEL_H = 600;

// Difficulty modes chosen on the title card. timeMul scales the plate clock,
// wrongCost is seconds lost per wrong click, hintCost is score per hint.
export const MODES = [
  { id: 'relaxed', name: '🌿 Relaxed Atelier', timeMul: 0, wrongCost: 0, hintCost: 60,
    blurb: 'No clock, no penalty. Sip tea, study the plates, find them all.' },
  { id: 'classic', name: '🪞 Classic Mirror', timeMul: 1, wrongCost: 5, hintCost: 150,
    blurb: 'A fair clock. Wrong clicks cost 5 seconds; hints cost score.' },
  { id: 'expert', name: '⚡ Expert Forger', timeMul: 0.55, wrongCost: 10, hintCost: 300,
    blurb: 'Half the time, double the sting. For eyes that miss nothing.' },
];

// sky: [top, horizon] gradient. ground: [near, far]. silhouette: distant layer
// shape. celestial: 'sun' | 'moon' | 'none'. scatter: tiny filler sprite kind.
export const PLATES = [
  { name: 'Dawn over Gullharbour', sub: 'Boats, buoys and one suspicious lighthouse',
    seed: 1101, diffs: 10, time: 240, backdrop: 'harbour', silhouette: 'roofs',
    sky: ['#7ec8e8', '#ffe3b3'], ground: ['#2e7fa8', '#175a7d'], accent: '#f2b64b',
    celestial: 'sun', kinds: ['gull', 'kite', 'lighthouse', 'boat', 'sail', 'buoy', 'lamp', 'house', 'crate', 'barrel'],
    scatter: 'wave', palette: ['#e84d6f', '#f2b64b', '#37c8b4', '#fff6e3', '#7a4fd0', '#ef8354'] },
  { name: 'The Velvet Night Market', sub: 'Lanterns, stalls and silk the colour of dusk',
    seed: 2202, diffs: 11, time: 240, backdrop: 'market', silhouette: 'roofs',
    sky: ['#2a1a52', '#7a2d5e'], ground: ['#4a2a52', '#2c1838'], accent: '#ffd98a',
    celestial: 'moon', kinds: ['lantern', 'kite', 'stall', 'tent', 'house', 'sign', 'crate', 'candle', 'barrel'],
    scatter: 'star', palette: ['#ef6f8f', '#f2b64b', '#37c8b4', '#b388ff', '#ff9e6f', '#ffe9a8'] },
  { name: 'Alpine Observatory', sub: 'Telescopes under a ceiling of stars',
    seed: 3303, diffs: 11, time: 230, backdrop: 'alpine', silhouette: 'peaks',
    sky: ['#16264f', '#4a6fa8'], ground: ['#dfeaf6', '#9db8d6'], accent: '#ffd98a',
    celestial: 'moon', kinds: ['star', 'lantern', 'pine', 'telescope', 'house', 'lamp', 'snowman', 'crystal'],
    scatter: 'star', palette: ['#37c8b4', '#f2b64b', '#ef6f8f', '#fff6e3', '#7ec8e8', '#b388ff'] },
  { name: 'Coral Lagoon', sub: 'A reef that rearranges itself when unobserved',
    seed: 4404, diffs: 12, time: 230, backdrop: 'lagoon', silhouette: 'reef',
    sky: ['#37b8c8', '#0f5e7d'], ground: ['#f2d492', '#d9a95e'], accent: '#ff9e6f',
    celestial: 'none', kinds: ['fish', 'coral', 'shell', 'starfish', 'kelp', 'crystal', 'fish', 'shell'],
    scatter: 'bubble', palette: ['#ff9e6f', '#ef6f8f', '#ffd93b', '#37c8b4', '#b388ff', '#fff6e3'] },
  { name: 'The Autumn Reading Garden', sub: 'Books, candles and very judgmental pumpkins',
    seed: 5505, diffs: 12, time: 220, backdrop: 'garden', silhouette: 'trees',
    sky: ['#f7c873', '#ffe9c4'], ground: ['#7a9a3d', '#4f6e26'], accent: '#e8895a',
    celestial: 'sun', kinds: ['kite', 'lantern', 'roundTree', 'pine', 'house', 'lamp', 'book', 'pumpkin', 'mushroom', 'flower', 'candle'],
    scatter: 'leaf', palette: ['#e8895a', '#c94f36', '#f2b64b', '#7a9a3d', '#8a4f8f', '#fff0d6'] },
  { name: 'Caravan at the Oasis', sub: 'Tents, palms and a moon like a coin',
    seed: 6606, diffs: 12, time: 220, backdrop: 'desert', silhouette: 'dunes',
    sky: ['#3a2a6e', '#e8895a'], ground: ['#e8b873', '#c98d45'], accent: '#ffd98a',
    celestial: 'moon', kinds: ['star', 'kite', 'lantern', 'palm', 'tent', 'house', 'cactus', 'crate', 'barrel', 'candle'],
    scatter: 'star', palette: ['#ef6f8f', '#f2b64b', '#37c8b4', '#fff6e3', '#c94f36', '#7a4fd0'] },
  { name: 'Rain on Lantern Alley', sub: 'Neon puddles and umbrellas with secrets',
    seed: 7707, diffs: 13, time: 210, backdrop: 'alley', silhouette: 'roofs',
    sky: ['#232a4a', '#4a3a6e'], ground: ['#33355e', '#1e2038'], accent: '#37e0c8',
    celestial: 'none', kinds: ['lantern', 'sign', 'house', 'lamp', 'umbrella', 'crate', 'barrel', 'candle'],
    scatter: 'rain', palette: ['#37e0c8', '#ef6f8f', '#ffd93b', '#7ec8e8', '#b388ff', '#ff9e6f'] },
  { name: 'Blossom Pagoda Steps', sub: 'Petals, stone lanterns and patient koi',
    seed: 8808, diffs: 13, time: 210, backdrop: 'pagoda', silhouette: 'peaks',
    sky: ['#a8d8f0', '#ffe9f0'], ground: ['#8fbf6f', '#5e8f45'], accent: '#ef8fb5',
    celestial: 'sun', kinds: ['kite', 'lantern', 'pagoda', 'blossomTree', 'gate', 'house', 'lamp', 'flower', 'fish'],
    scatter: 'petal', palette: ['#ef8fb5', '#fff6e3', '#c94f36', '#37c8b4', '#f2b64b', '#7a4fd0'] },
  { name: 'Aurora Village', sub: 'Igloos, sleds and a sky that will not sit still',
    seed: 9909, diffs: 13, time: 200, backdrop: 'aurora', silhouette: 'peaks',
    sky: ['#0d1f3c', '#1d4a5e'], ground: ['#eef4fb', '#b8cfe6'], accent: '#5ef2b8',
    celestial: 'moon', kinds: ['star', 'lantern', 'pine', 'igloo', 'house', 'lamp', 'snowman', 'crystal'],
    scatter: 'star', palette: ['#5ef2b8', '#7ec8e8', '#ef6f8f', '#ffd93b', '#fff6e3', '#b388ff'] },
  { name: 'Sunflower Windmill Fields', sub: 'Every sunflower faces the same way. Almost.',
    seed: 10110, diffs: 14, time: 200, backdrop: 'fields', silhouette: 'hills',
    sky: ['#7ec8f0', '#e8f6ff'], ground: ['#a8c84f', '#6e9430'], accent: '#ffd93b',
    celestial: 'sun', kinds: ['kite', 'lantern', 'windmill', 'roundTree', 'house', 'lamp', 'sunflower', 'flower', 'barrel'],
    scatter: 'leaf', palette: ['#ffd93b', '#e8895a', '#fff6e3', '#ef6f8f', '#37c8b4', '#c94f36'] },
  { name: 'The Mushroom Hollow', sub: 'A forest floor with opinions and fireflies',
    seed: 11111, diffs: 14, time: 190, backdrop: 'hollow', silhouette: 'trees',
    sky: ['#1d3a2e', '#3f6e4a'], ground: ['#2e5238', '#18301f'], accent: '#a8f28f',
    celestial: 'none', kinds: ['lantern', 'star', 'pine', 'roundTree', 'mushroom', 'flower', 'crystal', 'candle'],
    scatter: 'firefly', palette: ['#ef6f8f', '#a8f28f', '#ffd93b', '#37c8b4', '#b388ff', '#ff9e6f'] },
  { name: 'The Celestial Clock Tower', sub: 'The final plate. Time itself is lying.',
    seed: 12112, diffs: 14, time: 180, backdrop: 'clocktower', silhouette: 'roofs',
    sky: ['#241243', '#5e2d6e'], ground: ['#3a2a5e', '#211638'], accent: '#ffd98a',
    celestial: 'moon', kinds: ['star', 'kite', 'lantern', 'clock', 'house', 'sign', 'lamp', 'telescope', 'candle'],
    scatter: 'star', palette: ['#ffd98a', '#ef6f8f', '#37e0c8', '#b388ff', '#fff6e3', '#ff9e6f'] },
];
