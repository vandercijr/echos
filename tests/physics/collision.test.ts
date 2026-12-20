import { describe, it, expect } from 'vitest';
import { circleVsCircle, circleVsEdge } from '@/physics/collision';
import { vec2 } from '@/physics/vector';

describe('circleVsCircle', () => {
  it('detects overlapping circles', () => {
    const a = { position: vec2(0, 0), radius: 1 };
    const b = { position: vec2(1.5, 0), radius: 1 };
    const result = circleVsCircle(a, b);
    expect(result.hit).toBe(true);
    expect(result.penetration).toBeCloseTo(0.5);
  });

  it('no collision when apart', () => {
    const a = { position: vec2(0, 0), radius: 1 };
    const b = { position: vec2(3, 0), radius: 1 };
    expect(circleVsCircle(a, b).hit).toBe(false);
  });
});

describe('circleVsEdge', () => {
  it('detects circle touching edge', () => {
    const circle = { position: vec2(0, 0.5), radius: 1 };
    const edge = {
      start: vec2(-5, 0),
      end: vec2(5, 0),
      normal: vec2(0, 1),
    };
    const result = circleVsEdge(circle, edge);
    expect(result.hit).toBe(true);
    expect(result.penetration).toBeCloseTo(0.5);
  });

  it('no collision when far from edge', () => {
    const circle = { position: vec2(0, 5), radius: 1 };
    const edge = {
      start: vec2(-5, 0),
      end: vec2(5, 0),
      normal: vec2(0, 1),
    };
    expect(circleVsEdge(circle, edge).hit).toBe(false);
  });
});
