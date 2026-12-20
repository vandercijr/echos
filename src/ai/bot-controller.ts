import { Vec2, vec2, sub, normalize, length, add, scale, distance, lerp } from '@/physics/vector';
import { Player, PLAYER_MAX_SPEED } from '@/game/player';
import { Ball } from '@/game/ball';
import { Arena } from '@/game/arena';
import { TeamId } from '@/game/teams';
import { applyVelocity } from '@/physics/movement';
import { constrainCircleToEdges } from '@/physics/collision';

const BOT_SPEED = PLAYER_MAX_SPEED * 0.65;
const SUPPORT_SPEED = BOT_SPEED * 0.75;
const ARRIVE_SLOWDOWN = 1.5;
const STEERING_SMOOTHING = 0.08;

type BotRole = 'chaser' | 'attacker' | 'defender';

interface BotState {
  currentDir: Vec2;
}

const botStates = new Map<number, BotState>();

function getState(id: number): BotState {
  let s = botStates.get(id);
  if (!s) {
    s = { currentDir: vec2(0, 0) };
    botStates.set(id, s);
  }
  return s;
}

function assignRoles(players: Player[], ball: Ball, ownTotem: Vec2): { player: Player; role: BotRole }[] {
  const ballOnOwnSide = Math.sign(ball.position.y) === Math.sign(ownTotem.y);

  const sorted = [...players].sort(
    (a, b) => distance(a.position, ball.position) - distance(b.position, ball.position),
  );

  if (ballOnOwnSide) {
    return [
      { player: sorted[0], role: 'chaser' },
      { player: sorted[1], role: 'defender' },
      { player: sorted[2], role: 'attacker' },
    ];
  }

  return [
    { player: sorted[0], role: 'chaser' },
    { player: sorted[1], role: 'attacker' },
    { player: sorted[2], role: 'defender' },
  ];
}

function steerToward(state: BotState, target: Vec2, from: Vec2, maxSpeed: number): Vec2 {
  const diff = sub(target, from);
  const dist = length(diff);

  if (dist < 0.05) {
    state.currentDir = vec2(0, 0);
    return vec2(0, 0);
  }

  const desired = normalize(diff);
  const speed = dist < ARRIVE_SLOWDOWN
    ? maxSpeed * (dist / ARRIVE_SLOWDOWN)
    : maxSpeed;

  const smoothed = lerp(state.currentDir, desired, STEERING_SMOOTHING);
  const smoothedLen = length(smoothed);
  const dir = smoothedLen > 0 ? normalize(smoothed) : desired;

  state.currentDir = dir;
  return scale(dir, speed);
}

function getChaserTarget(ball: Ball, opponentTotem: Vec2, playerPos: Vec2): Vec2 {
  const distToBall = distance(playerPos, ball.position);

  if (distToBall < 1.5) {
    const pushDir = normalize(sub(opponentTotem, ball.position));
    return add(ball.position, scale(pushDir, -0.3));
  }

  const ballSpeed = length(ball.velocity);
  if (ballSpeed > 1) {
    const predictedPos = add(ball.position, scale(ball.velocity, 0.3));
    return predictedPos;
  }

  return ball.position;
}

function getDefenderTarget(ball: Ball, ownTotem: Vec2): Vec2 {
  const totemToBall = sub(ball.position, ownTotem);
  const dist = length(totemToBall);

  if (dist < 0.1) {
    return add(ownTotem, vec2(0, Math.sign(ownTotem.y) * -1.5));
  }

  const dir = normalize(totemToBall);
  const guardDist = Math.min(dist * 0.5, 3.0);
  return add(ownTotem, scale(dir, guardDist));
}

function getAttackerTarget(ball: Ball, opponentTotem: Vec2, playerPos: Vec2, ownTotem: Vec2): Vec2 {
  const ballToTotem = sub(opponentTotem, ball.position);
  const perpendicular = vec2(-ballToTotem.y, ballToTotem.x);
  const perpDir = normalize(perpendicular);

  const side = playerPos.x > ball.position.x ? 1 : -1;
  const flankPos = add(
    scale(add(ball.position, opponentTotem), 0.5),
    scale(perpDir, side * 3.0),
  );

  const yBias = (ownTotem.y + opponentTotem.y) * 0.5;
  return vec2(flankPos.x, flankPos.y * 0.7 + yBias * 0.3);
}

function clampToArena(pos: Vec2, arenaRadius: number): Vec2 {
  const dist = length(pos);
  if (dist > arenaRadius * 0.88) {
    return scale(normalize(pos), arenaRadius * 0.88);
  }
  return pos;
}

export function updateBotPlayers(
  players: Player[],
  team: TeamId,
  ball: Ball,
  arena: Arena,
  dt: number,
): void {
  const botPlayers = players.filter((p) => p.team === team);
  if (botPlayers.length === 0) return;

  const ownTotem = arena.totems[team].position;
  const opponentTeam: TeamId = team === 'home' ? 'away' : 'home';
  const opponentTotem = arena.totems[opponentTeam].position;

  const assignments = assignRoles(botPlayers, ball, ownTotem);

  for (const { player, role } of assignments) {
    const state = getState(player.id);
    let target: Vec2;

    switch (role) {
      case 'chaser':
        target = getChaserTarget(ball, opponentTotem, player.position);
        break;
      case 'attacker':
        target = getAttackerTarget(ball, opponentTotem, player.position, ownTotem);
        break;
      case 'defender':
        target = getDefenderTarget(ball, ownTotem);
        break;
    }

    target = clampToArena(target, arena.radius);

    const speed = role === 'chaser' ? BOT_SPEED : SUPPORT_SPEED;
    player.velocity = steerToward(state, target, player.position, speed);
    player.position = applyVelocity(player.position, player.velocity, dt);
    player.position = constrainCircleToEdges(player.position, player.radius, arena.edges);
  }
}
