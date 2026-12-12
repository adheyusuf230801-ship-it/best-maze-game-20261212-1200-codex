import { seedNumber } from './random.js';
import { GameState } from './game-state.js';
import { LanternAudio } from './audio.js';
import { GameRenderer } from './renderer.js';
import { GameInput } from './input.js';
import { applyScreenshotScene } from './screenshot-scenes.js';

const params = new URLSearchParams(location.search);
const seed = seedNumber(params.get('seed') ?? '7');
const canvas = document.getElementById('game');
const audio = new LanternAudio();
const game = new GameState(seed, audio);
const scene = params.get('shot');
const shotMode = ['cover', 'play', 'deep', 'win'].includes(scene);
if (shotMode) applyScreenshotScene(game, scene);
const renderer = new GameRenderer(canvas, game, audio);
const input = new GameInput(canvas, game, renderer, audio);
let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  game.update(dt, input);
  renderer.render();
  if (shotMode && game.frozen) window.__shotReady = true;
  requestAnimationFrame(frame);
}
// An inspectable reference is useful for accessibility tools and browser validation.
// It does not alter play or introduce any external dependency.
window.lanternAtlas = { game, renderer, seed, ready: true };
canvas.focus();
requestAnimationFrame(frame);
