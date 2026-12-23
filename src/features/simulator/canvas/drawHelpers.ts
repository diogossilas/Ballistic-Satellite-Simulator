import { StarSeed } from '../../../hooks/useAssetPreloader';

export interface Point2D {
  x: number;
  y: number;
}

export interface ProjectFns {
  toScreen: (xM: number, yM: number, zM?: number) => Point2D;
  toGround: (xM: number, zM?: number) => Point2D;
}

export function drawBackgroundAndStars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  stars: StarSeed[],
  nowSec: number
) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#04070E');
  sky.addColorStop(0.42, '#070E1C');
  sky.addColorStop(0.75, '#0B1829');
  sky.addColorStop(1, '#08111E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const twinkle = 0.8 + 0.2 * Math.sin(nowSec * 1.4 + i * 2.1);
    ctx.fillStyle = `rgba(226, 232, 240, ${(s.alpha * twinkle).toFixed(3)})`;
    ctx.fillRect(s.x * width, s.y * height, s.size, s.size);
  }
}

export function drawTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  accent: string,
  align: CanvasTextAlign = 'center'
) {
  ctx.save();
  ctx.font = '500 10px "JetBrains Mono", monospace';
  const padX = 7;
  const h = 18;
  const w = ctx.measureText(text).width + padX * 2;
  const bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const by = y - h / 2;

  ctx.fillStyle = 'rgba(6, 9, 15, 0.82)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + padX, y + 0.5);
  ctx.restore();
}

export function drawSatelliteGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  scale: number = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Halo orbital sutil
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
  glow.addColorStop(0, active ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.25)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  // Painéis solares
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 0.8;
  ctx.fillRect(-16, -3.5, 10, 7);
  ctx.strokeRect(-16, -3.5, 10, 7);
  ctx.fillRect(6, -3.5, 10, 7);
  ctx.strokeRect(6, -3.5, 10, 7);

  // Linhas das células solares
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-11, -3.5);
  ctx.lineTo(-11, 3.5);
  ctx.moveTo(11, -3.5);
  ctx.lineTo(11, 3.5);
  ctx.stroke();

  // Corpo central
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = active ? '#f59e0b' : '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-5, -4.5, 10, 9, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawExplosion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  pulse: number
) {
  ctx.save();
  const r1 = radius * (0.85 + 0.15 * Math.sin(pulse * 4));

  const grad = ctx.createRadialGradient(x, y, 2, x, y, r1 * 1.8);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.28, 'rgba(251, 191, 36, 0.85)');
  grad.addColorStop(0.58, 'rgba(239, 68, 68, 0.45)');
  grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r1 * 1.8, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 1; i <= 3; i++) {
    const ringR = r1 * (0.6 + i * 0.42) + ((pulse * 14) % 14);
    ctx.strokeStyle = `rgba(248, 113, 113, ${Math.max(0.08, 0.7 - i * 0.2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, ringR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Estilhaços radiais
  for (let d = 0; d < 10; d++) {
    const ang = (d / 10) * Math.PI * 2 + 0.2;
    const len = r1 * (0.9 + (d % 3) * 0.35);
    ctx.strokeStyle = d % 2 === 0 ? '#fde68a' : '#f87171';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 5, y + Math.sin(ang) * 5);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}
