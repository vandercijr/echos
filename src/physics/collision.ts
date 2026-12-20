import { Vec2, sub, dot, scale, add, length, normalize, distanceSq } from './vector';

export interface Edge {
  start: Vec2;
  end: Vec2;
  normal: Vec2;
}

export interface CircleCollider {
  position: Vec2;
  radius: number;
}

export interface CollisionResult {
  hit: boolean;
  penetration: number;
  normal: Vec2;
  point: Vec2;
}

const NO_COLLISION: CollisionResult = {
  hit: false,
  penetration: 0,
  normal: { x: 0, y: 0 },
  point: { x: 0, y: 0 },
};

export function circleVsEdge(circle: CircleCollider, edge: Edge): CollisionResult {
  const ab = sub(edge.end, edge.start);
  const ac = sub(circle.position, edge.start);
  const abLenSq = dot(ab, ab);

  if (abLenSq === 0) return NO_COLLISION;

  let t = dot(ac, ab) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  const closest: Vec2 = add(edge.start, scale(ab, t));
  const diff = sub(circle.position, closest);
  const dist = length(diff);

  if (dist >= circle.radius) return NO_COLLISION;

  const normal = dist > 0 ? normalize(diff) : edge.normal;

  return {
    hit: true,
    penetration: circle.radius - dist,
    normal,
    point: closest,
  };
}

export function constrainCircleToEdges(position: Vec2, radius: number, edges: Edge[]): Vec2 {
  let pos = position;
  for (const edge of edges) {
    const ab = sub(edge.end, edge.start);
    const ac = sub(pos, edge.start);
    const abLenSq = dot(ab, ab);
    if (abLenSq === 0) continue;

    let t = dot(ac, ab) / abLenSq;
    t = Math.max(0, Math.min(1, t));

    const closest = add(edge.start, scale(ab, t));
    const diff = sub(pos, closest);
    const dist = length(diff);

    if (dist < radius) {
      const normal = dist > 0 ? normalize(diff) : edge.normal;
      pos = add(pos, scale(normal, radius - dist));
    }
  }
  return pos;
}

export function circleVsCircle(a: CircleCollider, b: CircleCollider): CollisionResult {
  const diff = sub(a.position, b.position);
  const distSq = distanceSq(a.position, b.position);
  const minDist = a.radius + b.radius;

  if (distSq >= minDist * minDist) return NO_COLLISION;

  const dist = Math.sqrt(distSq);
  const normal = dist > 0 ? normalize(diff) : { x: 1, y: 0 };

  return {
    hit: true,
    penetration: minDist - dist,
    normal,
    point: add(b.position, scale(normal, b.radius)),
  };
}
