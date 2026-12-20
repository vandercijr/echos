import { TeamId } from './teams';
import { Ball } from './ball';

export interface Score {
  home: number;
  away: number;
}

export type GoalType = 'direct_pulse' | 'double_wave';

export interface GoalEvent {
  scoringTeam: TeamId;
  type: GoalType;
  points: number;
}

export function createScore(): Score {
  return { home: 0, away: 0 };
}

export function evaluateGoal(ball: Ball, totemTeam: TeamId): GoalEvent | null {
  if (!ball.lastTeamToTouch) return null;

  const scoringTeam = ball.lastTeamToTouch;
  if (scoringTeam === totemTeam) return null;

  const type: GoalType = ball.touchedWall ? 'double_wave' : 'direct_pulse';
  const points = type === 'double_wave' ? 2 : 1;

  return { scoringTeam, type, points };
}

export function applyGoal(score: Score, event: GoalEvent): Score {
  return {
    ...score,
    [event.scoringTeam]: score[event.scoringTeam] + event.points,
  };
}
