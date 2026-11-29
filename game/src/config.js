// Tumbleworks — Crash Lab: every tunable number in one place.
// One job: constants, palette and tool list. Nothing here simulates or draws.
export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 640,
  gravity: 1500, // px / s^2
  airDrag: 0.999,
  substeps: 4, // physics substeps per 60 Hz frame
  constraintPasses: 4, // relaxation passes per substep
  maxParticles: 600,
};

export const TOOLS = [
  { id: 'plank', label: 'Plank', key: '1' },
  { id: 'ball', label: 'Ball', key: '2' },
  { id: 'crate', label: 'Crate', key: '3' },
  { id: 'rope', label: 'Rope', key: '4' },
  { id: 'pin', label: 'Pin', key: '5' },
  { id: 'wrecker', label: 'Wrecker', key: '6' },
  { id: 'bomb', label: 'Bomb', key: '7' },
  { id: 'eraser', label: 'Eraser', key: '8' },
];

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyBottom: '#dcefff',
  sun: '#ffd23e',
  hillFar: '#8fb573',
  hillNear: '#6da055',
  ground: '#8a5a2b',
  groundTop: '#5da244',
  grass: '#79c25a',
  wood: '#c98f4e',
  woodDark: '#a06a33',
  woodLight: '#e0aa6a',
  crate: '#d9a441',
  crateDark: '#a67c2e',
  metal: '#9aa7b8',
  metalDark: '#5f6b7d',
  rope: '#e8d9a0',
  ball: '#e4572e',
  ball2: '#2e86e4',
  target: '#ffd23e',
  danger: '#e4572e',
};

export const STEP = 1 / 60;
