// Tumbleworks — Crash Lab: everything the eye sees.
// One job: draw the sky, ground, bodies, particles and ghost preview on the
// canvas. It reads the engine and never mutates it (except its own particle
// lists for dust and confetti).
import { WORLD, PALETTE } from './config.js';
import { bodyCentre } from './physics.js';

export function makeParticles() {
  return { dust: [], confetti: [] };
}

export function spawnDust(fx, engine) {
  for (const hit of engine.impacts) {
    if (hit.blast) {
      for (let i = 0; i < 26; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 260;
        fx.dust.push({ x: hit.x, y: hit.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.7, max: 0.7, size: 4 + Math.random() * 7, color: '#ffb347' });
      }
      continue;
    }
    if (hit.power < 0.25) continue;
    const n = Math.floor(hit.power * 8);
    for (let i = 0; i < n; i += 1) {
      fx.dust.push({
        x: hit.x + (Math.random() - 0.5) * 24, y: hit.y - 4,
        vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 70,
        life: 0.6, max: 0.6, size: 3 + Math.random() * 5, color: '#cbb28a',
      });
    }
  }
}

export function spawnConfetti(fx, x, y) {
  const colors = ['#ffd23e', '#e4572e', '#2e86e4', '#7ed957', '#ff7ad9'];
  for (let i = 0; i < 90; i += 1) {
    fx.confetti.push({
      x, y,
      vx: (Math.random() - 0.5) * 420, vy: -120 - Math.random() * 320,
      life: 1.8, max: 1.8, size: 4 + Math.random() * 5,
      color: colors[i % colors.length], spin: Math.random() * 10,
    });
  }
}

function drawSky(ctx, random) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.75, PALETTE.skyBottom);
  g.addColorStop(1, '#ffe9b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Sun with rays.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1120, 96, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e88';
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(1120 + Math.cos(a) * 56, 96 + Math.sin(a) * 56);
    ctx.lineTo(1120 + Math.cos(a) * 74, 96 + Math.sin(a) * 74);
    ctx.stroke();
  }
  // Clouds (fixed positions — the sky never changes).
  ctx.fillStyle = '#ffffffd9';
  for (const [cx, cy, s] of [[220, 110, 1], [520, 70, 0.7], [820, 150, 0.85], [150, 210, 0.6]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 8 * s, 34 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36 * s, cy + 8 * s, 36 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(320, 480, 640, WORLD.groundY);
  ctx.quadraticCurveTo(980, 520, 1280, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  ctx.quadraticCurveTo(420, 560, 860, WORLD.groundY);
  ctx.quadraticCurveTo(1100, 580, 1280, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  void random;
}

function drawGround(ctx, pits = []) {
  // Dirt with a grassy top edge, cut by any pits (dug trenches).
  ctx.fillStyle = PALETTE.ground;
  let x0 = 0;
  const spans = [];
  const sorted = [...pits].sort((a, b) => a.x1 - b.x1);
  for (const pit of sorted) {
    spans.push([x0, pit.x1]);
    x0 = pit.x2;
  }
  spans.push([x0, WORLD.width]);
  for (const [a, b] of spans) {
    if (b > a) ctx.fillRect(a, WORLD.groundY, b - a, WORLD.height - WORLD.groundY);
  }
  // Pit walls and floor.
  for (const pit of sorted) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(pit.x1, WORLD.groundY, 6, pit.floor - WORLD.groundY);
    ctx.fillRect(pit.x2 - 6, WORLD.groundY, 6, pit.floor - WORLD.groundY);
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(pit.x1, pit.floor, pit.x2 - pit.x1, WORLD.height - pit.floor);
  }
  ctx.fillStyle = '#7a4e24';
  for (let x = 0; x < WORLD.width; x += 46) {
    if (sorted.some((p) => x + 12 > p.x1 - 20 && x + 12 < p.x2)) continue;
    ctx.fillRect(x + 12, WORLD.groundY + 26, 18, 8);
    ctx.fillRect(x + 30, WORLD.groundY + 52, 14, 7);
  }
  ctx.fillStyle = PALETTE.grass;
  for (const [a, b] of spans) {
    if (b > a) ctx.fillRect(a, WORLD.groundY - 4, b - a, 10);
  }
  ctx.fillStyle = PALETTE.groundTop;
  for (let x = 0; x < WORLD.width; x += 26) {
    if (sorted.some((p) => x > p.x1 - 12 && x < p.x2)) continue;
    ctx.beginPath();
    ctx.moveTo(x, WORLD.groundY - 4);
    ctx.lineTo(x + 6, WORLD.groundY - 16);
    ctx.lineTo(x + 12, WORLD.groundY - 4);
    ctx.fill();
  }
}

function drawTargetPad(ctx, pad) {
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.fillStyle = '#fff3c4';
  ctx.fillRect(-pad.w / 2, -pad.h, pad.w, pad.h);
  ctx.fillStyle = PALETTE.target;
  ctx.fillRect(-pad.w / 2, -pad.h, pad.w, 5);
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.strokeRect(-pad.w / 2, -pad.h, pad.w, pad.h);
  // Star in the middle.
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ TARGET ★', 0, -pad.h - 18);
  ctx.restore();
}

function drawPlank(ctx, body) {
  const [a, b, c, d] = body.parts;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Wood grain along the plank.
  ctx.strokeStyle = '#a06a3355';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo((a.x + d.x) / 2, (a.y + d.y) / 2);
  ctx.lineTo((b.x + c.x) / 2, (b.y + c.y) / 2);
  ctx.stroke();
  // Nails at the corners.
  ctx.fillStyle = '#5f6b7d';
  for (const p of body.parts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrate(ctx, body) {
  const [a, b, c, d] = body.parts;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.strokeStyle = PALETTE.crateDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cross braces.
  ctx.strokeStyle = '#a67c2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(c.x, c.y);
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(d.x, d.y);
  ctx.stroke();
  const centre = bodyCentre(body);
  ctx.fillStyle = '#7a5a1d';
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall(ctx, body) {
  const p = body.parts[0];
  const r = p.radius;
  const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
  g.addColorStop(0, '#ffffff88');
  g.addColorStop(0.25, body.color);
  g.addColorStop(1, '#00000044');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#00000033';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (body.kind === 'wrecker-ball') {
    // Steel ball: rivets + chain link.
    ctx.fillStyle = '#5f6b7d';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * 0.6, p.y + Math.sin(a) * r * 0.6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRope(ctx, body) {
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(body.parts[0].x, body.parts[0].y);
  for (let i = 1; i < body.parts.length; i += 1) ctx.lineTo(body.parts[i].x, body.parts[i].y);
  ctx.stroke();
  ctx.fillStyle = '#8a7a4a';
  for (const p of body.parts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPin(ctx, body) {
  const p = body.parts[0];
  ctx.fillStyle = PALETTE.metalDark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
  ctx.stroke();
}

function drawCrane(ctx, body) {
  const p = body.parts[0];
  // A little crane arm at the top of the yard.
  ctx.strokeStyle = '#3a4d6e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(p.x - 70, 40);
  ctx.lineTo(p.x, 40);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRANE', p.x - 66, 62);
  drawPin(ctx, body);
}

export function drawWorld(ctx, state) {
  const { engine, fx, tools, level, levelCtx, pad } = state;
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawSky(ctx);
  if (pad) drawTargetPad(ctx, pad);
  drawGround(ctx, engine.pits);
  // Bodies: ropes under, then planks/crates, then balls on top.
  for (const body of engine.bodies) {
    if (body.kind === 'rope' || body.kind === 'wrecker-rope') drawRope(ctx, body);
  }
  for (const body of engine.bodies) {
    if (body.kind === 'plank') drawPlank(ctx, body);
    else if (body.kind === 'box') drawCrate(ctx, body);
  }
  for (const body of engine.bodies) {
    if (body.kind === 'ball' || body.kind === 'wrecker-ball') drawBall(ctx, body);
    else if (body.kind === 'pin') drawPin(ctx, body);
    else if (body.kind === 'crane') drawCrane(ctx, body);
  }
  // Dust and confetti.
  for (const d of fx.dust) {
    ctx.globalAlpha = Math.max(0, d.life / d.max) * 0.8;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of fx.confetti) {
    ctx.globalAlpha = Math.max(0, c.life / c.max);
    ctx.fillStyle = c.color;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin * (c.max - c.life));
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  drawGhost(ctx, tools);
  drawLevelHud(ctx, level, levelCtx);
}

function drawGhost(ctx, tools) {
  const g = tools.ghost;
  if (!g || !tools.mouse.down || tools.dragParticle) return;
  if (tools.tool === 'rope' && tools.ropeStart) {
    ctx.strokeStyle = '#ffffffaa';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tools.ropeStart.x, tools.ropeStart.y);
    ctx.lineTo(g.x, g.y);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = '#ffd23e';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  if (tools.tool === 'plank') {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(tools.angle);
    ctx.fillRect(-65, -7, 130, 14);
    ctx.strokeRect(-65, -7, 130, 14);
    ctx.restore();
  } else if (tools.tool === 'ball') {
    ctx.beginPath();
    ctx.arc(g.x, g.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tools.tool === 'crate') {
    ctx.fillRect(g.x - 23, g.y - 23, 46, 46);
    ctx.strokeRect(g.x - 23, g.y - 23, 46, 46);
  } else if (tools.tool === 'pin') {
    ctx.beginPath();
    ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawLevelHud(ctx, level, levelCtx) {
  ctx.save();
  ctx.fillStyle = '#00000066';
  ctx.fillRect(12, 12, 330, 54);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(level.name, 22, 20);
  ctx.fillStyle = '#fff';
  ctx.font = '13px Trebuchet MS, sans-serif';
  const msg = levelCtx?.message ?? level.hint;
  ctx.fillText(msg.length > 52 ? msg.slice(0, 52) + '…' : msg, 22, 46);
  // Progress bar.
  const p = levelCtx?.progress ?? 0;
  ctx.fillStyle = '#ffffff33';
  ctx.fillRect(360, 26, 150, 12);
  ctx.fillStyle = '#7ed957';
  ctx.fillRect(360, 26, 150 * Math.max(0, Math.min(1, p)), 12);
  ctx.restore();
}

export function updateFx(fx, dt) {
  for (const d of fx.dust) {
    d.life -= dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 300 * dt;
  }
  fx.dust = fx.dust.filter((d) => d.life > 0);
  for (const c of fx.confetti) {
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 500 * dt;
    if (c.y > WORLD.groundY) {
      c.y = WORLD.groundY;
      c.vy *= -0.4;
      c.vx *= 0.7;
    }
  }
  fx.confetti = fx.confetti.filter((c) => c.life > 0);
}
