// Tumbleworks — Crash Lab: challenges and goals.
// One job: define each level (its scene, its win test, its hint) and check
// progress every frame. Levels never simulate or draw — they only read the
// engine and report { done, progress, message }.
import { WORLD } from './config.js';
import { buildTower, buildBridgeStump, makeTargetPad, makeWrecker, makeCrate, makeBall, makePlank } from './world.js';
import { bodyCentre, bodySpeed } from './physics.js';

export const LEVELS = [
  {
    id: 'free',
    name: '🛝 Free Play',
    hint: 'Build anything — planks, balls, crates, ropes — then smash it.',
    setup(engine) {
      buildTower(engine, 880, WORLD.groundY, 5);
      makeWrecker(engine, 480, 300);
      makeBall(engine, 620, 500, 24, '#2e86e4');
      makeCrate(engine, 1080, 560, 52);
      makePlank(engine, 180, 560, 150, 0.1);
      return {};
    },
    check() {
      return { done: false, progress: 0, message: 'Free Play — no goal, just chaos' };
    },
  },
  {
    id: 'bridge',
    name: '🌉 Bridge the Gap',
    hint: 'Span the gap so the crate rolls onto the gold pad. Planks + pins + rope.',
    setup(engine) {
      const gapX = 640;
      const gapW = 280;
      engine.pits = [{ x1: gapX - gapW / 2, x2: gapX + gapW / 2, floor: WORLD.groundY + 64 }];
      buildBridgeStump(engine, gapX, gapW);
      const crate = makeCrate(engine, 330, WORLD.groundY - 29, 48);
      crate.label = 'cargo';
      const pad = makeTargetPad(engine, gapX + gapW / 2 + 170, WORLD.groundY, 150);
      return { pad, crate, gapX, gapW };
    },
    check(engine, ctx) {
      const c = bodyCentre(ctx.crate);
      const onPad = Math.abs(c.x - ctx.pad.x) < ctx.pad.w / 2 && c.y > WORLD.groundY - 60;
      const speed = bodySpeed(ctx.crate);
      const settled = onPad && speed < 1.2;
      return {
        done: settled,
        progress: onPad ? 0.8 : Math.max(0, Math.min(0.7, (c.x - 330) / 500)),
        message: settled ? 'Cargo delivered!' : onPad ? 'Hold it there…' : 'Get the cargo onto the gold pad',
      };
    },
  },
  {
    id: 'topple',
    name: '🗼 Topple the Tower',
    hint: 'Knock 8 of 10 tower blocks off the platform. Wrecker, bombs, or both.',
    setup(engine) {
      // Tower close to the crane: the ball's swing arc meets the tower's side
      // at y~340 (crane (500,96), rope 284). A tower at x=900 sits under the
      // arc's high part — the ball sails over it and nothing ever falls.
      const tower = buildTower(engine, 680, WORLD.groundY, 5);
      makeWrecker(engine, 500, 380);
      makeBall(engine, 560, 480, 26, '#2e86e4');
      return { tower, baseY: WORLD.groundY, towerX: 680 };
    },
    check(engine, ctx) {
      let down = 0;
      for (const b of ctx.tower) {
        const c = bodyCentre(b);
        // Down = off the platform sideways, or on the ground away from the base.
        // (Row-0 crates sit at ground level by design — y alone must not count.)
        if (Math.abs(c.x - ctx.towerX) > 190 || (c.y > WORLD.groundY - 40 && Math.abs(c.x - ctx.towerX) > 120)) down += 1;
      }
      return {
        done: down >= 8,
        progress: down / 10,
        message: down >= 8 ? 'Tower down!' : `${down}/10 blocks down — keep swinging`,
      };
    },
  },
  {
    id: 'target',
    name: '🎯 Land the Crate',
    hint: 'Launch a crate onto the gold pad. Bombs give it wings — aim carefully.',
    setup(engine) {
      makePlank(engine, 300, WORLD.groundY - 30, 220, -0.35);
      makePlank(engine, 620, WORLD.groundY - 30, 220, 0.35);
      const crate = makeCrate(engine, 300, WORLD.groundY - 130, 48);
      crate.label = 'cargo';
      const pad = makeTargetPad(engine, 1000, WORLD.groundY, 170);
      makeBall(engine, 180, 480, 22, '#2e86e4');
      return { pad, crate };
    },
    check(engine, ctx) {
      const c = bodyCentre(ctx.crate);
      const onPad = Math.abs(c.x - ctx.pad.x) < ctx.pad.w / 2 && c.y > WORLD.groundY - 60;
      const speed = bodySpeed(ctx.crate);
      const settled = onPad && speed < 1.2;
      return {
        done: settled,
        progress: onPad ? 0.85 : Math.max(0, Math.min(0.7, (c.x - 300) / 700)),
        message: settled ? 'Bullseye!' : 'Land the crate on the gold pad',
      };
    },
  },
];

export function levelById(id) {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
