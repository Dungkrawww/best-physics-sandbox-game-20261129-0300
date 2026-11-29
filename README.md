# Tumbleworks — Crash Lab

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dungkrawww/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Dungkrawww/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

[![make.fun](https://img.shields.io/badge/make.fun-bounty-7c5cff)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![make.fun](https://img.shields.io/badge/make.fun-physics_sandbox-2ea043)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![make.fun](https://img.shields.io/badge/make.fun-original_entry-ff8c00)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox game for the make.fun **best-physics-sandbox-game-20261129-0300** bounty ($100, closes 30 Nov 2026 10:00 WIB).

Build with planks, balls, crates, ropes and pins — then knock it all down with a wrecking ball or a bomb. A custom verlet physics engine (no libraries, no network) drives every collapse.

## How to play

- **1–8** — pick a tool: Plank · Ball · Crate · Rope · Pin · Wrecker · Bomb · Eraser
- **Drag** — place a part (drag out a long plank) · drag any part to grab and throw it
- **R** — rotate the plank · **Space** — pause · **G** — gravity on/off · **W** — wind · **C** — clear
- **Challenges** (top-right menu): Free Play, Bridge the Gap, Topple the Tower, Land the Crate

## Run it

Static files, no build step, no network:

```sh
node serve.ts
# open http://localhost:8080
```

## How it is scored (from the bounty rules)

The AI judge compares games two at a time, most important first:

1. A complete physics sandbox game, shown in screenshots: built parts in motion, a structure mid-collapse, a build/spawn toolbar, a visible result of the player's construction.
2. Fun and depth: parts that combine in predictable ways, goals beyond free play, builds that can be broken and improved.
3. Feel and polish: weight and impact that read true, precise placement, a simulation that stays fair when chaotic.
4. Look and originality: materials with texture and weight, effects that show force, a scene that looks built rather than dumped.
5. Structure: source split into files with one clear job each, named for what they do.
