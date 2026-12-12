import { DIRECTIONS, cellKey, distance } from './config.js';
import { createRandom, shuffled } from './random.js';
import { distanceField, farthestCell, neighbors } from './pathfinding.js';

// Iterative recursive-backtracker with a few carefully opened loops.
// Odd coordinates are rooms; connecting even coordinates are corridors.
export function generateMaze(seed, depth) {
  const width = Math.min(43, 21 + depth * 4);
  const height = Math.min(31, 17 + depth * 2);
  const random = createRandom(seed + 4 + depth * 7919);
  const grid = Array.from({ length: height }, () => Array(width).fill(1));
  const start = { x: 1, y: height - 2 };
  const stack = [start];
  grid[start.y][start.x] = 0;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const direction = shuffled(DIRECTIONS, random).find(d => {
      const x = current.x + d.x * 2;
      const y = current.y + d.y * 2;
      return x > 0 && y > 0 && x < width - 1 && y < height - 1 && grid[y][x] === 1;
    });
    if (!direction) {
      stack.pop();
      continue;
    }
    const next = { x: current.x + direction.x * 2, y: current.y + direction.y * 2 };
    grid[current.y + direction.y][current.x + direction.x] = 0;
    grid[next.y][next.x] = 0;
    stack.push(next);
  }
  const maze = { width, height, grid, start, seed, depth };
  // Loops let a flare or remembered passage create a useful escape route.
  let loops = 0;
  for (const y of shuffled(Array.from({ length: height - 4 }, (_, i) => i + 2), random)) {
    for (const x of shuffled(Array.from({ length: width - 4 }, (_, i) => i + 2), random)) {
      if (!grid[y][x] || (x % 2 === 0 && y % 2 === 0)) continue;
      const horizontal = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
      const vertical = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
      if ((horizontal || vertical) && random() < 0.11 && loops < depth + 3) {
        grid[y][x] = 0;
        loops++;
      }
    }
  }
  maze.exit = farthestCell(maze, start);
  const field = distanceField(maze, start);
  maze.corridors = field.cells;
  maze.junctions = field.cells.filter(p => neighbors(maze, p).length >= 3);
  maze.shardCells = chooseShardCells(maze, field, random);
  return maze;
}
function chooseShardCells(maze, field, random) {
  const chosen = [];
  const candidates = shuffled(field.cells.filter(p => p.x % 2 && p.y % 2), random);
  for (let i = 0; i < 3; i++) {
    let best;
    let bestValue = -Infinity;
    for (const cell of candidates) {
      if (chosen.some(p => p.x === cell.x && p.y === cell.y)) continue;
      if (distance(cell, maze.exit) < 3 || distance(cell, maze.start) < 4) continue;
      const graphDistance = field.distances.get(cellKey(cell.x, cell.y));
      const spacing = Math.min(...[maze.start, ...chosen].map(p => distance(cell, p)));
      const value = spacing * 3 + Math.min(graphDistance, 35) * 0.14;
      if (value > bestValue) {
        best = cell;
        bestValue = value;
      }
    }
    chosen.push({ ...best, collected: false });
  }
  return chosen;
}
