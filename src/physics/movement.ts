import { Vec2, add, scale, length, normalize } from './vector';

export function applyVelocity(position: Vec2, velocity: Vec2, dt: number): Vec2 {
  return add(position, scale(velocity, dt));
}

export function applyFriction(velocity: Vec2, friction: number, dt: number): Vec2 {
  const speed = length(velocity);
  if (speed < 0.01) return { x: 0, y: 0 };

  const newSpeed = Math.max(0, speed - friction * dt);
  return scale(normalize(velocity), newSpeed);
}

export function clampSpeed(velocity: Vec2, maxSpeed: number): Vec2 {
  const speed = length(velocity);
  if (speed <= maxSpeed) return velocity;
  return scale(normalize(velocity), maxSpeed);
}
