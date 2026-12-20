import { Vec2 } from '@/physics/vector';
import { ARENA_RADIUS } from '@/game/arena';

export function computePan(sourcePos: Vec2, listenerPos: Vec2): number {
  const dx = sourcePos.x - listenerPos.x;
  return Math.max(-1, Math.min(1, dx / ARENA_RADIUS));
}
