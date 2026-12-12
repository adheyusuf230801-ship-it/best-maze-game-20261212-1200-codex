// Dependency-free behavior checks, runnable with: node checks/validate.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { GameInput } from '../game/src/input.js';
import { GameState } from '../game/src/game-state.js';
import { GameRenderer } from '../game/src/renderer.js';
import { applyScreenshotScene } from '../game/src/screenshot-scenes.js';
import { generateMaze } from '../game/src/maze-generator.js';
import { distanceField, findPath, isCorridor, neighbors } from '../game/src/pathfinding.js';
import { cellKey, sameCell, VIEW, TILE } from '../game/src/config.js';

let mazeCount = 0;
for (const seed of [0, 1, 7, 11, 19, 103, 9999]) {
  for (const depth of [1, 2, 4, 8, 20]) {
    const maze = generateMaze(seed, depth);
    const reachable = distanceField(maze, maze.start).cells;
    const corridorCount = maze.grid.flat().filter(value => value === 0).length;
    assert.equal(reachable.length, corridorCount, 'Every passage must be reachable');
    assert.equal(maze.shardCells.length, 3);
    assert.equal(new Set(maze.shardCells.map(p => cellKey(p.x, p.y))).size, 3);
    for (const target of [...maze.shardCells, maze.exit]) {
      const path = findPath(maze, maze.start, target);
      assert.ok(path.length > 0);
      let previous = maze.start;
      for (const cell of path) {
        assert.equal(Math.abs(cell.x - previous.x) + Math.abs(cell.y - previous.y), 1);
        assert.ok(isCorridor(maze, cell.x, cell.y));
        previous = cell;
      }
    }
    assert.deepEqual(generateMaze(seed, depth).grid, maze.grid, 'Seed must reproduce maze');
    mazeCount++;
  }
}

const audio = { play() {}, muted: true };
const g = new GameState(7, audio);
assert.equal(g.mode, 'title');
g.startOrNext();
assert.equal(g.mode, 'playing');
const start = { ...g.player };
const neighbor = neighbors(g.maze, start)[0];
assert.ok(g.beginStep({ x: neighbor.x - start.x, y: neighbor.y - start.y }));
const middle = g.visiblePosition();
assert.deepEqual(middle, start, 'Movement starts at source, rather than teleporting');
g.motion.elapsed = 0.0575;
const between = g.visiblePosition();
assert.ok(!sameCell(between, start) && !sameCell(between, neighbor));
g.motion = null;
g.arrive();
assert.equal(g.steps, 1);
const beforePause = g.time;
g.pause();
g.update(1, null);
assert.equal(g.time, beforePause);
g.pause();
const atlasBefore = g.explored.size;
g.useFlare();
assert.equal(g.flares, 2);
assert.ok(g.explored.size >= atlasBefore);
g.dropChalk();
assert.equal(g.chalkLeft, 7);
g.dropChalk();
assert.equal(g.chalkLeft, 7, 'Duplicate chalk must not consume another mark');

// Collision costs time, knocks back, and does not immediately hit twice.
g.flareLife = 0;
g.previousCell = start;
g.wraiths[0].x = g.player.x;
g.wraiths[0].y = g.player.y;
const timeBeforeHit = g.time;
g.checkWraithContact();
assert.equal(g.time, timeBeforeHit - 15);
assert.deepEqual(g.player, start);
assert.ok(g.invulnerable > 0 && g.shake > 0);
g.checkWraithContact();
assert.equal(g.time, timeBeforeHit - 15);

// A flare lets a player pass a blocking hunter and makes it retreat.
const warded = new GameState(7, audio);
warded.startOrNext();
const blockingCell = neighbors(warded.maze, warded.player)[0];
warded.wraiths = [{ ...blockingCell, from: { ...blockingCell }, progress: 1, cooldown: 0 }];
warded.useFlare();
const beforeRetreat = findPath(warded.maze, warded.player, warded.wraiths[0]).length;
warded.updateWraiths(0.05);
assert.ok(findPath(warded.maze, warded.player, warded.wraiths[0]).length > beforeRetreat);
Object.assign(warded.wraiths[0], warded.player);
const protectedTime = warded.time;
warded.checkWraithContact();
assert.equal(warded.time, protectedTime, 'Flare protects against contact');

// Hold forward and press a turn early: continue forward until it becomes legal.
const turning = new GameState(7, audio);
turning.startOrNext();
turning.wraiths = [];
turning.maze = { width: 5, height: 4, grid: [[1,1,1,1,1], [1,1,0,1,1], [1,0,0,0,1], [1,1,1,1,1]], exit: { x: 3, y: 2 } };
turning.player = { x: 1, y: 2 };
const controls = Object.assign(Object.create(GameInput.prototype), {
  keys: new Map([['d', { x: 1, y: 0 }], ['w', { x: 0, y: -1 }]]),
  buffer: { x: 0, y: -1 }, bufferUntil: performance.now() + 210,
});
turning.update(0.01, controls);
assert.deepEqual(turning.player, { x: 2, y: 2 });
assert.ok(controls.buffer, 'Early turn stays buffered while moving forward');
turning.update(0.12, controls);
assert.deepEqual(turning.player, { x: 2, y: 1 });
assert.equal(controls.buffer, null);

// Click routes stay in mapped corridors and actually walk to the target.
const routed = new GameState(7, audio);
routed.startOrNext();
routed.wraiths = [];
const routeTarget = distanceField(routed.maze, routed.player).cells[5];
routed.setRoute(routeTarget);
assert.ok(routed.route.length);
for (const cell of routed.route) assert.ok(routed.explored.has(cellKey(cell.x, cell.y)));
for (let tick = 0; tick < 100; tick++) routed.update(0.05, null);
assert.deepEqual(routed.player, routeTarget);
assert.equal(routed.route.length, 0);

// Follow actual solved paths through all objectives and the gate.
g.restart();
g.wraiths = [];
for (const target of [...g.shards, g.maze.exit]) {
  for (const cell of findPath(g.maze, g.player, target)) {
    g.previousCell = g.player;
    g.player = { ...cell };
    g.steps++;
    g.arrive();
  }
}
assert.equal(g.collected, 3);
assert.equal(g.mode, 'complete');
const completedScore = g.score;
g.startOrNext();
assert.equal(g.depth, 2);
assert.equal(g.totalScore, completedScore);
g.time = 0.001;
g.update(0.05, null);
assert.equal(g.mode, 'lost');
g.startOrNext();
assert.equal(g.mode, 'playing');
assert.equal(g.depth, 2);

// Exercise every renderer branch with a strict, numeric canvas surface.
// This validates drawing API calls; it is not a substitute for a browser capture.
let drawCalls = 0;
const context = new Proxy({}, {
  get(target, key) {
    if (key === 'measureText') return value => ({ width: String(value).length * 7.5 });
    if (key === 'createLinearGradient' || key === 'createRadialGradient') {
      return () => ({ addColorStop() {} });
    }
    if (key in target) return target[key];
    return (...args) => {
      for (const arg of args) {
        if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `Non-finite argument to ${String(key)}`);
      }
      drawCalls++;
    };
  },
  set(target, key, value) {
    target[key] = value;
    return true;
  },
});
const canvas = { getContext: () => context };
for (const scene of ['cover', 'play', 'deep', 'win']) {
  const state = new GameState(scene === 'deep' ? 11 : 7, audio);
  applyScreenshotScene(state, scene);
  const renderer = new GameRenderer(canvas, state, audio);
  renderer.render();
  const snapshot = JSON.stringify({ time: state.time, player: state.player, steps: state.steps, elapsed: state.elapsed });
  state.update(1, null);
  assert.equal(snapshot, JSON.stringify({ time: state.time, player: state.player, steps: state.steps, elapsed: state.elapsed }));
  if (scene === 'cover') {
    assert.equal(state.depth, 2);
    assert.equal(state.collected, 2);
    assert.ok(state.atlasPercent() >= 55 && state.atlasPercent() <= 75);
    assert.ok(state.explored.has(cellKey(state.maze.exit.x, state.maze.exit.y)));
    const sx = (state.maze.exit.x + 0.5) * 34 - renderer.camera.x;
    const sy = (state.maze.exit.y + 0.5) * 34 - renderer.camera.y;
    assert.ok(sx >= 46 && sx < VIEW.w - 46 && sy >= 46 && sy < VIEW.h - 46, 'Gate and label must fit in cover viewport');
  }
  if (scene !== 'win') {
    for (const actor of [state.player, state.shards.find(s => !s.collected), ...state.wraiths]) {
      const x = (actor.x + 0.5) * TILE - renderer.camera.x;
      const y = (actor.y + 0.5) * TILE - renderer.camera.y;
      assert.ok(x >= 18 && x < VIEW.w - 18 && y >= 60 && y < VIEW.h - 55, `${scene}: actor must clear viewport labels`);
      assert.ok(state.explored.has(cellKey(actor.x, actor.y)));
    }
  }
  if (scene === 'deep') assert.equal(state.wraiths.length, 2);
  console.log(`Scene ${scene}: depth ${state.depth}, atlas ${state.atlasPercent()}%, ${state.collected}/3 shards`);
}
const overlays = new GameState(7, audio);
const renderer = new GameRenderer(canvas, overlays, audio);
for (const mode of ['title', 'paused', 'lost', 'complete']) {
  overlays.mode = mode;
  renderer.render();
}
console.log(`PASS: ${mazeCount} connected deterministic mazes; movement, tools, hit, pause, victory, next depth, loss, frozen scenes; ${drawCalls} canvas calls.`);

// Execute the actual entry loop with browser globals; readiness follows rendering.
const entry = readFileSync(new URL('../game/src/main.js', import.meta.url), 'utf8').replace(/^import .*;\n/gm, '');
for (const shot of ['', '?shot=cover', '?shot=play', '?shot=deep', '?shot=win']) {
  let frame, rendered = false;
  const window = {};
  runInNewContext(entry, {
    URLSearchParams, location: { search: shot }, window, performance,
    document: { getElementById: () => ({ focus() {} }) },
    seedNumber: () => 7, GameState, applyScreenshotScene,
    LanternAudio: class { play() {} }, GameInput: class {},
    GameRenderer: class { render() { assert.equal(window.__shotReady, undefined); rendered = true; } },
    requestAnimationFrame: callback => { frame = callback; },
  });
  assert.equal(window.__shotReady, undefined);
  frame(performance.now());
  assert.ok(rendered);
  assert.equal(window.__shotReady, shot ? true : undefined);
}
console.log('PASS: buffered turning, mapped click travel, flare retreat/protection, actor framing, and shot readiness after first render.');
