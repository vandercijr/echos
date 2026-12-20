import { Vec2 } from '@/physics/vector';
import { TeamId } from '@/game/teams';
import { Score } from '@/game/scoring';
import { MatchPhase } from '@/game/match';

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

export interface ServerRoomCreatedMsg {
  type: 'room_created';
  code: string;
}

export interface ServerPlayerJoinedMsg {
  type: 'player_joined';
  name: string;
  team: TeamId;
}

export interface ServerStartMsg {
  type: 'start';
  yourTeam: TeamId;
  homeName: string;
  awayName: string;
}

export interface NetPlayerState {
  id: number;
  team: TeamId;
  x: number;
  y: number;
}

export interface NetSoundEvent {
  cue: string;
  x: number;
  y: number;
}

export interface ServerStateMsg {
  type: 'state';
  ball: { x: number; y: number; vx: number; vy: number };
  players: NetPlayerState[];
  score: Score;
  clock: number;
  period: number;
  phase: MatchPhase;
  controlledId: number;
  sounds: NetSoundEvent[];
}

export interface ServerGoalMsg {
  type: 'goal';
  scoringTeam: TeamId;
  points: number;
  score: Score;
}

export interface ServerErrorMsg {
  type: 'error';
  msg: string;
}

export interface ServerWaitingMsg {
  type: 'waiting';
  code: string;
}

export type ServerMsg =
  | ServerRoomCreatedMsg
  | ServerPlayerJoinedMsg
  | ServerStartMsg
  | ServerStateMsg
  | ServerGoalMsg
  | ServerErrorMsg
  | ServerWaitingMsg;
