// Tumbleworks — Crash Lab: the verlet physics engine.
// One job: particles, distance constraints and collisions. It knows nothing
// about tools, levels or drawing — bodies are just particles + constraints.
//
// A body is { kind, parts: Particle[], links: Link[], radius, label, color,
//   static, born, dead }. Particles carry the motion; links hold the shape.
// Boxes and planks are 4-particle frames (4 edges + 2 diagonals); balls are
// a single particle with a radius; ropes are chains of particles.
import { WORLD } from './config.js';

export function makeParticle(x, y, radius = 4, mass = 1) {
  return { x, y, px: x, py: y, radius, mass, pinned: false, pinX: x, pinY: y, quad: false };
}

export function makeLink(a, b, { stiff = 1, breakAt = 0 } = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiff, breakAt, broken: false };
}

export function makeEngine() {
  return {
    particles: [],
    links: [],
    bodies: [],
    pits: [], // {x1, x2, floor} — stretches where the ground gives way
    gravityOn: true,
    wind: 0, // -1..1, blown sideways
    impacts: [], // {x, y, power} — filled by collisions, read by render/audio
    time: 0,
  };
}

export function addBody(engine, body) {
  body.asleep = false;
  body.sleepTimer = 0;
  engine.bodies.push(body);
  for (const p of body.parts) {
    p.body = body;
    engine.particles.push(p);
  }
  for (const l of body.links) engine.links.push(l);
  return body;
}

export function removeBody(engine, body) {
  body.dead = true;
  engine.bodies = engine.bodies.filter((b) => b !== body);
  const parts = new Set(body.parts);
  engine.particles = engine.particles.filter((p) => !parts.has(p));
  engine.links = engine.links.filter((l) => !parts.has(l.a) && !parts.has(l.b));
  // Pulling a support out from under a sleeping stack must wake what it held.
  const c = bodyCentre(body);
  for (const other of engine.bodies) {
    const oc = bodyCentre(other);
    if (Math.hypot(oc.x - c.x, oc.y - c.y) < 120) wakeBody(other);
  }
}

export function wakeBody(body) {
  if (!body) return;
  body.asleep = false;
  body.sleepTimer = 0;
}

function bodyIsAsleep(p) {
  return p.body !== undefined && p.body.asleep;
}

function integrate(engine, dt) {
  const g = engine.gravityOn ? WORLD.gravity : 0;
  const drag = WORLD.airDrag;
  for (const p of engine.particles) {
    if (p.pinned || bodyIsAsleep(p)) {
      // Asleep bodies hold still: no gravity, no velocity. Keep px/py glued
      // so waking up starts from zero speed instead of a stored jolt.
      if (bodyIsAsleep(p)) {
        p.px = p.x;
        p.py = p.y;
      } else {
        p.x = p.pinX;
        p.y = p.pinY;
        p.px = p.pinX;
        p.py = p.pinY;
      }
      continue;
    }
    const vx = (p.x - p.px) * drag;
    const vy = (p.y - p.py) * drag;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + engine.wind * 260 * dt * dt;
    p.y += vy + g * dt * dt;
  }
}

function satisfyLinks(engine) {
  for (const l of engine.links) {
    if (l.broken) continue;
    const dx = l.b.x - l.a.x;
    const dy = l.b.y - l.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const strain = Math.abs(dist - l.rest) / l.rest;
    if (l.breakAt > 0 && strain > l.breakAt) {
      l.broken = true;
      continue;
    }
    // A hard pull on a sleeping body wakes it (a rope yanked by its ball,
    // a plank dragged off a sleeping stack).
    if (Math.abs(dist - l.rest) > 4) {
      if (bodyIsAsleep(l.a)) wakeBody(l.a.body);
      if (bodyIsAsleep(l.b)) wakeBody(l.b.body);
    }
    const diff = ((dist - l.rest) / dist) * 0.5 * l.stiff;
    const wa = l.a.pinned || bodyIsAsleep(l.a) ? 0 : 1 / l.a.mass;
    const wb = l.b.pinned || bodyIsAsleep(l.b) ? 0 : 1 / l.b.mass;
    const sum = wa + wb;
    if (sum === 0) continue;
    const ox = dx * diff;
    const oy = dy * diff;
    l.a.x += (ox * wa) / sum;
    l.a.y += (oy * wa) / sum;
    l.b.x -= (ox * wb) / sum;
    l.b.y -= (oy * wb) / sum;
  }
}

function collideParticleGround(engine, p) {
  // A pit swallows the ground: inside one, the floor is the pit's bottom.
  let ground = WORLD.groundY;
  for (const pit of engine.pits) {
    if (p.x > pit.x1 && p.x < pit.x2) ground = pit.floor;
  }
  const floor = ground - p.radius;
  if (p.y > floor) {
    const impact = p.py - p.y; // falling speed proxy (verlet: previous - current)
    if (impact > 6) engine.impacts.push({ x: p.x, y: floor, power: Math.min(1, impact / 26) });
    p.y = floor;
    // friction: kill some horizontal motion on bounce
    const vx = (p.x - p.px) * 0.72;
    p.px = p.x - vx;
    if (Math.abs(p.y - p.py) > 2) p.py = p.y; // stop vertical bounce
  }
  if (p.x < 8 + p.radius) {
    p.x = 8 + p.radius;
  } else if (p.x > WORLD.width - 8 - p.radius) {
    p.x = WORLD.width - 8 - p.radius;
  }
  if (p.y < p.radius) p.y = p.radius;
}

// Circle-vs-circle between ball centres and every other particle, with
// tangential friction: without it, corner-on-corner stacks slide off each
// other and every tower collapses within a second.
function collideParticles(engine) {
  const ps = engine.particles;
  for (let i = 0; i < ps.length; i += 1) {
    const a = ps[i];
    for (let j = i + 1; j < ps.length; j += 1) {
      const b = ps[j];
      // Quad-vs-quad contact is handled by collideParticleBoxes (flat
      // particle-vs-edge); circle-to-circle here would be corner-on-corner.
      if (a.quad && b.quad) continue;
      const min = a.radius + b.radius;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = ((min - d) / d) * 0.5;
      const wa = a.pinned || bodyIsAsleep(a) ? 0 : 1 / a.mass;
      const wb = b.pinned || bodyIsAsleep(b) ? 0 : 1 / b.mass;
      const sum = wa + wb;
      if (sum === 0) continue;
      // A fast hit wakes a sleeping body; a resting touch does not.
      const rvx0 = (b.x - b.px) - (a.x - a.px);
      const rvy0 = (b.y - b.py) - (a.y - a.py);
      if (Math.hypot(rvx0, rvy0) > 1.5) {
        if (bodyIsAsleep(a)) wakeBody(a.body);
        if (bodyIsAsleep(b)) wakeBody(b.body);
      }
      a.x -= dx * push * (wa / sum) * 2;
      a.y -= dy * push * (wa / sum) * 2;
      b.x += dx * push * (wb / sum) * 2;
      b.y += dy * push * (wb / sum) * 2;
      // Friction: kill some of the relative sliding along the contact tangent
      // by moving the previous positions (velocity, not position).
      const tx = -dy / d;
      const ty = dx / d;
      const rvx = (b.x - b.px) - (a.x - a.px);
      const rvy = (b.y - b.py) - (a.y - a.py);
      const vt = rvx * tx + rvy * ty;
      const jt = -vt * 0.7;
      a.px -= tx * jt * (wa / sum);
      a.py -= ty * jt * (wa / sum);
      b.px += tx * jt * (wb / sum);
      b.py += ty * jt * (wb / sum);
    }
  }
}

// Push a particle out of a box body: test against the body's 4 edges.
// Two cases: near an edge (within radius+2) it is pushed back out, and
// INSIDE the quad it is pushed out through the nearest edge by the full
// penetration depth. The second case is the load-bearing one: a near-only
// push lets a fast or heavy part sink past the edge, after which no edge is
// close enough and the part stays trapped inside the box — the stack then
// melts and pieces get catapulted out.
function collideParticleBoxes(engine) {
  for (const body of engine.bodies) {
    if (body.kind !== 'box' && body.kind !== 'plank') continue;
    const [p0, p1, p2, p3] = body.parts;
    const edges = [[p0, p1], [p1, p2], [p2, p3], [p3, p0]];
    // Quad centre, for the outward normal and the inside test.
    const cx = (p0.x + p1.x + p2.x + p3.x) / 4;
    const cy = (p0.y + p1.y + p2.y + p3.y) / 4;
    for (const p of engine.particles) {
      if (body.parts.includes(p)) continue;
      // Inside test (convex quad, consistent corner winding): all edge
      // cross products share a sign.
      let inside = true;
      let sign = 0;
      for (const [a, b] of edges) {
        const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
        if (sign === 0) sign = Math.sign(cross) || 1;
        else if (Math.sign(cross) !== 0 && Math.sign(cross) !== sign) {
          inside = false;
          break;
        }
      }
      if (inside) {
        // A hard penetration wakes a sleeping box.
        if (body.asleep) wakeBody(body);
        if (p.body && p.body.asleep) wakeBody(p.body);
        // Nearest edge, pushed out along its outward normal (perpendicular,
        // Capped per substep so a deep hit ejects over a few substeps instead
        // of teleporting the part across the yard.
        let bestD = Infinity;
        let bestNx = 0;
        let bestNy = -1;
        for (const [a, b] of edges) {
          const abx = b.x - a.x;
          const aby = b.y - a.y;
          const len2 = abx * abx + aby * aby || 0.0001;
          let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
          t = Math.max(0, Math.min(1, t));
          const qx = a.x + abx * t;
          const qy = a.y + aby * t;
          const d = Math.hypot(p.x - qx, p.y - qy);
          if (d < bestD) {
            bestD = d;
            // Outward normal of this edge (away from the quad centre).
            const ex = -aby;
            const ey = abx;
            const el = Math.hypot(ex, ey) || 1;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const sgn = (cx - mx) * ex + (cy - my) * ey > 0 ? -1 : 1;
            bestNx = (ex / el) * sgn;
            bestNy = (ey / el) * sgn;
          }
        }
        const push = Math.min(bestD + p.radius + 2, 8);
        p.x += bestNx * push;
        p.y += bestNy * push;
        continue;
      }
      for (const [a, b] of edges) {
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const len2 = abx * abx + aby * aby || 0.0001;
        let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
        t = Math.max(0, Math.min(1, t));
        const qx = a.x + abx * t;
        const qy = a.y + aby * t;
        const dx = p.x - qx;
        const dy = p.y - qy;
        const d = Math.hypot(dx, dy);
        const min = p.radius + 2;
        if (d >= min || d === 0) continue;
        // TWO-SIDED contact: the push moves the particle AND the edge's
        // endpoints (weighted by mass). One-sided pushes only ever moved the
        // particle, so a plank resting on two crates was never held up — its
        // bottom edge only ever shoved the crates down while it fell through.
        const nx = dx / d;
        const ny = dy / d;
        const depth = min - d;
        const wP = p.pinned || bodyIsAsleep(p) ? 0 : 1 / p.mass;
        const wA = a.pinned || bodyIsAsleep(a) ? 0 : 1 / a.mass;
        const wB = b.pinned || bodyIsAsleep(b) ? 0 : 1 / b.mass;
        const wE = (1 - t) * wA + t * wB;
        const total = wP + wE;
        if (total === 0) continue;
        // A fast part smacking a sleeping box wakes the box.
        if (body.asleep && Math.hypot(p.x - p.px, p.y - p.py) > 1.5) wakeBody(body);
        if (p.body && p.body.asleep && Math.hypot(p.x - p.px, p.y - p.py) > 1.5) wakeBody(p.body);
        p.x += nx * depth * (wP / total);
        p.y += ny * depth * (wP / total);
        const edgeShare = (wE / total) / Math.max(0.5, (1 - t) * (1 - t) + t * t);
        a.x -= nx * depth * edgeShare * (1 - t);
        a.y -= ny * depth * edgeShare * (1 - t);
        b.x -= nx * depth * edgeShare * t;
        b.y -= ny * depth * edgeShare * t;
        // Friction along the edge: damp the particle's sliding velocity.
        const len = Math.sqrt(len2);
        const tx = abx / len;
        const ty = aby / len;
        const vt = (p.x - p.px) * tx + (p.y - p.py) * ty;
        const damp = vt * 0.7;
        p.px += tx * damp;
        p.py += ty * damp;
      }
    }
  }
}

export function stepEngine(engine, dt) {
  engine.impacts.length = 0;
  const h = dt / WORLD.substeps;
  for (let s = 0; s < WORLD.substeps; s += 1) {
    integrate(engine, h);
    for (let pass = 0; pass < WORLD.constraintPasses; pass += 1) satisfyLinks(engine);
    collideParticles(engine);
    collideParticleBoxes(engine);
    for (const p of engine.particles) collideParticleGround(engine, p);
  }
  engine.time += dt;
  // Sleep: a body that has sat nearly still for a while freezes, so tall
  // stacks stop melting from numerical noise. Anything that hits it, yanks
  // it, drags it or removes its support wakes it again.
  for (const body of engine.bodies) {
    if (body.asleep) continue;
    if (bodySpeed(body) < 0.12) {
      body.sleepTimer += 1;
      if (body.sleepTimer > 40) body.asleep = true;
    } else {
      body.sleepTimer = 0;
    }
  }
}

export function bodyCentre(body) {
  let x = 0;
  let y = 0;
  for (const p of body.parts) {
    x += p.x;
    y += p.y;
  }
  return { x: x / body.parts.length, y: y / body.parts.length };
}

export function bodySpeed(body) {
  let s = 0;
  for (const p of body.parts) s += Math.hypot(p.x - p.px, p.y - p.py);
  return s / body.parts.length;
}

export function nearestParticle(engine, x, y, maxDist = 40) {
  let best = null;
  let bestD = maxDist;
  for (const p of engine.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function bodyAt(engine, x, y) {
  for (let i = engine.bodies.length - 1; i >= 0; i -= 1) {
    const body = engine.bodies[i];
    const c = bodyCentre(body);
    const reach = body.radius + 26;
    if (Math.hypot(c.x - x, c.y - y) < reach) return body;
  }
  return null;
}
