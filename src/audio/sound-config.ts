export interface SoundCue {
  frequency: number;
  duration: number;
  type: OscillatorType;
  gain: number;
}

export const SOUND_CUES = {
  ballBounce: { frequency: 220, duration: 0.08, type: 'sine' as OscillatorType, gain: 0.4 },
  wallHit: { frequency: 180, duration: 0.12, type: 'triangle' as OscillatorType, gain: 0.5 },
  totemHit: { frequency: 440, duration: 0.3, type: 'square' as OscillatorType, gain: 0.6 },
  playerMove: { frequency: 100, duration: 0.05, type: 'sine' as OscillatorType, gain: 0.15 },
  possession: { frequency: 330, duration: 0.1, type: 'sine' as OscillatorType, gain: 0.3 },
  matchStart: { frequency: 660, duration: 0.5, type: 'sine' as OscillatorType, gain: 0.5 },
  periodEnd: { frequency: 520, duration: 0.4, type: 'triangle' as OscillatorType, gain: 0.5 },
  goal: { frequency: 880, duration: 0.6, type: 'sine' as OscillatorType, gain: 0.7 },
} as const;

export type SoundCueName = keyof typeof SOUND_CUES;
