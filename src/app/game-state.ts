import { Arena, createArena } from '@/game/arena';
import { Ball, createBall } from '@/game/ball';
import { Player, createTeamPlayers } from '@/game/player';
import { MatchState, createMatch, startMatch } from '@/game/match';
import { RippleEffect } from '@/rendering/effects-renderer';
import { TeamId } from '@/game/teams';

export interface TotemGlow {
  team: TeamId;
  startTime: number;
  duration: number;
  color: string;
}

export interface ScoreFlash {
  team: TeamId;
  startTime: number;
  duration: number;
  points: number;
}

export interface GameState {
  arena: Arena;
  ball: Ball;
  players: Player[];
  match: MatchState;
  controlledPlayerId: number;
  ripples: RippleEffect[];
  totemGlows: TotemGlow[];
  scoreFlash: ScoreFlash | null;
  kickoffTimer: number;
  lastScoringTeam: TeamId | null;
}

export function createInitialState(): GameState {
  const homePlayers = createTeamPlayers('home');
  const awayPlayers = createTeamPlayers('away');

  return {
    arena: createArena(),
    ball: createBall(),
    players: [...homePlayers, ...awayPlayers],
    match: startMatch(createMatch()),
    controlledPlayerId: 1,
    ripples: [],
    totemGlows: [],
    scoreFlash: null,
    kickoffTimer: 0,
    lastScoringTeam: null,
  };
}
