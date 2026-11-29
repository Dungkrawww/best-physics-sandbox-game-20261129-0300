// Tumbleworks — Crash Lab: bodies and starter scenes.
// One job: build balls, crates, planks, ropes and pins from particles, and
// lay out the ready-made scenes (tower, bridge gap, target pad, wrecking
// crane). It never steps the engine or draws anything.
import { WORLD, PALETTE } from './config.js';
import { makeParticle, makeLink, addBody } from './physics.js';

function frameBody(kind, parts, links, radius, color, extra = {}) {
  return { kind, parts, links, radius, color, static: false, born: 0, dead: false, ...extra };
}

function quad(cx, cy, w, h, angle, radius = 5, mass = 1) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const hw = w / 2;
  const hh = h / 2;
  const corners = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ].map(([lx, ly]) => {
    const p = makeParticle(cx + lx * c - ly * s, cy + lx * s + ly * c, radius, mass);
    p.quad = true; // quad particles never collide circle-to-circle with each
    return p; // other: box-on-box contact is edge-vs-particle (flat, stable),
  }); // never corner-on-corner (a point contact that tips every stack).
  const links = [];
  for (let i = 0; i < 4; i += 1) links.push(makeLink(corners[i], corners[(i + 1) % 4], { stiff: 1 }));
  links.push(makeLink(corners[0], corners[2], { stiff: 1 }));
  links.push(makeLink(corners[1], corners[3], { stiff: 1 }));
  // Mid-edge particles: a quad has particles only at its corners, so a plank
  // resting across two crates touches nothing — its edge falls straight
  // through the crate tops and the interpenetration explodes the scene.
  // One particle per edge midpoint gives every edge a real contact point.
  const mids = [];
  for (let i = 0; i < 4; i += 1) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const mid = makeParticle((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(3, radius - 1), mass);
    mid.quad = true;
    mids.push(mid);
    links.push(makeLink(a, mid, { stiff: 1 }));
    links.push(makeLink(mid, b, { stiff: 1 }));
  }
  return { parts: [...corners, ...mids], links };
}

export function makeBall(engine, x, y, r = 22, color = PALETTE.ball) {
  const p = makeParticle(x, y, r, r / 10);
  const body = frameBody('ball', [p], [], r, color);
  return addBody(engine, body);
}

export function makeCrate(engine, x, y, size = 46, color = PALETTE.crate) {
  const { parts, links } = quad(x, y, size, size, 0, 6, 2.2);
  const body = frameBody('box', parts, links, size * 0.7, color);
  return addBody(engine, body);
}

export function makePlank(engine, x, y, length = 120, angle = 0, color = PALETTE.wood) {
  const { parts, links } = quad(x, y, length, 14, angle, 5, 1.4);
  // Planks snap under a hard bend: diagonals break first.
  links[4].breakAt = 0.35;
  links[5].breakAt = 0.35;
  const body = frameBody('plank', parts, links, length / 2, color, { angle });
  return addBody(engine, body);
}

export function makeRope(engine, x1, y1, x2, y2, segments = 8) {
  const parts = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    parts.push(makeParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, 0.4));
  }
  const links = [];
  for (let i = 0; i < segments; i += 1) links.push(makeLink(parts[i], parts[i + 1], { stiff: 1 }));
  const body = frameBody('rope', parts, links, Math.hypot(x2 - x1, y2 - y1) / 2, PALETTE.rope);
  return addBody(engine, body);
}

export function makePin(engine, x, y) {
  const p = makeParticle(x, y, 5, 1);
  p.pinned = true;
  p.pinX = x;
  p.pinY = y;
  const body = frameBody('pin', [p], [], 5, PALETTE.metalDark);
  return addBody(engine, body);
}

// A heavy steel ball hanging from a crane rope: drag it back, let go, watch
// the tower fall. The rope's top end is pinned to the crane arm.
export function makeWrecker(engine, x, y) {
  const topX = x;
  const topY = 96;
  const rope = makeRope(engine, topX, topY, x, y, 10);
  rope.kind = 'wrecker-rope';
  const ball = makeBall(engine, x, y, 34, PALETTE.metal);
  ball.kind = 'wrecker-ball';
  ball.parts[0].mass = 9;
  const anchor = makePin(engine, topX, topY);
  anchor.kind = 'crane';
  // Tie the rope ends: top to the crane pin, bottom to the ball.
  rope.links.unshift(makeLink(anchor.parts[0], rope.parts[0], { stiff: 1 }));
  rope.links.push(makeLink(rope.parts[rope.parts.length - 1], ball.parts[0], { stiff: 1 }));
  engine.links.push(rope.links[0], rope.links[rope.links.length - 1]);
  return { rope, ball, anchor };
}

export function makeTargetPad(engine, x, y, w = 150) {
  return { kind: 'target', x, y, w, h: 12 };
}

// A Jenga-style tower of crates, the classic thing to knock down.
export function buildTower(engine, baseX, baseY, rows = 6) {
  const bodies = [];
  for (let row = 0; row < rows; row += 1) {
    // Row pitch 75 = crate 46 + plank 14 + contact gaps (7 above the plank,
    // 8 below it). Pitch 60 put the row above's bottom particles 1px INSIDE
    // the plank quad, and the ejection launched the tower apart.
    const y = baseY - row * 75 - 29;
    bodies.push(makeCrate(engine, baseX - 48, y, 46, row % 2 ? '#c98f4e' : '#d9a441'));
    bodies.push(makeCrate(engine, baseX + 48, y, 46, row % 2 ? '#d9a441' : '#c98f4e'));
    if (row % 2 === 0) bodies.push(makePlank(engine, baseX, y - 37, 170, 0, '#b5773a'));
  }
  return bodies;
}

// A half-built bridge across a pit: two crate pillars, one nailed plank
// cantilevered from the left pillar, and a ghost of the plank that finishes
// it. The pit is real — engine.pits makes the ground give way there.
export function buildBridgeStump(engine, gapX, gapW) {
  const left = gapX - gapW / 2; // pit left edge
  const right = gapX + gapW / 2; // pit right edge
  const bodies = [];
  // Pillars: two crates stacked on solid ground either side of the pit.
  // Stack pitch 60 (crate 46 + corner radii 6+6 + gap) — pitch 50 overlaps.
  bodies.push(makeCrate(engine, left - 50, WORLD.groundY - 29, 46));
  bodies.push(makeCrate(engine, left - 50, WORLD.groundY - 89, 46));
  bodies.push(makeCrate(engine, right + 50, WORLD.groundY - 29, 46));
  bodies.push(makeCrate(engine, right + 50, WORLD.groundY - 89, 46));
  // Cantilever plank: rests on the left pillar top (corner gap 13 >= 5+6),
  // left end nailed to the pillar, right end over the pit. BOTH left corners
  // pinned — one pinned corner pivots and dumps the plank into the pit.
  const plank = makePlank(engine, left + 40, WORLD.groundY - 126, 200, 0);
  for (const corner of [plank.parts[0], plank.parts[3]]) {
    corner.pinned = true;
    corner.pinX = corner.x;
    corner.pinY = corner.y;
  }
  bodies.push(plank);
  const pin = makePin(engine, left - 60, WORLD.groundY - 126); // marks the nail
  bodies.push(pin);
  return bodies;
}

export function scatterProps(engine, random) {
  void random; // fixed spots: random spawns can overlap and pop apart.
  const bodies = [];
  bodies.push(makeBall(engine, 150, 520, 22, PALETTE.ball2));
  bodies.push(makeBall(engine, 260, 520, 18, PALETTE.ball));
  bodies.push(makeBall(engine, 1050, 520, 24, PALETTE.ball));
  bodies.push(makeBall(engine, 1150, 520, 18, PALETTE.ball2));
  bodies.push(makeCrate(engine, 950, 594, 46));
  bodies.push(makeCrate(engine, 1080, 594, 46));
  bodies.push(makeCrate(engine, 1200, 594, 46));
  return bodies;
}
