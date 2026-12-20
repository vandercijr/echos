import { describe, it, expect } from 'vitest';
import { isStepLimitExceeded, MAX_STEPS_WITH_BALL } from '@/game/rules';

describe('rules', () => {
  it('step limit not exceeded at max steps', () => {
    expect(isStepLimitExceeded(MAX_STEPS_WITH_BALL)).toBe(false);
  });

  it('step limit exceeded above max', () => {
    expect(isStepLimitExceeded(MAX_STEPS_WITH_BALL + 1)).toBe(true);
  });
});
