export const MAX_STEPS_WITH_BALL = 3;
export const PERIOD_DURATION = 360;
export const TOTAL_PERIODS = 2;
export const SEISMIC_STRIKES_PER_PLAY = 2;

export function isStepLimitExceeded(stepCount: number): boolean {
  return stepCount > MAX_STEPS_WITH_BALL;
}
