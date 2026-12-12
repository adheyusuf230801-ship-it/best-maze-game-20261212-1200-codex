// Shared geometry and palette. All drawing uses a 1280 × 800 design space.
export const WIDTH = 1280;
export const HEIGHT = 800;
export const TILE = 34;
export const VIEW = { x: 28, y: 150, w: 862, h: 578 };
export const ATLAS = { x: 912, y: 150, w: 340, h: 578 };
export const DIRECTIONS = [
  { x: 0, y: -1, name: 'north' },
  { x: 1, y: 0, name: 'east' },
  { x: 0, y: 1, name: 'south' },
  { x: -1, y: 0, name: 'west' },
];
export const COLORS = {
  bg: '#101321',
  border: '#554b42',
  gold: '#c6a56c',
  amber: '#ffce79',
  cream: '#f1e4c7',
  muted: '#9e9aab',
  teal: '#6de2ce',
  red: '#ed9295',
  paper: '#ddcfaa',
  ink: '#35333e',
};
export const MOVE_SECONDS = 0.115;
export const LIGHT_RADIUS = 6;
export const DEPTH_NAMES = [
  'The Gilded Vestibule',
  'The Whispering Stacks',
  'The Drowned Scriptorium',
  'The Midnight Archive',
  'The Unwritten Vault',
];
export function depthName(depth) {
  return DEPTH_NAMES[Math.min(depth - 1, DEPTH_NAMES.length - 1)];
}
export function formatTime(seconds) {
  const value = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}
export function cellKey(x, y) {
  return `${x},${y}`;
}
export function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}
export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
