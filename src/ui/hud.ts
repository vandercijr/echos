import { MatchState, formatClock } from '@/game/match';
import { TEAMS } from '@/game/teams';
import { ScoreFlash } from '@/app/game-state';

export function drawHud(
  ctx: CanvasRenderingContext2D,
  match: MatchState,
  width: number,
  height: number,
  scoreFlash: ScoreFlash | null = null,
  now = 0,
): void {
  ctx.save();

  const homeColor = TEAMS.home.color;
  const awayColor = TEAMS.away.color;

  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textBaseline = 'top';
  const y = 16;

  ctx.fillStyle = homeColor;
  ctx.textAlign = 'left';
  ctx.fillText(`${match.score.home}`, 20, y);

  ctx.fillStyle = '#e0e0e0';
  ctx.textAlign = 'center';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`P${match.period}  ${formatClock(match.clock)}`, width / 2, y + 2);

  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = awayColor;
  ctx.textAlign = 'right';
  ctx.fillText(`${match.score.away}`, width - 20, y);

  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = homeColor + 'aa';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS.home.name, 20, y + 26);

  ctx.fillStyle = awayColor + 'aa';
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS.away.name, width - 20, y + 26);

  if (match.phase === 'period_break') {
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = '#e0e0e0';
    ctx.textAlign = 'center';
    ctx.fillText('PERIOD BREAK', width / 2, 60);
  } else if (match.phase === 'ended') {
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = '#e0e0e0';
    ctx.textAlign = 'center';
    ctx.fillText('MATCH ENDED', width / 2, 60);
  }

  if (scoreFlash) {
    const elapsed = now - scoreFlash.startTime;
    const t = Math.min(1, elapsed / scoreFlash.duration);
    const alpha = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;

    if (alpha > 0) {
      const teamColor = TEAMS[scoreFlash.team].color;
      const label = scoreFlash.points === 2 ? 'DOUBLE WAVE!' : 'GOAL!';

      ctx.globalAlpha = alpha;
      ctx.font = 'bold 48px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.shadowColor = teamColor;
      ctx.shadowBlur = 20;
      ctx.fillStyle = teamColor;
      ctx.fillText(label, width / 2, height / 2 - 40);
      ctx.shadowBlur = 0;

      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.fillStyle = '#e0e0e0';
      ctx.fillText(`${match.score.home}  -  ${match.score.away}`, width / 2, height / 2 + 10);

      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}
