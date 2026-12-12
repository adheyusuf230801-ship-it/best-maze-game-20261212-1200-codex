import { WIDTH, HEIGHT, TILE, VIEW, COLORS, cellKey, distance, formatTime, depthName } from './config.js';
import { coordinateNoise } from './random.js';
import { drawAtlas } from './minimap.js';
import { fillRect, roundedRect, line, circle, text, trackedText, diamond, star,
  glow, cornerOrnaments, keycap, lanternIcon } from './drawing.js';

export class GameRenderer {
  constructor(canvas, game, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.audio = audio;
    this.camera = { x: 0, y: 0 };
    this.buttons = [];
    this.hover = null;
  }
  updateCamera() {
    const p = this.game.visiblePosition();
    const maze = this.game.maze;
    const worldW = maze.width * TILE;
    const worldH = maze.height * TILE;
    const cx = (p.x + 0.5) * TILE - VIEW.w / 2;
    const cy = (p.y + 0.5) * TILE - VIEW.h / 2;
    this.camera.x = worldW < VIEW.w ? (worldW - VIEW.w) / 2 : Math.max(0, Math.min(worldW - VIEW.w, cx));
    this.camera.y = worldH < VIEW.h ? (worldH - VIEW.h) / 2 : Math.max(0, Math.min(worldH - VIEW.h, cy));
  }
  screenToCell(point) {
    if (point.x < VIEW.x || point.x > VIEW.x + VIEW.w || point.y < VIEW.y || point.y > VIEW.y + VIEW.h) return null;
    return {
      x: Math.floor((point.x - VIEW.x + this.camera.x) / TILE),
      y: Math.floor((point.y - VIEW.y + this.camera.y) / TILE),
    };
  }
  render() {
    const ctx = this.ctx;
    const game = this.game;
    this.buttons = [];
    this.updateCamera();
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    fillRect(ctx, 0, 0, WIDTH, HEIGHT, COLORS.bg);
    this.drawBackground();
    this.drawHeader();
    this.drawHUD();
    this.drawMaze();
    drawAtlas(ctx, game, this);
    this.drawViewportFrame();
    this.drawFooter();
    if (game.mode !== 'playing') this.drawOverlay();
  }
  drawBackground() {
    const ctx = this.ctx;
    const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    gradient.addColorStop(0, '#1d2030');
    gradient.addColorStop(0.5, '#111522');
    gradient.addColorStop(1, '#1a1d2b');
    fillRect(ctx, 0, 0, WIDTH, HEIGHT, gradient);
    for (let i = 0; i < 85; i++) {
      const x = coordinateNoise(i, 1, 91) * WIDTH;
      const y = coordinateNoise(i, 2, 91) * HEIGHT;
      circle(ctx, x, y, 0.65, '#4b4545');
    }
    line(ctx, 28, 78, 1252, 78, '#4f463c');
    diamond(ctx, 640, 78, 4, COLORS.gold);
  }
  drawHeader() {
    const ctx = this.ctx;
    lanternIcon(ctx, 46, 39, 1.1);
    text(ctx, 'LANTERN ATLAS', 72, 45, 29, COLORS.cream, '400', 'left', true);
    trackedText(ctx, 'THE INKBOUND MAZE', 371, 43, 10, COLORS.gold, 2.3);
    text(ctx, `CHAPTER ${String(this.game.depth).padStart(2, '0')}`, 1249, 27, 10, COLORS.gold, '700', 'right');
    text(ctx, depthName(this.game.depth), 1249, 51, 21, COLORS.cream, '400', 'right', true);
  }
  drawHUD() {
    const ctx = this.ctx;
    const game = this.game;
    const fields = [
      { x: 28, w: 204, label: 'TIME', value: formatTime(game.time), color: game.time < 35 ? COLORS.red : COLORS.amber },
      { x: 248, w: 162, label: 'STEPS', value: String(game.steps).padStart(3, '0') },
      { x: 426, w: 200, label: 'SHARDS', value: `${game.collected} / 3`, color: COLORS.amber },
      { x: 642, w: 162, label: 'DEPTH', value: String(game.depth).padStart(2, '0') },
      { x: 820, w: 220, label: 'SCORE', value: String(game.totalScore + game.score).padStart(5, '0') },
    ];
    for (const field of fields) {
      fillRect(ctx, field.x, 89, field.w, 48, '#202333', 5);
      trackedText(ctx, field.label, field.x + 13, 105, 12, '#c9c1b5', 1.1);
      text(ctx, field.value, field.x + 13, 131, 28, field.color ?? COLORS.cream, '700');
      if (field.label === 'SHARDS') {
        for (let i = 0; i < 3; i++) diamond(ctx, field.x + 128 + i * 21, 119, 7,
          i < game.collected ? COLORS.amber : '#666071', i >= game.collected);
      }
      if (field.label === 'TIME') {
        const fraction = game.time / game.timeLimit;
        fillRect(ctx, field.x + 112, 117, 78, 4, '#3c3840', 2);
        fillRect(ctx, field.x + 112, 117, 78 * fraction, 4, field.color, 2);
        text(ctx, 'TIDE', field.x + 112, 108, 11, COLORS.muted, '700');
      }
    }
    this.smallButton(1056, 89, 93, 48, game.mode === 'paused' ? 'RESUME' : 'PAUSE', 'P', () => game.pause());
    this.smallButton(1159, 89, 93, 48, this.audio.muted ? 'MUTED' : 'SOUND', 'M', () => this.audio.toggle());
  }
  smallButton(x, y, w, h, label, key, action) {
    const ctx = this.ctx;
    const hovered = this.hover && this.hover.x >= x && this.hover.x < x + w && this.hover.y >= y && this.hover.y < y + h;
    fillRect(ctx, x, y, w, h, hovered ? '#373646' : '#202333', 5);
    text(ctx, key, x + w / 2, y + 19, 13, COLORS.gold, '700', 'center');
    trackedText(ctx, label, x + 12, y + 37, 9, COLORS.muted, 1);
    this.buttons.push({ x, y, w, h, action });
  }
  drawMaze() {
    const ctx = this.ctx;
    const game = this.game;
    const maze = game.maze;
    ctx.save();
    roundedRect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, 5);
    ctx.clip();
    fillRect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, '#080d18');
    let shakeX = 0;
    let shakeY = 0;
    if (game.shake > 0) {
      shakeX = Math.sin(game.elapsed * 90) * 7 * game.shake;
      shakeY = Math.cos(game.elapsed * 73) * 7 * game.shake;
    }
    ctx.translate(VIEW.x - this.camera.x + shakeX, VIEW.y - this.camera.y + shakeY);
    const player = game.visiblePosition();
    const firstX = Math.max(0, Math.floor(this.camera.x / TILE));
    const firstY = Math.max(0, Math.floor(this.camera.y / TILE));
    const lastX = Math.min(maze.width, Math.ceil((this.camera.x + VIEW.w) / TILE));
    const lastY = Math.min(maze.height, Math.ceil((this.camera.y + VIEW.h) / TILE));
    for (let y = firstY; y < lastY; y++) {
      for (let x = firstX; x < lastX; x++) {
        const known = game.explored.has(cellKey(x, y));
        const proximity = distance(player, { x, y });
        const lit = proximity < (game.flareLife ? 12 : 6.8);
        if (maze.grid[y][x]) this.drawWall(x, y, known, lit);
        else this.drawFloor(x, y, known, lit);
      }
    }
    this.drawThread();
    this.drawRoute();
    this.drawChalk();
    this.drawEntrance();
    this.drawExit();
    this.drawShards();
    this.drawWraiths();
    // A warm pool of light is painted over the stone, under the keeper.
    const px = (player.x + 0.5) * TILE;
    const py = (player.y + 0.5) * TILE;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(ctx, px, py, game.flareLife ? 270 : 160, 'rgba(248,180,77,0.19)');
    glow(ctx, px, py, 52, 'rgba(255,206,113,0.17)');
    ctx.restore();
    this.drawPlayer(px, py);
    this.drawParticles();
    this.drawFlare(px, py);
    this.drawHoverCell();
    ctx.restore();
  }
  drawFloor(x, y, known, lit) {
    const ctx = this.ctx;
    const px = x * TILE;
    const py = y * TILE;
    const noise = coordinateNoise(x, y, this.game.seed);
    let color = '#111722';
    if (known) color = lit ? (noise > 0.5 ? '#41434a' : '#3b3d46') : '#2b303b';
    fillRect(ctx, px, py, TILE, TILE, color);
    if (!known) return;
    line(ctx, px + 1, py + TILE - 1, px + TILE - 1, py + TILE - 1, lit ? '#4a4950' : '#333744', 0.6);
    line(ctx, px + TILE - 1, py + 1, px + TILE - 1, py + TILE - 1, '#242b37', 0.8);
    if (noise > 0.72) {
      line(ctx, px + 8, py + 12, px + 13, py + 15, '#55504b', 0.6);
      line(ctx, px + 13, py + 15, px + 15, py + 22, '#55504b', 0.6);
    }
    if (this.game.visited.has(cellKey(x, y))) circle(ctx, px + 9, py + 8, 0.7, '#74624b');
  }
  drawWall(x, y, known, lit) {
    const ctx = this.ctx;
    const maze = this.game.maze;
    const px = x * TILE;
    const py = y * TILE;
    const noise = coordinateNoise(x, y, this.game.seed);
    fillRect(ctx, px, py, TILE, TILE, known ? '#161c2e' : '#0e1422');
    const face = known ? (lit ? '#242b43' : '#1c2439') : '#131b2b';
    fillRect(ctx, px + 2, py + 2, TILE - 4, TILE - 5, face, 2);
    if (known) {
      line(ctx, px + 3, py + 3, px + TILE - 4, py + 3, lit ? '#5d5554' : '#3e4050', 0.8);
      if (noise > 0.65) {
        line(ctx, px + 9, py + 11, px + 16, py + 11, '#333b53', 0.7);
        line(ctx, px + 13, py + 11, px + 13, py + 18, '#333b53', 0.7);
      }
    }
    // Gilt edges only border corridors; this preserves a crisp maze silhouette.
    const edge = known ? (lit ? '#a18a59' : '#5a5650') : '#272e3a';
    if (y > 0 && maze.grid[y - 1][x] === 0) line(ctx, px + 2, py + 1.5, px + TILE - 2, py + 1.5, edge);
    if (y < maze.height - 1 && maze.grid[y + 1][x] === 0) {
      fillRect(ctx, px, py + TILE - 4, TILE, 4, '#0b1020');
      line(ctx, px + 2, py + TILE - 4, px + TILE - 2, py + TILE - 4, edge);
    }
    if (x > 0 && maze.grid[y][x - 1] === 0) line(ctx, px + 1.5, py + 2, px + 1.5, py + TILE - 3, edge);
    if (x < maze.width - 1 && maze.grid[y][x + 1] === 0) line(ctx, px + TILE - 1.5, py + 2, px + TILE - 1.5, py + TILE - 3, edge);
  }
  drawThread() {
    const game = this.game;
    const ctx = this.ctx;
    if (!game.threadVisible || !game.thread.length) return;
    ctx.save();
    ctx.beginPath();
    game.thread.forEach((p, i) => {
      const x = (p.x + 0.5) * TILE;
      const y = (p.y + 0.5) * TILE;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    const p = game.visiblePosition();
    ctx.lineTo((p.x + 0.5) * TILE, (p.y + 0.5) * TILE);
    ctx.strokeStyle = '#b9915d';
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.52;
    ctx.setLineDash([3, 5]);
    ctx.stroke();
    ctx.restore();
  }
  drawRoute() {
    const ctx = this.ctx;
    this.game.route.forEach((p, i) => {
      const x = (p.x + 0.5) * TILE;
      const y = (p.y + 0.5) * TILE;
      circle(ctx, x, y, i === this.game.route.length - 1 ? 5 : 2.8, '#8be0cd');
      if (i === this.game.route.length - 1) {
        ctx.strokeStyle = '#75cbbb';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
  drawChalk() {
    const ctx = this.ctx;
    for (const key of this.game.chalk) {
      const [x, y] = key.split(',').map(Number);
      const px = (x + 0.5) * TILE;
      const py = (y + 0.5) * TILE;
      line(ctx, px - 6, py - 6, px + 5, py + 5, '#dfdac8', 2);
      line(ctx, px + 6, py - 5, px - 5, py + 6, '#dfdac8', 2);
      line(ctx, px - 3, py - 8, px + 7, py + 3, '#aaa99f', 0.6);
    }
  }
  drawEntrance() {
    const p = this.game.maze.start;
    const ctx = this.ctx;
    const x = (p.x + 0.5) * TILE;
    const y = (p.y + 0.5) * TILE;
    if (!this.game.explored.has(cellKey(p.x, p.y))) return;
    ctx.strokeStyle = '#827454';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.stroke();
    star(ctx, x, y, 7, '#827454');
  }
  drawExit() {
    const game = this.game;
    const ctx = this.ctx;
    const exit = game.maze.exit;
    if (!game.explored.has(cellKey(exit.x, exit.y))) return;
    const x = (exit.x + 0.5) * TILE;
    const y = (exit.y + 0.5) * TILE;
    const pulse = 0.85 + Math.sin(game.elapsed * 2) * 0.15;
    glow(ctx, x, y, 63, `rgba(70,224,196,${0.28 * pulse})`);
    fillRect(ctx, x - 14, y - 16, 28, 32, '#265a58', 4);
    fillRect(ctx, x - 10, y - 12, 20, 27, '#102f34', 4);
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 13);
    ctx.lineTo(x - 10, y - 4);
    ctx.arc(x, y - 4, 10, Math.PI, 0);
    ctx.lineTo(x + 10, y + 13);
    ctx.strokeStyle = '#83ead5';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (game.collected < 3) {
      for (let i = 0; i < 3; i++) diamond(ctx, x - 6 + i * 6, y + 1, 3,
        i < game.collected ? COLORS.amber : '#496c6a', i >= game.collected);
    } else {
      glow(ctx, x, y + 1, 20, 'rgba(112,255,218,0.65)');
      star(ctx, x, y, 7, '#beffdf');
    }
    // A label plate avoids depending on a tiny icon to communicate the goal.
    fillRect(ctx, x - 46, y - 46, 92, 22, '#11302f', 3);
    text(ctx, 'EXIT GATE', x, y - 31, 13, '#b5ffeb', '700', 'center');
    line(ctx, x, y - 24, x, y - 17, '#70c5b4');
  }
  drawShards() {
    const ctx = this.ctx;
    const game = this.game;
    for (const shard of game.shards) {
      if (shard.collected || !game.explored.has(cellKey(shard.x, shard.y))) continue;
      const x = (shard.x + 0.5) * TILE;
      const y = (shard.y + 0.5) * TILE;
      const bob = Math.sin(game.elapsed * 2.4 + shard.x) * 2;
      glow(ctx, x, y, 40, 'rgba(249,179,65,0.3)');
      star(ctx, x, y + bob, 12, '#ffcb70');
      star(ctx, x, y + bob, 5, '#fff2c1');
      circle(ctx, x - 12, y - 9, 1.2, '#ffda8e');
      circle(ctx, x + 10, y + 8, 0.8, '#ffda8e');
    }
  }
  drawWraiths() {
    const ctx = this.ctx;
    const game = this.game;
    for (const wraith of game.wraiths) {
      if (!game.explored.has(cellKey(wraith.x, wraith.y)) || distance(game.player, wraith) > 12) continue;
      const t = wraith.progress;
      const x = (wraith.from.x + (wraith.x - wraith.from.x) * t + 0.5) * TILE;
      const y = (wraith.from.y + (wraith.y - wraith.from.y) * t + 0.5) * TILE;
      const wave = Math.sin(game.elapsed * 3 + wraith.x) * 2;
      glow(ctx, x, y, 42, 'rgba(164,108,207,0.21)');
      ctx.beginPath();
      ctx.moveTo(x - 12, y + 11);
      ctx.bezierCurveTo(x - 16, y - 15, x - 3, y - 24 + wave, x + 9, y - 10);
      ctx.bezierCurveTo(x + 14, y - 3, x + 8, y + 7, x + 16, y + 15);
      ctx.lineTo(x + 4, y + 10);
      ctx.lineTo(x - 2, y + 16);
      ctx.lineTo(x - 6, y + 9);
      ctx.closePath();
      ctx.fillStyle = '#322339';
      ctx.fill();
      ctx.strokeStyle = '#9271ab';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      glow(ctx, x - 4, y - 4, 7, 'rgba(227,179,255,0.4)');
      circle(ctx, x - 4, y - 5, 2, '#ecd5ff');
      circle(ctx, x + 3, y - 5, 2, '#ecd5ff');
      line(ctx, x - 4, y + 2, x + 2, y + 3, '#855d99', 1);
    }
  }
  drawPlayer(x, y) {
    const ctx = this.ctx;
    const game = this.game;
    if (game.invulnerable > 0 && Math.floor(game.elapsed * 12) % 2) ctx.globalAlpha = 0.5;
    let bx = 0;
    let by = 0;
    if (game.bump && game.bump.life > 0) {
      bx = game.bump.x * Math.sin(game.bump.life * 25) * 3;
      by = game.bump.y * Math.sin(game.bump.life * 25) * 3;
    }
    ctx.save();
    ctx.translate(x + bx, y + by);
    ctx.save();
    ctx.scale(1, 0.5);
    circle(ctx, 0, 15, 12, '#171b24');
    ctx.restore();
    // Keeper silhouette: indigo traveling coat, gilt hood, small held lantern.
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(-11, 12);
    ctx.quadraticCurveTo(0, 16, 10, 11);
    ctx.lineTo(7, -3);
    ctx.closePath();
    ctx.fillStyle = '#adb3aa';
    ctx.fill();
    ctx.strokeStyle = '#efd8a2';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    line(ctx, -1, 1, -2, 13, '#546174', 2.4);
    circle(ctx, 0, -6, 9, '#cca86c');
    circle(ctx, 0, -5, 6.2, '#353848');
    line(ctx, -3, -6, 3, -6, '#f2ddae', 1.5);
    line(ctx, 7, 2, 13, 4, '#e8d7b1', 2.5);
    glow(ctx, 13, 5, 23, 'rgba(255,199,84,0.6)');
    lanternIcon(ctx, 14, 4, 0.47, '#ffe2a0');
    circle(ctx, 14, 5, 2, '#fff6ce');
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  drawParticles() {
    const ctx = this.ctx;
    for (const p of this.game.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      const x = (p.x + 0.5) * TILE;
      const y = (p.y + 0.5) * TILE;
      star(ctx, x, y, 2.5, p.color);
    }
    ctx.globalAlpha = 1;
  }
  drawFlare(x, y) {
    const ctx = this.ctx;
    const life = this.game.flareLife;
    if (!life) return;
    const t = 1 - life / 2.1;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.6;
    ctx.strokeStyle = '#ffdf9f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 20 + t * 340, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawHoverCell() {
    if (!this.hover || this.game.mode !== 'playing') return;
    const cell = this.screenToCell(this.hover);
    if (!cell || !this.game.explored.has(cellKey(cell.x, cell.y))) return;
    if (this.game.maze.grid[cell.y]?.[cell.x] !== 0) return;
    this.ctx.strokeStyle = '#b8d6bd';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(cell.x * TILE + 4, cell.y * TILE + 4, TILE - 8, TILE - 8);
  }
  drawViewportFrame() {
    const ctx = this.ctx;
    roundedRect(ctx, VIEW.x - 0.5, VIEW.y - 0.5, VIEW.w + 1, VIEW.h + 1, 5);
    ctx.strokeStyle = '#62533f';
    ctx.lineWidth = 1;
    ctx.stroke();
    cornerOrnaments(ctx, VIEW.x - 3, VIEW.y - 3, VIEW.w + 6, VIEW.h + 6, '#b39862');
    // Camera and environment labels have their own dark plates inside the view.
    fillRect(ctx, VIEW.x + 15, VIEW.y + 15, 218, 27, '#141b29e8', 4);
    trackedText(ctx, 'LANTERN-KEEPER’S VIEW', VIEW.x + 26, VIEW.y + 33, 10, '#b8aa90', 1.2);
    const wraiths = this.game.wraiths.length;
    fillRect(ctx, VIEW.x + VIEW.w - 181, VIEW.y + 15, 166, 27, '#191b2be8', 4);
    circle(ctx, VIEW.x + VIEW.w - 165, VIEW.y + 28, 3, '#bc9cd9');
    text(ctx, `${wraiths} INK WRAITH${wraiths > 1 ? 'S' : ''} ROAMING`, VIEW.x + VIEW.w - 154, VIEW.y + 32, 9, '#b6a3c6', '700');
    if (this.game.toastLife > 0 && this.game.mode === 'playing') {
      const message = this.game.toast;
      ctx.font = '14px "Trebuchet MS", system-ui, sans-serif';
      const width = Math.min(810, ctx.measureText(message).width + 38);
      fillRect(ctx, VIEW.x + (VIEW.w - width) / 2, VIEW.y + VIEW.h - 45, width, 29, '#141a27ee', 5);
      text(ctx, message, VIEW.x + VIEW.w / 2, VIEW.y + VIEW.h - 25, 14, '#e5d5b0', '400', 'center');
    }
  }
  drawFooter() {
    const ctx = this.ctx;
    const y = 751;
    keycap(ctx, '↑↓←→', 29, y, 66);
    text(ctx, '/ WASD', 103, y + 17, 12, COLORS.muted);
    text(ctx, 'move', 164, y + 17, 12, COLORS.cream);
    line(ctx, 214, y + 5, 214, y + 21, '#464354');
    text(ctx, 'CLICK', 234, y + 17, 11, COLORS.gold, '700');
    text(ctx, 'chart a route', 283, y + 17, 12, COLORS.cream);
    keycap(ctx, 'SPACE', 402, y, 54);
    text(ctx, 'flare', 465, y + 17, 12, COLORS.cream);
    keycap(ctx, 'C', 521, y);
    text(ctx, 'chalk', 560, y + 17, 12, COLORS.cream);
    keycap(ctx, 'R', 622, y);
    text(ctx, 'restart', 661, y + 17, 12, COLORS.cream);
    text(ctx, 'MAP THE UNKNOWN. KEEP THE LIGHT.', 1250, y + 16, 10, '#a0937c', '600', 'right');
    // Progress represents the current chapter rather than a finite campaign.
    for (let i = 0; i < 5; i++) {
      const xx = 802 + i * 19;
      diamond(ctx, xx, y + 12, 4, i < this.game.depth ? COLORS.gold : '#4b4650', i >= this.game.depth);
    }
  }
  drawOverlay() {
    const mode = this.game.mode;
    if (mode === 'title') this.drawTitleOverlay();
    else if (mode === 'complete') this.drawCompleteOverlay();
    else if (mode === 'paused') this.drawPauseOverlay();
    else if (mode === 'lost') this.drawLostOverlay();
  }
  overlayCard(x, y, w, h) {
    const ctx = this.ctx;
    fillRect(ctx, VIEW.x, VIEW.y, VIEW.w, VIEW.h, this.game.mode === 'complete' ? '#080e1833' : '#080e18a6', 5);
    ctx.save();
    ctx.shadowColor = '#00000088';
    ctx.shadowBlur = 35;
    fillRect(ctx, x, y, w, h, '#1d2231', 9);
    ctx.restore();
    roundedRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 9);
    ctx.strokeStyle = '#8c7856';
    ctx.lineWidth = 1;
    ctx.stroke();
    cornerOrnaments(ctx, x + 10, y + 10, w - 20, h - 20, '#b69966');
  }
  actionButton(label, x, y, w, action) {
    const ctx = this.ctx;
    const h = 47;
    const hover = this.hover && this.hover.x >= x && this.hover.x <= x + w && this.hover.y >= y && this.hover.y <= y + h;
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    gradient.addColorStop(0, hover ? '#f1d59a' : '#dbc08a');
    gradient.addColorStop(1, hover ? '#d5b474' : '#bd9b61');
    fillRect(ctx, x, y, w, h, gradient, 5);
    text(ctx, label, x + w / 2, y + 29, 15, '#292732', '700', 'center');
    this.buttons.push({ x, y, w, h, action });
  }
  drawTitleOverlay() {
    const ctx = this.ctx;
    const x = 154;
    const y = 211;
    const w = 650;
    this.overlayCard(x, y, w, 449);
    glow(ctx, 479, 273, 78, 'rgba(218,169,77,0.14)');
    lanternIcon(ctx, 479, 260, 1.7);
    trackedText(ctx, 'A CARTOGRAPHER’S DESCENT', 340, 305, 10, COLORS.gold, 1.8);
    text(ctx, 'Lantern Atlas', 479, 359, 50, COLORS.cream, '400', 'center', true);
    trackedText(ctx, 'THE INKBOUND MAZE', 363, 388, 13, COLORS.gold, 3);
    text(ctx, 'The archive is alive. Its darkness is rising.', 479, 430, 18, '#bfb9b2', '400', 'center', true);
    text(ctx, 'Gather three star-shards to unseal the jade gate.', 479, 460, 16, COLORS.cream, '400', 'center');
    text(ctx, 'Explore. Mark your turns. Outwit the ink that follows.', 479, 486, 16, COLORS.cream, '400', 'center');
    line(ctx, 246, 510, 712, 510, '#514b46');
    this.actionButton('LIGHT THE LANTERN   ↵', 321, 533, 316, () => this.game.startOrNext());
    text(ctx, 'WASD / arrows to move · click mapped paths to travel', 479, 609, 13, COLORS.muted, '400', 'center');
    text(ctx, 'Space: flare     C: chalk     T: thread', 479, 632, 13, COLORS.muted, '400', 'center');
  }
  drawCompleteOverlay() {
    const ctx = this.ctx;
    const game = this.game;
    const x = 192;
    const y = 223;
    const w = 574;
    this.overlayCard(x, y, w, 429);
    glow(ctx, 479, 274, 100, 'rgba(80,214,182,0.16)');
    for (let i = 0; i < 3; i++) star(ctx, 445 + i * 34, 270, i === 1 ? 16 : 11, '#e0bf7d');
    trackedText(ctx, 'A PAGE SAVED FROM THE DARK', 325, 317, 10, COLORS.teal, 1.6);
    text(ctx, 'Depth complete', 479, 365, 43, COLORS.cream, '400', 'center', true);
    text(ctx, `The ${depthName(game.depth).replace(/^The /, '')} is inscribed.`, 479, 398, 16, '#bfb9b2', '400', 'center', true);
    const stats = [
      ['TIME LEFT', formatTime(game.time)],
      ['STEPS', String(game.steps)],
      ['SCORE', String(game.totalScore + game.score)],
    ];
    stats.forEach(([label, value], i) => {
      const sx = 303 + i * 176;
      text(ctx, label, sx, 447, 10, COLORS.gold, '700', 'center');
      text(ctx, value, sx, 481, 29, COLORS.cream, '700', 'center');
      if (i < 2) line(ctx, sx + 88, 430, sx + 88, 487, '#4b4850');
    });
    this.actionButton(`DESCEND TO DEPTH ${game.depth + 1}   ↵`, 306, 519, 346, () => game.startOrNext());
    text(ctx, 'A larger maze. A deeper darkness. Bring your light.', 479, 601, 14, COLORS.muted, '400', 'center', true);
    for (let i = 0; i < 16; i++) {
      const px = 218 + coordinateNoise(i, 1, 17) * 522;
      const py = 240 + coordinateNoise(i, 2, 17) * 380;
      star(ctx, px, py, 1.3 + coordinateNoise(i, 3, 17) * 2, i % 2 ? '#ad9570' : '#659e95');
    }
  }
  drawPauseOverlay() {
    const ctx = this.ctx;
    this.overlayCard(254, 300, 450, 258);
    lanternIcon(ctx, 479, 342, 1.05);
    text(ctx, 'The tide holds its breath.', 479, 397, 29, COLORS.cream, '400', 'center', true);
    text(ctx, 'Your atlas will be here when you return.', 479, 430, 14, COLORS.muted, '400', 'center');
    this.actionButton('RETURN TO THE LIGHT   P', 326, 466, 306, () => this.game.pause());
  }
  drawLostOverlay() {
    const ctx = this.ctx;
    this.overlayCard(232, 266, 494, 335);
    trackedText(ctx, 'THE DARKNESS TIDE HAS RISEN', 322, 308, 10, COLORS.red, 1.3);
    text(ctx, 'A lantern extinguished.', 479, 363, 34, COLORS.cream, '400', 'center', true);
    text(ctx, 'The maze keeps its secrets. Try a different route.', 479, 402, 15, COLORS.muted, '400', 'center');
    text(ctx, `${this.game.steps} steps  ·  ${this.game.collected}/3 shards  ·  ${this.game.score} points`, 479, 444, 18, COLORS.gold, '700', 'center');
    this.actionButton('RELIGHT THIS DEPTH   ↵', 317, 486, 324, () => this.game.restart());
    text(ctx, 'Shards restore 12 seconds. Flares reveal the way.', 479, 566, 13, COLORS.muted, '400', 'center');
  }
}
