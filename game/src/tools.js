// Tumbleworks — Crash Lab: tools and mouse play.
// One job: turn pointer input into world edits — placing parts, dragging
// bodies, pinning, bombing and erasing. It owns the ghost preview and the
// drag state; it never draws the scene or steps physics itself.
import { WORLD } from './config.js';
import { makeBall, makeCrate, makePlank, makeRope, makePin, makeWrecker } from './world.js';
import { nearestParticle, bodyAt, removeBody, makeLink, wakeBody } from './physics.js';

export function makeToolState() {
  return {
    tool: 'plank',
    angle: 0, // plank rotation, R rotates
    dragStart: null, // {x, y} where a placement drag began
    dragParticle: null, // particle currently grabbed
    dragBody: null,
    ropeStart: null, // {x, y} first rope endpoint
    ghost: null, // {x, y, valid} preview position
    mouse: { x: 0, y: 0, down: false },
    placed: 0, // parts placed this level (score input)
  };
}

function snap(v) {
  return Math.round(v / 10) * 10;
}

export function placeAt(state, engine, x, y, audio) {
  const tool = state.tool;
  if (tool === 'plank') {
    makePlank(engine, snap(x), snap(y), 130, state.angle);
  } else if (tool === 'ball') {
    makeBall(engine, x, y, 20 + ((state.placed * 7) % 14));
  } else if (tool === 'crate') {
    makeCrate(engine, snap(x), snap(y), 46);
  } else if (tool === 'pin') {
    makePin(engine, snap(x), snap(y));
  } else if (tool === 'wrecker') {
    makeWrecker(engine, x, y);
  } else {
    return false;
  }
  state.placed += 1;
  audio?.pop();
  return true;
}

export function onPointerDown(state, engine, x, y, audio) {
  state.mouse.down = true;
  state.mouse.x = x;
  state.mouse.y = y;
  const tool = state.tool;
  if (tool === 'bomb') {
    explode(engine, x, y, audio);
    return;
  }
  if (tool === 'eraser') {
    const body = bodyAt(engine, x, y);
    if (body && body.kind !== 'crane') removeBody(engine, body);
    audio?.pop();
    return;
  }
  if (tool === 'rope') {
    if (!state.ropeStart) {
      state.ropeStart = { x, y };
      return;
    }
    const a = state.ropeStart;
    const rope = makeRope(engine, a.x, a.y, x, y, 8);
    // Tie rope ends to whatever they touch.
    tieRopeEnd(engine, rope, rope.parts[0], a.x, a.y);
    tieRopeEnd(engine, rope, rope.parts[rope.parts.length - 1], x, y);
    state.ropeStart = null;
    state.placed += 1;
    audio?.pop();
    return;
  }
  // Grab an existing part first — dragging beats placing.
  const p = nearestParticle(engine, x, y, 34);
  if (p && !p.pinned) {
    wakeBody(p.body); // grabbing a sleeping part wakes its body
    state.dragParticle = p;
    return;
  }
  state.dragStart = { x, y };
}

export function onPointerMove(state, engine, x, y) {
  state.mouse.x = x;
  state.mouse.y = y;
  if (state.dragParticle) {
    state.dragParticle.x = x;
    state.dragParticle.y = y;
    state.dragParticle.px = x;
    state.dragParticle.py = y;
    return;
  }
  if (state.dragStart) {
    state.ghost = { x, y, valid: true };
  } else {
    state.ghost = { x, y, valid: true };
  }
}

export function onPointerUp(state, engine, x, y, audio) {
  state.mouse.down = false;
  if (state.dragParticle) {
    state.dragParticle = null;
    return;
  }
  if (state.dragStart) {
    const dx = x - state.dragStart.x;
    const dy = y - state.dragStart.y;
    const dist = Math.hypot(dx, dy);
    if (state.tool === 'plank' && dist > 30) {
      // Drag-out plank: length and angle follow the drag.
      state.angle = Math.atan2(dy, dx);
      makePlank(engine, (state.dragStart.x + x) / 2, (state.dragStart.y + y) / 2,
        Math.min(260, Math.max(60, dist)), state.angle);
      state.placed += 1;
      audio?.pop();
    } else if (dist < 12) {
      placeAt(state, engine, x, y, audio);
    }
    state.dragStart = null;
    state.ghost = null;
  }
}

function tieRopeEnd(engine, rope, end, x, y) {
  let best = null;
  let bestD = 46;
  for (const p of engine.particles) {
    if (rope.parts.includes(p)) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) engine.links.push(makeLink(end, best, { stiff: 1 }));
}

export function explode(engine, x, y, audio) {
  const R = 190;
  const POWER = 34;
  for (const body of engine.bodies) {
    const c = { x: 0, y: 0 };
    for (const p of body.parts) {
      c.x += p.x;
      c.y += p.y;
    }
    c.x /= body.parts.length;
    c.y /= body.parts.length;
    if (Math.hypot(c.x - x, c.y - y) < R + 80) wakeBody(body);
  }
  for (const p of engine.particles) {
    if (p.pinned) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy);
    if (d > R || d < 1) continue;
    const f = (1 - d / R) * POWER / p.mass;
    p.px -= (dx / d) * f;
    p.py -= (dy / d) * f - f * 0.35; // a little lift
  }
  engine.impacts.push({ x, y, power: 1, blast: true });
  audio?.boom();
}

export function clearUserBodies(engine) {
  for (const body of [...engine.bodies]) {
    if (body.kind !== 'crane' && body.kind !== 'target') removeBody(engine, body);
  }
}
