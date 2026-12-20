import { Ball } from '@/game/ball';
import { CanvasRenderer } from './canvas-renderer';

export function drawBall(renderer: CanvasRenderer, ball: Ball): void {
  const ctx = renderer.context;
  const [x, y] = renderer.worldToScreen(ball.position.x, ball.position.y);
  const r = renderer.worldToPixels(ball.radius);

  ctx.fillStyle = '#ff4444';
  ctx.shadowColor = '#ff4444';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}
