export interface Vec2 {
  x: number;
  y: number;
}

export interface ClientJoinMsg {
  type: 'join';
  room: string;
  name: string;
}

export interface ClientCreateMsg {
  type: 'create';
  name: string;
}

export interface ClientInputMsg {
  type: 'input';
  dir: Vec2;
  switchPlayer: boolean;
}

export type ClientMsg = ClientJoinMsg | ClientCreateMsg | ClientInputMsg;

export interface Score {
  home: number;
  away: number;
}

export type TeamId = 'home' | 'away';
export type MatchPhase = 'pre_match' | 'playing' | 'period_break' | 'ended';

export interface NetPlayerState {
  id: number;
  team: TeamId;
  x: number;
  y: number;
}

export interface ServerMsg {
  type: string;
  [key: string]: unknown;
}
