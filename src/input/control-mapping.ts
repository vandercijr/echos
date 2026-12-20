export type GameAction =
  | 'move_up'
  | 'move_down'
  | 'move_left'
  | 'move_right'
  | 'pass'
  | 'throw'
  | 'pause'
  | 'switch_player';

export const DEFAULT_KEY_MAP: Record<string, GameAction> = {
  ArrowUp: 'move_up',
  ArrowDown: 'move_down',
  ArrowLeft: 'move_left',
  ArrowRight: 'move_right',
  w: 'move_up',
  s: 'move_down',
  a: 'move_left',
  d: 'move_right',
  ' ': 'pass',
  Enter: 'throw',
  Escape: 'pause',
  Tab: 'switch_player',
};
