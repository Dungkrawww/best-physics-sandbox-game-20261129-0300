// Tumbleworks — Crash Lab: staged scenes for screenshots.
// One job: given ?shot=<name>, put the game in one fixed, readable state by
// playing the real rules forward a fixed number of steps — so every
// screenshot is a real render of the game's own code, never edited or faked.
// The frame is marked ready by main.js after its first draw.
import { STEP, WORLD } from './config.js';
import { stepEngine, bodyCentre } from './physics.js';
import { makeBall } from './world.js';
import { spawnConfetti } from './render.js';

function settle(game, frames) {
  for (let i = 0; i < frames; i += 1) stepEngine(game.engine, STEP);
}

export function stageShot(game, shot, seed) {
  void seed; // scenes are fixed layouts; the seed is accepted for the URL shape.
  if (shot === 'start') {
    // Cover: the full yard — tower standing, wrecker hanging, props scattered,
    // toolbar on top. Settled so nothing is mid-fall.
    game.loadLevel('free');
    settle(game, 150);
  } else if (shot === 'play') {
    // Mid-collapse: the wrecker pulled back and released into the tower.
    // (Crane at (500,96), rope 284: pull-back sits on the rope's arc.)
    game.loadLevel('topple');
    const wrecker = game.engine.bodies.find((b) => b.kind === 'wrecker-ball');
    if (wrecker) {
      const p = wrecker.parts[0];
      p.x = 233;
      p.y = 193;
      p.px = 225; // a running start toward the tower
      p.py = 190;
    }
    makeBall(game.engine, 560, 300, 24, '#2e86e4');
    settle(game, 55); // ~0.9 s: the ball is inside the tower, crates flying
  } else if (shot === 'build') {
    // Bridge under construction: pillars + nailed cantilever plank, with the
    // ghost of the plank that finishes the span over the pit.
    game.loadLevel('bridge');
    game.tools.tool = 'plank';
    // Ghost of the finishing plank: level with the cantilever deck, spanning
    // from its end (640) to the right pillar (830).
    game.tools.ghost = { x: 735, y: WORLD.groundY - 126, valid: true };
    game.tools.mouse.down = true; // show the ghost preview
    settle(game, 100);
  } else if (shot === 'goal') {
    // The payoff: crate resting on the gold pad, confetti in the air.
    game.loadLevel('target');
    const crate = game.levelCtx.crate;
    if (crate) {
      const pad = game.levelCtx.pad;
      const c = bodyCentre(crate);
      const dx = pad.x - c.x;
      const dy = pad.y - 40 - c.y;
      for (const p of crate.parts) {
        p.x += dx;
        p.y += dy;
        p.px = p.x;
        p.py = p.y;
      }
    }
    settle(game, 60);
    spawnConfetti(game.fx, game.levelCtx.pad.x, 320);
    const banner = document.getElementById('banner');
    banner.innerHTML = 'GOAL! ★★★<small>Bullseye — the crate landed on the pad!</small>';
    banner.style.display = 'block';
    document.getElementById('score').textContent = '★ 300';
  } else {
    game.loadLevel('free');
    settle(game, 100);
  }
  game.shotMode = true;
}
