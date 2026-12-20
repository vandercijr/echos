import { PERIOD_DURATION, TOTAL_PERIODS } from './rules';
import { Score, createScore } from './scoring';

export type MatchPhase = 'pre_match' | 'playing' | 'period_break' | 'ended';

export interface MatchState {
  phase: MatchPhase;
  period: number;
  clock: number;
  score: Score;
}

export function createMatch(): MatchState {
  return {
    phase: 'pre_match',
    period: 1,
    clock: PERIOD_DURATION,
    score: createScore(),
  };
}

export function startMatch(match: MatchState): MatchState {
  return { ...match, phase: 'playing', period: 1, clock: PERIOD_DURATION };
}

export function tickClock(match: MatchState, dt: number): MatchState {
  if (match.phase !== 'playing') return match;

  const clock = Math.max(0, match.clock - dt);

  if (clock <= 0) {
    if (match.period < TOTAL_PERIODS) {
      return { ...match, phase: 'period_break', period: match.period, clock: 0 };
    }
    return { ...match, phase: 'ended', clock: 0 };
  }

  return { ...match, clock };
}

export function startNextPeriod(match: MatchState): MatchState {
  if (match.phase !== 'period_break') return match;
  return {
    ...match,
    phase: 'playing',
    period: match.period + 1,
    clock: PERIOD_DURATION,
  };
}

export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
