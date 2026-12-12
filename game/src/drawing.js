import { COLORS } from './config.js';

export function roundedRect(ctx, x, y, w, h, radius = 8) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}
export function fillRect(ctx, x, y, w, h, color, radius = 0) {
  ctx.fillStyle = color;
  if (radius) {
    roundedRect(ctx, x, y, w, h, radius);
    ctx.fill();
  } else ctx.fillRect(x, y, w, h);
}
export function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
export function circle(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
export function text(ctx, content, x, y, size = 16, color = COLORS.cream, weight = '400', align = 'left', serif = false) {
  ctx.font = `${weight} ${size}px ${serif ? 'Georgia, "Times New Roman", serif' : '"Trebuchet MS", system-ui, sans-serif'}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(content, x, y);
}
export function trackedText(ctx, content, x, y, size = 12, color = COLORS.gold, spacing = 2) {
  ctx.font = `600 ${size}px "Trebuchet MS", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  let cursor = x;
  for (const character of content) {
    ctx.fillText(character, cursor, y);
    cursor += ctx.measureText(character).width + spacing;
  }
}
export function diamond(ctx, x, y, size, color, hollow = false) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.62, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size * 0.62, y);
  ctx.closePath();
  if (hollow) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
export function star(ctx, x, y, radius, color) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 4;
    const r = i % 2 ? radius * 0.28 : radius;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
export function glow(ctx, x, y, radius, inner, outer = 'rgba(0,0,0,0)') {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  circle(ctx, x, y, radius, gradient);
}
export function cornerOrnaments(ctx, x, y, w, h, color = COLORS.gold) {
  const length = 17;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1],
    [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    line(ctx, cx, cy + length * dy, cx, cy, color, 1.3);
    line(ctx, cx, cy, cx + length * dx, cy, color, 1.3);
    diamond(ctx, cx + dx * 5, cy + dy * 5, 2, color);
  }
}
export function keycap(ctx, label, x, y, w = 29, dark = false) {
  fillRect(ctx, x, y, w, 25, dark ? '#c6b78f' : '#252838', 4);
  roundedRect(ctx, x + 0.5, y + 0.5, w - 1, 24, 4);
  ctx.strokeStyle = dark ? '#9a8a6c' : '#575262';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + 17, 11, dark ? COLORS.ink : COLORS.cream, '700', 'center');
}
export function lanternIcon(ctx, x, y, scale = 1, color = COLORS.amber) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -10, 5, Math.PI, 0);
  ctx.stroke();
  fillRect(ctx, -7, -9, 14, 3, color, 1);
  ctx.beginPath();
  ctx.moveTo(-6, -5);
  ctx.lineTo(-8, 8);
  ctx.lineTo(8, 8);
  ctx.lineTo(6, -5);
  ctx.closePath();
  ctx.stroke();
  fillRect(ctx, -8, 10, 16, 3, color, 1);
  star(ctx, 0, 1, 5, color);
  ctx.restore();
}
