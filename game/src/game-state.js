import { MOVE_SECONDS, LIGHT_RADIUS, cellKey, sameCell, distance } from './config.js';
import { createRandom } from './random.js';
import { generateMaze } from './maze-generator.js';
import { findPath, distanceField, isCorridor, neighbors } from './pathfinding.js';

export class GameState {
  constructor(seed, audio) {
    this.seed = seed;
    this.audio = audio;
    this.depth = 1;
    this.totalScore = 0;
    this.threadVisible = true;
    this.frozen = false;
    this.loadDepth(1);
    this.mode = 'title';
  }
  loadDepth(depth) {
    this.depth = depth;
    this.maze = generateMaze(this.seed, depth);
    this.random = createRandom(this.seed + depth * 31337);
    this.player = { ...this.maze.start };
    this.previousCell = { ...this.player };
    this.motion = null;
    this.route = [];
    this.explored = new Set();
    this.visited = new Set();
    this.thread = [];
    this.chalk = new Set();
    this.chalkLeft = 8;
    this.flares = 3;
    this.flareRadius = 0;
    this.flareLife = 0;
    this.shards = this.maze.shardCells.map(p => ({ ...p }));
    this.collected = 0;
    this.timeLimit = Math.max(125, 205 - depth * 10);
    this.time = this.timeLimit;
    this.steps = 0;
    this.elapsed = 0;
    this.score = 0;
    this.particles = [];
    this.shake = 0;
    this.bump = null;
    this.invulnerable = 0;
    this.toast = 'Find three star-shards. Write your way out.';
    this.toastLife = 5;
    this.wraithClock = 0;
    this.wraiths = [];
    const field = distanceField(this.maze, this.player);
    const candidates = field.cells.filter(p => field.distances.get(cellKey(p.x, p.y)) > 22);
    const count = Math.min(4, 1 + Math.floor((depth - 1) / 2));
    for (let i = 0; i < count; i++) {
      const location = candidates[Math.floor(candidates.length * (0.38 + i * 0.19)) % candidates.length];
      this.wraiths.push({ ...location, from: { ...location }, progress: 1, cooldown: 1 + i * 0.5 });
    }
    this.revealAround(this.player, LIGHT_RADIUS);
    this.recordVisit(this.player);
    this.mode = 'playing';
  }
  startOrNext() {
    if (this.frozen) return;
    if (this.mode === 'title') this.mode = 'playing';
    else if (this.mode === 'complete') {
      this.totalScore += this.score;
      this.loadDepth(this.depth + 1);
    } else if (this.mode === 'lost') this.loadDepth(this.depth);
    else if (this.mode === 'paused') this.mode = 'playing';
  }
  restart() {
    if (!this.frozen) this.loadDepth(this.depth);
  }
  pause() {
    if (this.frozen) return;
    if (this.mode === 'playing') this.mode = 'paused';
    else if (this.mode === 'paused') this.mode = 'playing';
  }
  notify(message, seconds = 3) {
    this.toast = message;
    this.toastLife = seconds;
  }
  revealAround(origin, radius) {
    // Knowledge flows through connected corridors, including around nearby corners.
    const field = distanceField(this.maze, origin);
    for (const cell of field.cells) {
      if (field.distances.get(cellKey(cell.x, cell.y)) > radius) break;
      this.explored.add(cellKey(cell.x, cell.y));
      // Include bordering wall cells so the atlas has a coherent silhouette.
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = cell.x + dx;
          const y = cell.y + dy;
          if (x >= 0 && y >= 0 && x < this.maze.width && y < this.maze.height) {
            if (this.maze.grid[y][x]) this.explored.add(cellKey(x, y));
          }
        }
      }
    }
  }
  recordVisit(cell) {
    const key = cellKey(cell.x, cell.y);
    this.visited.add(key);
    this.thread.push({ x: cell.x, y: cell.y });
    if (this.thread.length > 600) this.thread.shift();
  }
  atlasPercent() {
    const count = this.maze.corridors.reduce((sum, p) => sum + Number(this.explored.has(cellKey(p.x, p.y))), 0);
    return Math.round(100 * count / this.maze.corridors.length);
  }
  visiblePosition() {
    if (!this.motion) return { ...this.player };
    const t = Math.min(1, this.motion.elapsed / MOVE_SECONDS);
    const smooth = t * t * (3 - 2 * t);
    return {
      x: this.motion.from.x + (this.player.x - this.motion.from.x) * smooth,
      y: this.motion.from.y + (this.player.y - this.motion.from.y) * smooth,
    };
  }
  beginStep(direction) {
    if (this.mode !== 'playing' || this.motion || this.frozen) return false;
    const target = { x: this.player.x + direction.x, y: this.player.y + direction.y };
    if (!isCorridor(this.maze, target.x, target.y)) {
      if (!this.bump || this.bump.life < 0.05) {
        this.bump = { ...direction, life: 0.18 };
        this.audio?.play('bump');
      }
      return false;
    }
    this.previousCell = { ...this.player };
    this.motion = { from: { ...this.player }, elapsed: 0 };
    this.player = target;
    this.steps++;
    this.audio?.play('step');
    return true;
  }
  setRoute(target) {
    if (this.mode !== 'playing' || this.frozen) return;
    if (!this.explored.has(cellKey(target.x, target.y))) {
      this.notify('Unwritten territory. Explore it by lantern light.');
      return;
    }
    if (!isCorridor(this.maze, target.x, target.y)) return;
    this.route = findPath(this.maze, this.player, target,
      p => this.explored.has(cellKey(p.x, p.y)));
    if (this.route.length) this.notify('Following your atlas · move a key to take over', 2);
  }
  arrive() {
    this.revealAround(this.player, LIGHT_RADIUS);
    this.recordVisit(this.player);
    this.collectAtPlayer();
    this.updateScore();
    this.checkWraithContact();
    this.checkExit();
  }
  collectAtPlayer() {
    for (const shard of this.shards) {
      if (shard.collected || !sameCell(shard, this.player)) continue;
      shard.collected = true;
      this.collected++;
      this.time = Math.min(this.timeLimit, this.time + 12);
      this.emitParticles(shard, 26, '#ffd081');
      this.audio?.play('shard');
      this.notify(this.collected === 3 ? 'The seal is broken. Find the jade gate!' : `Star-shard ${this.collected} of 3 · +12 seconds`);
    }
    this.updateScore();
  }
  checkExit() {
    if (!sameCell(this.player, this.maze.exit)) return;
    if (this.collected < 3) {
      this.notify(`The gate needs ${3 - this.collected} more star-shard${this.collected === 2 ? '' : 's'}.`);
      return;
    }
    this.completeDepth();
  }
  completeDepth() {
    this.mode = 'complete';
    this.route = [];
    this.motion = null;
    this.updateScore();
    this.score += Math.ceil(this.time) * 15 + this.depth * 500;
    this.emitParticles(this.maze.exit, 70, '#7ae9d5');
    this.audio?.play('win');
  }
  updateScore() {
    this.score = this.collected * 400 + this.visited.size * 8 + this.chalk.size * 20;
  }
  useFlare() {
    if (this.mode !== 'playing' || this.frozen) return;
    if (!this.flares) return this.notify('No flares remain. Trust the atlas.');
    this.flares--;
    this.flareRadius = 16;
    this.flareLife = 2.1;
    this.revealAround(this.player, 28);
    this.emitParticles(this.player, 42, '#ffd793');
    this.audio?.play('flare');
    this.notify('Lantern flare · wraiths recoil · nearby routes inscribed');
  }
  dropChalk() {
    if (this.mode !== 'playing' || this.frozen) return;
    const key = cellKey(this.player.x, this.player.y);
    if (this.chalk.has(key)) return this.notify('This passage is already marked.');
    if (!this.chalkLeft) return this.notify('Your chalk is spent. Follow the thread.');
    this.chalk.add(key);
    this.chalkLeft--;
    this.audio?.play('chalk');
    this.notify(neighbors(this.maze, this.player).length >= 3 ? 'Junction marked. A promise you can return to.' : 'Passage marked in chalk.');
    this.updateScore();
  }
  emitParticles(cell, count, color) {
    for (let i = 0; i < count; i++) {
      const angle = this.random() * Math.PI * 2;
      const speed = 0.5 + this.random() * 2;
      const life = 0.6 + this.random() * 0.9;
      this.particles.push({ x: cell.x, y: cell.y, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed, life, maxLife: life, color });
    }
  }
  checkWraithContact() {
    if (this.invulnerable > 0 || this.flareLife > 0 || this.mode !== 'playing') return;
    if (!this.wraiths.some(w => sameCell(w, this.player))) return;
    this.time = Math.max(0, this.time - 15);
    this.shake = 0.55;
    this.invulnerable = 3;
    this.route = [];
    this.motion = null;
    this.player = { ...this.previousCell };
    this.emitParticles(this.player, 30, '#bd9ee7');
    this.audio?.play('hit');
    this.notify('The ink touched you · −15 seconds · keep moving!', 4);
  }
  updateWraiths(dt) {
    const interval = Math.max(0.34, 0.73 - this.depth * 0.045);
    for (const wraith of this.wraiths) {
      wraith.progress = Math.min(1, wraith.progress + dt / interval);
      wraith.cooldown -= dt;
      if (wraith.cooldown > 0) continue;
      wraith.cooldown = interval;
      const pursuit = findPath(this.maze, wraith, this.player);
      // Hunts unerringly at close range; patrols distant corridors.
      let next;
      if (this.flareLife > 0 && pursuit.length < 20) {
        // Light creates a brief safe passage, even when a hunter blocks a dead end.
        const field = distanceField(this.maze, this.player).distances;
        next = neighbors(this.maze, wraith).sort((a, b) =>
          field.get(cellKey(b.x, b.y)) - field.get(cellKey(a.x, a.y)))[0];
      } else if (pursuit.length < 20 && pursuit.length > 0) next = pursuit[0];
      else {
        const choices = neighbors(this.maze, wraith);
        const onward = choices.filter(p => !sameCell(p, wraith.from));
        const options = onward.length ? onward : choices;
        next = options[Math.floor(this.random() * options.length)];
      }
      if (next) {
        wraith.from = { x: wraith.x, y: wraith.y };
        wraith.x = next.x;
        wraith.y = next.y;
        wraith.progress = 0;
      }
    }
    this.checkWraithContact();
  }
  update(dt, input) {
    if (this.frozen || this.mode === 'paused' || this.mode === 'title' || this.mode === 'lost') return;
    this.elapsed += dt;
    this.toastLife = Math.max(0, this.toastLife - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    if (this.bump) this.bump.life -= dt;
    this.flareLife = Math.max(0, this.flareLife - dt);
    this.particles = this.particles.filter(p => p.life > 0);
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += dt * 1.5;
    }
    if (this.mode !== 'playing') return;
    this.time = Math.max(0, this.time - dt);
    if (!this.time) {
      this.mode = 'lost';
      this.route = [];
      this.motion = null;
      return;
    }
    this.updateWraiths(dt);
    if (this.motion) {
      this.motion.elapsed += dt;
      if (this.motion.elapsed >= MOVE_SECONDS) {
        this.motion = null;
        this.arrive();
      }
    }
    if (!this.motion && this.mode === 'playing') {
      const direction = input?.direction();
      if (direction) {
        this.route = [];
        const moved = this.beginStep(direction);
        if (moved) input.consumeBuffer();
        else {
          const fallback = input.heldDirection(direction);
          if (fallback && (fallback.x !== direction.x || fallback.y !== direction.y)) this.beginStep(fallback);
        }
      } else if (this.route.length) {
        while (this.route.length && sameCell(this.route[0], this.player)) this.route.shift();
        const next = this.route.shift();
        if (next) this.beginStep({ x: next.x - this.player.x, y: next.y - this.player.y });
      }
    }
  }
}
