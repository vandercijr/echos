import { vec2 } from '@/physics/vector';
import { BALL_RADIUS, BallState } from '@/physics/ball-physics';

export interface Ball extends BallState {
  touchedWall: boolean;
  lastTeamToTouch: 'home' | 'away' | null;
}

export function createBall(): Ball {
  return {
    position: vec2(0, 0),
    velocity: vec2(0, 0),
    radius: BALL_RADIUS,
    touchedWall: false,
    lastTeamToTouch: null,
  };
}

export function resetBall(ball: Ball): Ball {
  return {
    ...ball,
    position: vec2(0, 0),
    velocity: vec2(0, 0),
    touchedWall: false,
    lastTeamToTouch: null,
  };
}
