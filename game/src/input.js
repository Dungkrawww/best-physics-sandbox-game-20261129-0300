// Tumbleworks — Crash Lab: keyboard and pointer wiring.
// One job: translate DOM events into game calls (tools, pause, gravity,
// wind, clear, level select). It owns no game state beyond the bindings.
import { WORLD } from './config.js';
import { onPointerDown, onPointerMove, onPointerUp } from './tools.js';

export function bindInput(canvas, game) {
  const toWorld = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const p = toWorld(event);
    onPointerDown(game.tools, game.engine, p.x, p.y, game.audio);
    game.audio.unlock();
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toWorld(event);
    onPointerMove(game.tools, game.engine, p.x, p.y);
  });
  canvas.addEventListener('pointerup', (event) => {
    const p = toWorld(event);
    onPointerUp(game.tools, game.engine, p.x, p.y, game.audio);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  document.querySelectorAll('#toolbar .tool[data-tool]').forEach((button) => {
    button.addEventListener('click', () => game.selectTool(button.dataset.tool));
  });
  document.getElementById('btn-pause').addEventListener('click', () => game.togglePause());
  document.getElementById('btn-gravity').addEventListener('click', () => game.toggleGravity());
  document.getElementById('btn-wind').addEventListener('click', () => game.cycleWind());
  document.getElementById('btn-clear').addEventListener('click', () => game.clearLevel());
  document.getElementById('level-select').addEventListener('change', (event) => {
    game.loadLevel(event.target.value);
  });

  document.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'SELECT' || event.target.tagName === 'INPUT')) return;
    const key = event.key.toLowerCase();
    const toolKeys = { 1: 'plank', 2: 'ball', 3: 'crate', 4: 'rope', 5: 'pin', 6: 'wrecker', 7: 'bomb', 8: 'eraser' };
    if (toolKeys[key]) game.selectTool(toolKeys[key]);
    else if (key === 'r') game.rotatePlank();
    else if (key === ' ') {
      event.preventDefault();
      game.togglePause();
    } else if (key === 'g') game.toggleGravity();
    else if (key === 'w') game.cycleWind();
    else if (key === 'c') game.clearLevel();
    else if (key === 'm') game.audio.toggleMute();
  });
}
