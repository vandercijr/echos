import { Vec2 } from '@/physics/vector';
import { CanvasRenderer } from './canvas-renderer';

export interface RippleEffect {
  position: Vec2;
  startTime: number;
  duration: number;
  maxRadius: number;
  color: string;
}

export function drawRipples(renderer: CanvasRenderer, ripples: RippleEffect[], now: number): void {
  const ctx = renderer.context;

  for (const ripple of ripples) {
    const elapsed = now - ripple.startTime;
    if (elapsed > ripple.duration) continue;

    const t = elapsed / ripple.duration;
    const radius = ripple.maxRadius * t;
    const alpha = 1 - t;

    const [x, y] = renderer.worldToScreen(ripple.position.x, ripple.position.y);
    const r = renderer.worldToPixels(radius);

    ctx.strokeStyle = ripple.color;
    ctx.globalAlpha = alpha * 0.6;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}
