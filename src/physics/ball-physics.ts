import { Vec2, reflect, scale, add } from './vector';
import { Edge, CircleCollider, circleVsEdge, circleVsCircle } from './collision';
import { applyVelocity, applyFriction } from './movement';

export const BALL_RADIUS = 0.3;
export const BALL_FRICTION = 2.0;
export const BALL_RESTITUTION = 0.75;

export interface BallState {
  position: Vec2;
  velocity: Vec2;
  radius: number;
}

export function updateBallPosition(ball: BallState, dt: number): BallState {
  return {
    ...ball,
    position: applyVelocity(ball.position, ball.velocity, dt),
    velocity: applyFriction(ball.velocity, BALL_FRICTION, dt),
  };
}

export function resolveBallEdgeCollision(ball: BallState, edge: Edge): { ball: BallState; hit: boolean } {
  const collider: CircleCollider = { position: ball.position, radius: ball.radius };
  const result = circleVsEdge(collider, edge);

  if (!result.hit) return { ball, hit: false };

  const corrected = add(ball.position, scale(result.normal, result.penetration));
  const reflected = reflect(ball.velocity, result.normal);

  return {
    ball: {
      ...ball,
      position: corrected,
      velocity: scale(reflected, BALL_RESTITUTION),
    },
    hit: true,
  };
}

export function resolveBallPlayerCollision(
  ball: BallState,
  playerCollider: CircleCollider
): { ball: BallState; hit: boolean } {
  const ballCollider: CircleCollider = { position: ball.position, radius: ball.radius };
  const result = circleVsCircle(ballCollider, playerCollider);

  if (!result.hit) return { ball, hit: false };

  const corrected = add(ball.position, scale(result.normal, result.penetration));
  const reflected = reflect(ball.velocity, result.normal);

  return {
    ball: {
      ...ball,
      position: corrected,
      velocity: scale(reflected, BALL_RESTITUTION),
    },
    hit: true,
  };
}
