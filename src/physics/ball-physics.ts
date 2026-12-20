import { Vec2, reflect, scale, add, dot, length } from './vector';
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

export const PLAYER_PUSH_FORCE = 6.0;

export function resolveBallPlayerCollision(
  ball: BallState,
  playerCollider: CircleCollider,
  playerVelocity: Vec2 = { x: 0, y: 0 },
): { ball: BallState; hit: boolean } {
  const ballCollider: CircleCollider = { position: ball.position, radius: ball.radius };
  const result = circleVsCircle(ballCollider, playerCollider);

  if (!result.hit) return { ball, hit: false };

  const corrected = add(ball.position, scale(result.normal, result.penetration));

  const playerSpeed = length(playerVelocity);
  const pushComponent = dot(playerVelocity, result.normal);
  let newVelocity: Vec2;

  if (playerSpeed > 0.5 && pushComponent > 0) {
    newVelocity = scale(result.normal, pushComponent * PLAYER_PUSH_FORCE / playerSpeed);
  } else {
    const reflected = reflect(ball.velocity, result.normal);
    newVelocity = scale(reflected, BALL_RESTITUTION);
    if (length(newVelocity) < 1.0) {
      newVelocity = scale(result.normal, 2.0);
    }
  }

  return {
    ball: {
      ...ball,
      position: corrected,
      velocity: newVelocity,
    },
    hit: true,
  };
}
