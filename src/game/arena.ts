import { Vec2, vec2 } from '@/physics/vector';
import { Edge } from '@/physics/collision';

export const ARENA_RADIUS = 9.0;
export const ARENA_SIDES = 8;

export interface Totem {
  position: Vec2;
  radius: number;
}

export interface Arena {
  vertices: Vec2[];
  edges: Edge[];
  center: Vec2;
  radius: number;
  totems: { home: Totem; away: Totem };
}

function computeOctagonVertices(center: Vec2, radius: number): Vec2[] {
  const vertices: Vec2[] = [];
  for (let i = 0; i < ARENA_SIDES; i++) {
    const angle = (Math.PI * 2 * i) / ARENA_SIDES - Math.PI / 2;
    vertices.push(vec2(
      center.x + radius * Math.cos(angle),
      center.y + radius * Math.sin(angle),
    ));
  }
  return vertices;
}

function computeEdges(vertices: Vec2[]): Edge[] {
  const edges: Edge[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const start = vertices[i];
    const end = vertices[(i + 1) % vertices.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    edges.push({
      start,
      end,
      normal: vec2(-dy / len, dx / len),
    });
  }
  return edges;
}

export function createArena(): Arena {
  const center = vec2(0, 0);
  const vertices = computeOctagonVertices(center, ARENA_RADIUS);
  const edges = computeEdges(vertices);

  const totemOffset = ARENA_RADIUS * 0.8;
  const totemRadius = 0.75;

  return {
    vertices,
    edges,
    center,
    radius: ARENA_RADIUS,
    totems: {
      home: { position: vec2(0, totemOffset), radius: totemRadius },
      away: { position: vec2(0, -totemOffset), radius: totemRadius },
    },
  };
}

export function getCenterLineEndpoints(arena: Arena): [Vec2, Vec2] {
  return [
    vec2(-arena.radius, 0),
    vec2(arena.radius, 0),
  ];
}
