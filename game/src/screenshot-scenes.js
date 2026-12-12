import { cellKey, sameCell } from './config.js';
import { findPath, neighbors, distanceField } from './pathfinding.js';

// Curated deterministic exploration with nearby actors staged for legibility;
// all scenes use the normal drawing path and generated corridor geometry.
// Every revealed cell is obtained by the normal revealAround operation, and every
// replay step follows a solved connected path through the generated maze.
function walkReplay(game, path, stopAfter = path.length) {
  for (const cell of path.slice(0, stopAfter)) {
    game.previousCell = { ...game.player };
    game.player = { ...cell };
    game.steps++;
    game.recordVisit(cell);
    game.revealAround(cell, 6);
    for (const shard of game.shards) {
      if (sameCell(shard, cell)) shard.collected = true;
    }
    if (neighbors(game.maze, cell).length >= 3 && game.chalk.size < 4) {
      game.chalk.add(cellKey(cell.x, cell.y));
    }
  }
  game.collected = game.shards.filter(s => s.collected).length;
}
function routeThroughObjectives(game, includeExit = false) {
  const route = [];
  let cursor = game.player;
  for (const target of [...game.shards, ...(includeExit ? [game.maze.exit] : [])]) {
    const leg = findPath(game.maze, cursor, target);
    route.push(...leg);
    cursor = target;
  }
  return route;
}
export function applyScreenshotScene(game, scene) {
  const depth = scene === 'deep' ? 4 : scene === 'play' ? 1 : 2;
  game.loadDepth(depth);
  game.mode = 'playing';
  if (scene === 'win') {
    walkReplay(game, routeThroughObjectives(game, true));
    game.time = 83;
    game.steps = 248;
    game.completeDepth();
  } else if (scene === 'play') {
    const path = findPath(game.maze, game.player, game.shards[0]);
    walkReplay(game, path, Math.min(19, Math.floor(path.length * 0.5)));
    game.route = path.slice(Math.min(19, Math.floor(path.length * 0.5)), Math.min(19, Math.floor(path.length * 0.5)) + 10);
    game.route.forEach(p => game.revealAround(p, 2));
    game.time = 167;
    game.steps = 38;
    game.toast = 'Click a mapped corridor to chart your route.';
  } else {
    // Travel to two shards, then approach the exit along actual corridors.
    for (const shard of game.shards.slice(0, 2)) {
      walkReplay(game, findPath(game.maze, game.player, shard));
    }
    const toExit = findPath(game.maze, game.player, game.maze.exit);
    walkReplay(game, toExit, Math.max(0, toExit.length - 6));
    // Keep exactly two carried shards; stage the last nearby below.
    game.shards.forEach((s, i) => { s.collected = i < 2; });
    game.collected = 2;
    // A flare near the gate gives this replay a useful overview of the seal.
    game.revealAround(game.player, 25);
    game.revealAround(game.maze.exit, 5);
    // Inscribe connected exploratory walks until about 60% of corridors are known.
    const field = distanceField(game.maze, game.maze.start);
    for (const cell of field.cells) {
      if (game.atlasPercent() >= (scene === 'deep' ? 67 : 62)) break;
      game.revealAround(cell, 3);
    }
    game.route = toExit.slice(Math.max(0, toExit.length - 6));
    const nearby = distanceField(game.maze, game.player).cells;
    game.wraiths.forEach((w, i) => {
      const cell = nearby[Math.min(nearby.length - 1, 5 + i * 5)];
      Object.assign(w, cell, { from: { ...cell }, progress: 1 });
      game.revealAround(cell, 2);
    });
    game.time = scene === 'deep' ? 57 : 83;
    game.steps = scene === 'deep' ? 326 : 184;
    game.flares = scene === 'deep' ? 1 : 2;
    game.toast = scene === 'deep' ? 'The archive grows. Your thread remembers.' : 'One shard remains. The jade gate is close.';
    game.emitParticles(game.player, 12, '#ffd081');
    // Advance the burst analytically to its attractive mid-flight phase.
    for (const p of game.particles) {
      p.x += p.vx * 0.3;
      p.y += p.vy * 0.3;
      p.life -= 0.3;
    }
  }
  if (scene !== 'win') {
    const nearby = distanceField(game.maze, game.player);
    const occupied = new Set([cellKey(game.player.x, game.player.y), cellKey(game.maze.exit.x, game.maze.exit.y)]);
    // Stay within the lantern's visible neighborhood, away from the top plates
    // and bottom toast, even when the camera is clamped to a maze boundary.
    const candidates = nearby.cells.filter(p => {
      const steps = nearby.distances.get(cellKey(p.x, p.y));
      return steps >= 5 && Math.abs(p.x - game.player.x) <= 6 && Math.abs(p.y - game.player.y) <= 4;
    });
    const takeCell = () => {
      const cell = candidates.find(p => !occupied.has(cellKey(p.x, p.y)));
      if (cell) occupied.add(cellKey(cell.x, cell.y));
      return cell;
    };
    const shard = game.shards.find(s => !s.collected);
    const cell = takeCell();
    if (shard && cell) {
      Object.assign(shard, cell);
      game.revealAround(cell, 3);
    }
    for (const wraith of game.wraiths) {
      const cell = takeCell();
      if (!cell) break;
      Object.assign(wraith, cell, { from: { ...cell }, progress: 1 });
      game.revealAround(cell, 2);
    }
  }
  game.chalkLeft = 8 - game.chalk.size;
  game.elapsed = 12.4;
  game.toastLife = 100;
  game.updateScore();
  if (scene === 'win') game.score += Math.ceil(game.time) * 15 + depth * 500;
  game.frozen = true;
}
