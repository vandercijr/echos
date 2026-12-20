import { describe, it, expect } from 'vitest';
import { evaluateGoal, applyGoal, createScore } from '@/game/scoring';
import { createBall } from '@/game/ball';

describe('scoring', () => {
  it('awards 1 point for direct pulse', () => {
    const ball = { ...createBall(), lastTeamToTouch: 'home' as const, touchedWall: false };
    const goal = evaluateGoal(ball, 'away');
    expect(goal).not.toBeNull();
    expect(goal!.type).toBe('direct_pulse');
    expect(goal!.points).toBe(1);
  });

  it('awards 2 points for double wave', () => {
    const ball = { ...createBall(), lastTeamToTouch: 'home' as const, touchedWall: true };
    const goal = evaluateGoal(ball, 'away');
    expect(goal).not.toBeNull();
    expect(goal!.type).toBe('double_wave');
    expect(goal!.points).toBe(2);
  });

  it('no goal when ball hits own totem', () => {
    const ball = { ...createBall(), lastTeamToTouch: 'home' as const, touchedWall: false };
    const goal = evaluateGoal(ball, 'home');
    expect(goal).toBeNull();
  });

  it('no goal when no team touched ball', () => {
    const ball = createBall();
    const goal = evaluateGoal(ball, 'away');
    expect(goal).toBeNull();
  });

  it('applies goal to score correctly', () => {
    const score = createScore();
    const updated = applyGoal(score, { scoringTeam: 'home', type: 'double_wave', points: 2 });
    expect(updated.home).toBe(2);
    expect(updated.away).toBe(0);
  });
});
