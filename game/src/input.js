const MOVEMENT = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
};
export class GameInput {
  constructor(canvas, game, renderer, audio) {
    this.keys = new Map();
    this.buffer = null;
    this.bufferUntil = 0;
    this.game = game;
    this.canvas = canvas;
    this.renderer = renderer;
    this.audio = audio;
    window.addEventListener('keydown', event => this.keyDown(event));
    window.addEventListener('keyup', event => this.keys.delete(this.normalize(event.key)));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.buffer = null;
      if (game.mode === 'playing') game.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && game.mode === 'playing') game.pause();
    });
    canvas.addEventListener('pointerdown', event => this.pointerDown(event));
    canvas.addEventListener('pointermove', event => this.pointerMove(event));
    canvas.addEventListener('pointerleave', () => { renderer.hover = null; });
  }
  normalize(key) {
    return key.length === 1 ? key.toLowerCase() : key;
  }
  keyDown(event) {
    const key = this.normalize(event.key);
    if (MOVEMENT[key] || [' ', 'Enter', 'p', 'r', 'c', 'm', 't'].includes(key)) event.preventDefault();
    this.audio.unlock();
    if (MOVEMENT[key]) {
      if (!event.repeat) {
        this.keys.delete(key);
        this.keys.set(key, MOVEMENT[key]);
        this.buffer = MOVEMENT[key];
        this.bufferUntil = performance.now() + 210;
      }
      return;
    }
    if (event.repeat) return;
    if (key === 'Enter') this.game.startOrNext();
    if (key === ' ') this.game.useFlare();
    if (key === 'c') this.game.dropChalk();
    if (key === 'p' || key === 'Escape') this.game.pause();
    if (key === 'r') this.game.restart();
    if (key === 'm') this.audio.toggle();
    if (key === 't' && !this.game.frozen) this.game.threadVisible = !this.game.threadVisible;
  }
  direction() {
    if (this.buffer && performance.now() < this.bufferUntil) return this.buffer;
    return this.heldDirection();
  }
  heldDirection(exclude = null) {
    const held = [...this.keys.values()].filter(d => !exclude || d.x !== exclude.x || d.y !== exclude.y);
    return held[held.length - 1] ?? null;
  }
  consumeBuffer() {
    this.buffer = null;
  }
  point(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * 1280 / bounds.width,
      y: (event.clientY - bounds.top) * 800 / bounds.height };
  }
  pointerMove(event) {
    const point = this.point(event);
    this.renderer.hover = point;
    this.canvas.style.cursor = this.renderer.buttons.some(b =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) ? 'pointer' : 'crosshair';
  }
  pointerDown(event) {
    this.audio.unlock();
    this.canvas.focus();
    const point = this.point(event);
    const button = this.renderer.buttons.find(b =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (button) {
      button.action();
      return;
    }
    if (this.game.mode !== 'playing') return;
    const cell = this.renderer.screenToCell(point);
    if (cell) {
      this.keys.clear();
      this.buffer = null;
      this.game.setRoute(cell);
    }
  }
}
