import { Arena, getCenterLineEndpoints } from '@/game/arena';
import { TotemGlow } from '@/app/game-state';
import { TeamId } from '@/game/teams';
import { CanvasRenderer } from './canvas-renderer';

export function drawArena(
  renderer: CanvasRenderer,
  arena: Arena,
  totemGlows: TotemGlow[] = [],
  now = 0,
): void {
  const ctx = renderer.context;

  ctx.strokeStyle = '#2a2a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < arena.vertices.length; i++) {
    const v = arena.vertices[i];
    const [x, y] = renderer.worldToScreen(v.x, v.y);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  const [clStart, clEnd] = getCenterLineEndpoints(arena);
  const [x1, y1] = renderer.worldToScreen(clStart.x, clStart.y);
  const [x2, y2] = renderer.worldToScreen(clEnd.x, clEnd.y);
  ctx.strokeStyle = '#1a1a2a';
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const teams: TeamId[] = ['home', 'away'];
  for (const team of teams) {
    const totem = arena.totems[team];
    const [tx, ty] = renderer.worldToScreen(totem.position.x, totem.position.y);
    const r = renderer.worldToPixels(totem.radius);

    const glow = totemGlows.find((g) => g.team === team);
    if (glow) {
      const elapsed = now - glow.startTime;
      const t = Math.min(1, elapsed / glow.duration);
      const alpha = 1 - t;
      const pulseScale = 1 + Math.sin(elapsed * 12) * 0.15 * alpha;
      const glowRadius = r * (2.5 + t * 1.5) * pulseScale;

      ctx.save();
      ctx.shadowColor = glow.color;
      ctx.shadowBlur = 30 * alpha;
      ctx.fillStyle = glow.color;
      ctx.globalAlpha = alpha * 0.35;
      ctx.beginPath();
      ctx.arc(tx, ty, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.7;
      ctx.beginPath();
      ctx.arc(tx, ty, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = glow ? '#5a5a6a' : '#3a3a4a';
    ctx.strokeStyle = glow ? '#8a8a9a' : '#5a5a6a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
