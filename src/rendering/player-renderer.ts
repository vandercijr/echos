import { Player } from '@/game/player';
import { TEAMS } from '@/game/teams';
import { CanvasRenderer } from './canvas-renderer';

export function drawPlayers(
  renderer: CanvasRenderer,
  players: Player[],
  controlledPlayerId: number,
): void {
  const ctx = renderer.context;

  for (const player of players) {
    const [x, y] = renderer.worldToScreen(player.position.x, player.position.y);
    const r = renderer.worldToPixels(player.radius);
    const color = TEAMS[player.team].color;
    const isControlled = player.id === controlledPlayerId;

    ctx.fillStyle = isControlled ? color + '66' : color + '33';
    ctx.strokeStyle = color;
    ctx.lineWidth = isControlled ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isControlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (player.hasBall) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
