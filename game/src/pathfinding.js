import { DIRECTIONS, cellKey, sameCell } from './config.js';

export function isCorridor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height && maze.grid[y][x] === 0;
}
export function neighbors(maze, cell) {
  return DIRECTIONS.map(d => ({ x: cell.x + d.x, y: cell.y + d.y }))
    .filter(p => isCorridor(maze, p.x, p.y));
}
// Breadth-first search serves click routes, enemy pursuit, and generation validation.
export function distanceField(maze, origin, allowed = () => true) {
  const queue = [{ x: origin.x, y: origin.y }];
  const distances = new Map([[cellKey(origin.x, origin.y), 0]]);
  const parents = new Map();
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    const nextDistance = distances.get(cellKey(cell.x, cell.y)) + 1;
    for (const next of neighbors(maze, cell)) {
      const key = cellKey(next.x, next.y);
      if (distances.has(key) || !allowed(next)) continue;
      distances.set(key, nextDistance);
      parents.set(key, cell);
      queue.push(next);
    }
  }
  return { cells: queue, distances, parents };
}
export function findPath(maze, start, end, allowed) {
  if (sameCell(start, end)) return [];
  const { parents } = distanceField(maze, start, allowed);
  if (!parents.has(cellKey(end.x, end.y))) return [];
  const path = [];
  let cell = end;
  while (!sameCell(cell, start)) {
    path.push({ x: cell.x, y: cell.y });
    cell = parents.get(cellKey(cell.x, cell.y));
  }
  return path.reverse();
}
export function farthestCell(maze, start) {
  const field = distanceField(maze, start);
  return field.cells[field.cells.length - 1];
}
