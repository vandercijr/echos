export type TeamId = 'home' | 'away';

export interface TeamConfig {
  id: TeamId;
  name: string;
  color: string;
}

export const TEAMS: Record<TeamId, TeamConfig> = {
  home: { id: 'home', name: 'Home', color: '#00e5ff' },
  away: { id: 'away', name: 'Away', color: '#ffab00' },
};

export function getOpponent(team: TeamId): TeamId {
  return team === 'home' ? 'away' : 'home';
}
