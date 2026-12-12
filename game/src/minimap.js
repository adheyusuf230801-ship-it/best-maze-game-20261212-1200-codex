import { ATLAS, COLORS, cellKey, depthName } from './config.js';
import { coordinateNoise } from './random.js';
import { fillRect, line, text, trackedText, diamond, star, circle, keycap, lanternIcon } from './drawing.js';

export function drawAtlas(ctx, game, renderer) {
  const { x, y, w, h } = ATLAS;
  const paper = ctx.createLinearGradient(x, y, x + w, y + h);
  paper.addColorStop(0, '#e9dcba');
  paper.addColorStop(0.6, '#daceac');
  paper.addColorStop(1, '#c9b98f');
  fillRect(ctx, x, y, w, h, paper, 5);
  // Static paper flecks: authored canvas texture, deterministic in all modes.
  ctx.save();
  ctx.globalAlpha = 0.09;
  for (let i = 0; i < 350; i++) {
    const px = x + coordinateNoise(i, 1, 6) * w;
    const py = y + coordinateNoise(i, 2, 6) * h;
    fillRect(ctx, px, py, 1, 1, '#493c29');
  }
  ctx.restore();
  ctx.strokeStyle = '#9b8861';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  trackedText(ctx, 'THE LIVING ATLAS', x + 22, y + 32, 12, '#61523e', 1.8);
  text(ctx, `${game.atlasPercent()}% inscribed`, x + 22, y + 57, 21, COLORS.ink, '400', 'left', true);
  text(ctx, `FOLIO ${String(game.depth).padStart(2, '0')}`, x + w - 21, y + 55, 10, '#70634f', '700', 'right');
  drawMinimap(ctx, game, { x: x + 21, y: y + 77, w: w - 42, h: 237 });
  const progress = game.atlasPercent() / 100;
  fillRect(ctx, x + 22, y + 327, w - 44, 3, '#b9aa87');
  fillRect(ctx, x + 22, y + 327, (w - 44) * progress, 3, '#5b7164');
  drawLegend(ctx, x + 22, y + 350);
  line(ctx, x + 22, y + 367, x + w - 22, y + 367, '#af9e7d');
  trackedText(ctx, 'BREAK THE SEAL', x + 22, y + 389, 10, '#6a5a42', 1.7);
  for (let i = 0; i < 3; i++) {
    const sx = x + 35 + i * 34;
    if (i < game.collected) star(ctx, sx, y + 413, 10, '#9c6829');
    else diamond(ctx, sx, y + 413, 9, '#92836a', true);
  }
  text(ctx, `${game.collected} / 3 star-shards`, x + w - 22, y + 419, 14, COLORS.ink, '700', 'right');
  text(ctx, game.collected === 3 ? 'Return to the unsealed jade gate.' : 'Gather the stars. Find the jade gate.', x + 22, y + 441, 12, '#655b4c');
  line(ctx, x + 22, y + 456, x + w - 22, y + 456, '#af9e7d');
  drawTool(ctx, x + 22, y + 466, 'SPACE', 'Lantern flare', `${game.flares} left`, 0);
  drawTool(ctx, x + 22, y + 498, 'C', 'Chalk mark', `${game.chalkLeft} left`, 1);
  drawTool(ctx, x + 22, y + 530, 'T', 'Thread', game.threadVisible ? 'on' : 'off', 2);
}
function drawMinimap(ctx, game, box) {
  const maze = game.maze;
  fillRect(ctx, box.x, box.y, box.w, box.h, '#c7b993', 3);
  const tile = Math.min((box.w - 16) / maze.width, (box.h - 14) / maze.height);
  const ox = box.x + (box.w - maze.width * tile) / 2;
  const oy = box.y + (box.h - maze.height * tile) / 2;
  // Uncharted parchment remains blank. Faint ruling suggests the missing atlas.
  ctx.strokeStyle = '#bdad88';
  ctx.lineWidth = 0.5;
  for (let yy = 0; yy <= maze.height; yy += 2) {
    line(ctx, ox, oy + yy * tile, ox + maze.width * tile, oy + yy * tile, '#bdad88', 0.4);
  }
  for (let yy = 0; yy < maze.height; yy++) {
    for (let xx = 0; xx < maze.width; xx++) {
      if (!game.explored.has(cellKey(xx, yy))) continue;
      const corridor = maze.grid[yy][xx] === 0;
      fillRect(ctx, ox + xx * tile, oy + yy * tile, tile + 0.2, tile + 0.2,
        corridor ? '#f2e5bf' : '#484651');
    }
  }
  if (game.threadVisible) {
    ctx.beginPath();
    game.thread.forEach((p, i) => {
      const px = ox + (p.x + 0.5) * tile;
      const py = oy + (p.y + 0.5) * tile;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = '#b98b50';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  for (const shard of game.shards) {
    if (shard.collected || !game.explored.has(cellKey(shard.x, shard.y))) continue;
    diamond(ctx, ox + (shard.x + 0.5) * tile, oy + (shard.y + 0.5) * tile, 4, '#b27626');
  }
  if (game.explored.has(cellKey(maze.exit.x, maze.exit.y))) {
    const ex = ox + (maze.exit.x + 0.5) * tile;
    const ey = oy + (maze.exit.y + 0.5) * tile;
    fillRect(ctx, ex - 4, ey - 4, 8, 8, '#387c70');
    fillRect(ctx, ex - 1.5, ey - 2.5, 3, 5, '#c6f8db');
  }
  for (const key of game.chalk) {
    const [cx, cy] = key.split(',').map(Number);
    circle(ctx, ox + (cx + 0.5) * tile, oy + (cy + 0.5) * tile, 1.8, '#fdf6df');
  }
  const player = game.visiblePosition();
  const px = ox + (player.x + 0.5) * tile;
  const py = oy + (player.y + 0.5) * tile;
  circle(ctx, px, py, 5.5, '#64543c');
  circle(ctx, px, py, 3.4, '#ffdb7c');
  circle(ctx, px - 0.7, py - 0.7, 1.4, '#fff8dc');
  // Small compass rose makes the atlas feel like an actual explorer's object.
  const cx = box.x + box.w - 13;
  const cy = box.y + 15;
  text(ctx, 'N', cx, cy - 3, 8, '#7a6a4e', '700', 'center');
  diamond(ctx, cx, cy + 6, 6, '#857354');
}
function drawLegend(ctx, x, y) {
  circle(ctx, x + 4, y - 4, 3.5, '#b38230');
  text(ctx, 'you', x + 14, y, 10, '#655b4c');
  diamond(ctx, x + 71, y - 4, 4, '#a96b20');
  text(ctx, 'shard', x + 81, y, 10, '#655b4c');
  fillRect(ctx, x + 139, y - 9, 7, 9, '#387c70');
  text(ctx, 'gate', x + 154, y, 10, '#655b4c');
  text(ctx, '×', x + 205, y, 15, '#786b54');
  text(ctx, 'chalk', x + 219, y, 10, '#655b4c');
}
function drawTool(ctx, x, y, key, label, count, icon) {
  keycap(ctx, key, x, y, key.length > 1 ? 49 : 28, true);
  const tx = x + 61;
  text(ctx, label, tx, y + 17, 14, COLORS.ink, '700');
  text(ctx, count, x + 254, y + 17, 12, '#766347', '400', 'right');
}
