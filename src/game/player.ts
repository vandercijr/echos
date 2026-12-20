import { Vec2, vec2 } from '@/physics/vector';
import { TeamId } from './teams';

export const PLAYER_RADIUS = 0.45;
export const PLAYER_MAX_SPEED = 5.0;
export const PLAYERS_PER_TEAM = 3;

export interface Player {
  id: number;
  team: TeamId;
  position: Vec2;
  velocity: Vec2;
  radius: number;
  hasBall: boolean;
  stepCount: number;
}

export function createPlayer(id: number, team: TeamId, position: Vec2): Player {
  return {
    id,
    team,
    position,
    velocity: vec2(0, 0),
    radius: PLAYER_RADIUS,
    hasBall: false,
    stepCount: 0,
  };
}

function getStartingPositions(team: TeamId): Vec2[] {
  const ySign = team === 'home' ? 1 : -1;
  return [
    vec2(-2.5, 3.5 * ySign),
    vec2(0, 5.0 * ySign),
    vec2(2.5, 3.5 * ySign),
  ];
}

export function createTeamPlayers(team: TeamId): Player[] {
  const baseId = team === 'home' ? 0 : PLAYERS_PER_TEAM;
  const positions = getStartingPositions(team);
  return positions.map((pos, i) => createPlayer(baseId + i, team, pos));
}

export function resetPlayersToStarting(players: Player[]): void {
  for (const player of players) {
    const positions = getStartingPositions(player.team);
    const baseId = player.team === 'home' ? 0 : PLAYERS_PER_TEAM;
    const index = player.id - baseId;
    player.position = positions[index];
    player.velocity = vec2(0, 0);
    player.hasBall = false;
    player.stepCount = 0;
  }
}
