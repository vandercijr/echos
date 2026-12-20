import { AudioManager } from './audio-manager';
import { SoundCueName } from './sound-config';
import { Vec2 } from '@/physics/vector';
import { computePan } from './spatial-audio';

export type GameSoundEvent =
  | { type: 'ball_bounce'; position: Vec2 }
  | { type: 'wall_hit'; position: Vec2 }
  | { type: 'totem_hit'; position: Vec2 }
  | { type: 'player_move'; position: Vec2 }
  | { type: 'possession'; position: Vec2 }
  | { type: 'match_start' }
  | { type: 'period_end' }
  | { type: 'goal'; position: Vec2 };

const EVENT_TO_CUE: Record<GameSoundEvent['type'], SoundCueName> = {
  ball_bounce: 'ballBounce',
  wall_hit: 'wallHit',
  totem_hit: 'totemHit',
  player_move: 'playerMove',
  possession: 'possession',
  match_start: 'matchStart',
  period_end: 'periodEnd',
  goal: 'goal',
};

export function playSoundEvent(
  audio: AudioManager,
  event: GameSoundEvent,
  listenerPos: Vec2,
): void {
  const cue = EVENT_TO_CUE[event.type];
  const pan = 'position' in event ? computePan(event.position, listenerPos) : 0;
  audio.play(cue, pan);
}
