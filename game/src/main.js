// Tumbleworks — Crash Lab: boot, game loop and level flow.
// One job: own the game object — engine + tools + level + loop — and wire
// the modules together. Simulation lives in physics.js, drawing in render.js.
import { WORLD, STEP } from './config.js';
import { makeEngine, stepEngine } from './physics.js';
import { LEVELS, levelById } from './levels.js';
import { makeToolState, clearUserBodies } from './tools.js';
import { makeParticles, drawWorld, updateFx, spawnDust, spawnConfetti } from './render.js';
import { makeAudio } from './audio.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const scoreEl = document.getElementById('score');
const bannerEl = document.getElementById('banner');
const levelSelect = document.getElementById('level-select');

for (const level of LEVELS) {
  const option = document.createElement('option');
  option.value = level.id;
  option.textContent = level.name;
  levelSelect.appendChild(option);
}

const game = {
  engine: makeEngine(),
  tools: makeToolState(),
  audio: makeAudio(),
  fx: makeParticles(),
  level: LEVELS[0],
  levelCtx: {},
  pad: null,
  paused: false,
  score: 0,
  won: false,
  winAt: 0,
};

game.selectTool = (id) => {
  game.tools.tool = id;
  game.tools.ropeStart = null;
  document.querySelectorAll('#toolbar .tool[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === id);
  });
};

game.togglePause = () => {
  game.paused = !game.paused;
  document.getElementById('btn-pause').textContent = game.paused ? '▶ Resume' : '⏸ Pause';
};

game.toggleGravity = () => {
  game.engine.gravityOn = !game.engine.gravityOn;
  document.getElementById('btn-gravity').textContent = game.engine.gravityOn ? '🌍 Gravity: ON' : '🌍 Gravity: OFF';
};

game.cycleWind = () => {
  const winds = [0, 0.5, -0.5, 1, -1];
  const i = winds.indexOf(game.engine.wind);
  game.engine.wind = winds[(i + 1) % winds.length];
  document.getElementById('btn-wind').textContent = `🍃 Wind: ${game.engine.wind > 0 ? '+' : ''}${game.engine.wind}`;
};

game.rotatePlank = () => {
  game.tools.angle += Math.PI / 8;
};

game.clearLevel = () => {
  game.loadLevel(game.level.id);
};

game.loadLevel = (id) => {
  game.engine = makeEngine();
  game.tools = makeToolState();
  game.tools.tool = document.querySelector('#toolbar .tool.active')?.dataset.tool ?? 'plank';
  game.fx = makeParticles();
  game.level = levelById(id);
  game.levelCtx = game.level.setup(game.engine) ?? {};
  game.pad = game.levelCtx.pad ?? null;
  game.won = false;
  game.score = 0;
  levelSelect.value = id;
  statusEl.textContent = game.level.hint;
  bannerEl.style.display = 'none';
  document.getElementById('status2').textContent = `${game.level.name}. ${game.level.hint}`;
};

function showBanner(title, sub) {
  bannerEl.innerHTML = `${title}<small>${sub}</small>`;
  bannerEl.style.display = 'block';
  setTimeout(() => {
    bannerEl.style.display = 'none';
  }, 2600);
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepEngine(game.engine, STEP);
      accumulator -= STEP;
    }
    // Level progress + win.
    const result = game.level.check(game.engine, game.levelCtx);
    game.levelCtx.message = result.message;
    game.levelCtx.progress = result.progress;
    if (result.done && !game.won) {
      game.won = true;
      game.winAt = game.engine.time;
      const stars = Math.max(1, 3 - Math.floor(game.tools.placed / 8));
      game.score += 100 * stars;
      scoreEl.textContent = `★ ${game.score}`;
      showBanner('GOAL! ★'.repeat(1), `${result.message} — ${stars} star${stars > 1 ? 's' : ''}!`);
      spawnConfetti(game.fx, game.pad ? game.pad.x : 640, 300);
      game.audio.chime();
    }
    // Impacts: dust + thud.
    if (game.engine.impacts.length > 0) {
      spawnDust(game.fx, game.engine);
      const loudest = game.engine.impacts.reduce((m, h) => Math.max(m, h.power), 0);
      if (loudest > 0.3) game.audio.thud(loudest);
    }
    updateFx(game.fx, dt);
  }
  drawWorld(ctx, game);
  statusEl.textContent = game.levelCtx.message ?? game.level.hint;
  // Challenges panel: current level highlighted, bars from live progress,
  // stars from the running score (visible goals = visible depth).
  const panel = document.getElementById('contracts');
  if (panel) {
    const rows = panel.querySelectorAll('.contract');
    rows.forEach((row) => {
      const id = row.dataset.level;
      row.classList.toggle('current', id === game.level.id);
      const bar = row.querySelector('.bar i');
      const starsEl = row.querySelector('.stars');
      if (id === game.level.id) {
        bar.style.width = `${Math.round((game.levelCtx.progress ?? 0) * 100)}%`;
      } else if (id !== 'free' && game.level.id !== id) {
        // Keep other levels' bars at 0 until played (no fake progress).
        bar.style.width = '0%';
      }
      starsEl.textContent = game.won && id === game.level.id
        ? '★'.repeat(Math.max(1, 3 - Math.floor(game.tools.placed / 8))) : '';
    });
  }
  // Screenshot scenes: flag readiness only after a real frame is drawn.
  if (game.shotMode && !window.__shotReady) window.__shotReady = true;
}

bindInput(canvas, game);

// Debug handle for local play-testing (never used by the game itself).
window.__game = game;

// A ?shot= scene stages itself deterministically and sets
// window.__shotReady when the frame is ready to capture.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot, Number(params.get('seed') ?? 1));
} else {
  game.loadLevel('free');
}

requestAnimationFrame(frame);
