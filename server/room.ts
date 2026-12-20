import { WebSocket } from 'ws';
import { Vec2, TeamId, ClientMsg, Score, MatchPhase } from './protocol.js';

const ARENA_RADIUS = 9.0;
const TOTEM_OFFSET = ARENA_RADIUS * 0.8;
const TOTEM_RADIUS = 0.75;
const BALL_RADIUS = 0.3;
const BALL_FRICTION = 2.0;
const BALL_RESTITUTION = 0.75;
const PLAYER_RADIUS = 0.45;
const PLAYER_MAX_SPEED = 5.0;
const PERIOD_DURATION = 360;
const TOTAL_PERIODS = 2;
const TICK_RATE = 30;
const TICK_DT = 1 / TICK_RATE;
const KICKOFF_DELAY = 1.5;

interface OctEdge {
  sx: number; sy: number; ex: number; ey: number; nx: number; ny: number;
}

function buildOctagonEdges(): OctEdge[] {
  const edges: OctEdge[] = [];
  const verts: Vec2[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
    verts.push({ x: ARENA_RADIUS * Math.cos(a), y: ARENA_RADIUS * Math.sin(a) });
  }
  for (let i = 0; i < 8; i++) {
    const s = verts[i];
    const e = verts[(i + 1) % 8];
    const dx = e.x - s.x;
    const dy = e.y - s.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    edges.push({ sx: s.x, sy: s.y, ex: e.x, ey: e.y, nx: -dy / len, ny: dx / len });
  }
  return edges;
}

const ARENA_EDGES = buildOctagonEdges();

interface PlayerState {
  id: number;
  team: TeamId;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface BallState {
  x: number; y: number; vx: number; vy: number;
  touchedWall: boolean;
  lastTeam: TeamId | null;
}

interface Participant {
  ws: WebSocket;
  name: string;
  team: TeamId;
  dir: Vec2;
  switchPlayer: boolean;
  controlledId: number;
}

function startingPositions(team: TeamId): Vec2[] {
  const ys = team === 'home' ? 1 : -1;
  return [
    { x: -2.5, y: 3.5 * ys },
    { x: 0, y: 5.0 * ys },
    { x: 2.5, y: 3.5 * ys },
  ];
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function dot(ax: number, ay: number, bx: number, by: number): number {
  return ax * bx + ay * by;
}

function constrainToEdges(px: number, py: number, radius: number): { x: number; y: number } {
  let x = px;
  let y = py;
  for (const edge of ARENA_EDGES) {
    const dx = x - edge.sx;
    const dy = y - edge.sy;
    const ex = edge.ex - edge.sx;
    const ey = edge.ey - edge.sy;
    const eLenSq = ex * ex + ey * ey;
    if (eLenSq === 0) continue;
    let t = (dx * ex + dy * ey) / eLenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = edge.sx + ex * t;
    const cy = edge.sy + ey * t;
    const d = dist(x, y, cx, cy);
    if (d < radius) {
      const nx = d > 0 ? (x - cx) / d : edge.nx;
      const ny = d > 0 ? (y - cy) / d : edge.ny;
      x += nx * (radius - d);
      y += ny * (radius - d);
    }
  }
  return { x, y };
}

export class Room {
  code: string;
  participants: Participant[] = [];
  players: PlayerState[] = [];
  ball: BallState = { x: 0, y: 0, vx: 0, vy: 0, touchedWall: false, lastTeam: null };
  score: Score = { home: 0, away: 0 };
  clock = PERIOD_DURATION;
  period = 1;
  phase: MatchPhase = 'pre_match';
  kickoffTimer = 0;
  lastScoringTeam: TeamId | null = null;
  private interval: ReturnType<typeof setInterval> | null = null;
  private pendingSounds: { cue: string; x: number; y: number }[] = [];

  constructor(code: string) {
    this.code = code;
  }

  addParticipant(ws: WebSocket, name: string): TeamId | null {
    if (this.participants.length >= 2) return null;
    const team: TeamId = this.participants.length === 0 ? 'home' : 'away';
    const baseId = team === 'home' ? 0 : 3;
    this.participants.push({ ws, name, team, dir: { x: 0, y: 0 }, switchPlayer: false, controlledId: baseId + 1 });
    return team;
  }

  isFull(): boolean {
    return this.participants.length === 2;
  }

  start(): void {
    this.resetAll();
    this.phase = 'playing';

    for (const p of this.participants) {
      this.send(p.ws, {
        type: 'start',
        yourTeam: p.team,
        homeName: this.participants.find(x => x.team === 'home')!.name,
        awayName: this.participants.find(x => x.team === 'away')!.name,
      });
    }

    this.interval = setInterval(() => this.tick(), 1000 / TICK_RATE);
  }

  handleInput(ws: WebSocket, dir: Vec2, switchPlayer: boolean): void {
    const p = this.participants.find(x => x.ws === ws);
    if (!p) return;
    p.dir = dir;
    p.switchPlayer = switchPlayer;
  }

  removeParticipant(ws: WebSocket): boolean {
    const idx = this.participants.findIndex(x => x.ws === ws);
    if (idx >= 0) this.participants.splice(idx, 1);
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    for (const p of this.participants) {
      this.send(p.ws, { type: 'error', msg: 'Opponent disconnected' });
    }
    return this.participants.length === 0;
  }

  private resetAll(): void {
    this.players = [];
    for (const team of ['home', 'away'] as TeamId[]) {
      const baseId = team === 'home' ? 0 : 3;
      const positions = startingPositions(team);
      for (let i = 0; i < 3; i++) {
        this.players.push({ id: baseId + i, team, x: positions[i].x, y: positions[i].y, vx: 0, vy: 0 });
      }
    }
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, touchedWall: false, lastTeam: null };
  }

  private resetAfterGoal(): void {
    for (const pl of this.players) {
      const positions = startingPositions(pl.team);
      const baseId = pl.team === 'home' ? 0 : 3;
      const idx = pl.id - baseId;
      pl.x = positions[idx].x;
      pl.y = positions[idx].y;
      pl.vx = 0;
      pl.vy = 0;
    }
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, touchedWall: false, lastTeam: null };
  }

  private tick(): void {
    if (this.phase !== 'playing') return;

    if (this.kickoffTimer > 0) {
      this.kickoffTimer -= TICK_DT;
      if (this.kickoffTimer <= 0) {
        this.performKickoff();
      }
      this.clock = Math.max(0, this.clock - TICK_DT);
      this.broadcastState();
      return;
    }

    for (const p of this.participants) {
      if (p.switchPlayer) {
        const teamPlayers = this.players.filter(x => x.team === p.team).sort((a, b) => a.id - b.id);
        const curIdx = teamPlayers.findIndex(x => x.id === p.controlledId);
        p.controlledId = teamPlayers[(curIdx + 1) % teamPlayers.length].id;
        p.switchPlayer = false;
      }

      const controlled = this.players.find(x => x.id === p.controlledId);
      if (controlled) {
        const len = Math.sqrt(p.dir.x * p.dir.x + p.dir.y * p.dir.y);
        if (len > 0) {
          controlled.vx = (p.dir.x / len) * PLAYER_MAX_SPEED;
          controlled.vy = (p.dir.y / len) * PLAYER_MAX_SPEED;
        } else {
          controlled.vx = 0;
          controlled.vy = 0;
        }
        controlled.x += controlled.vx * TICK_DT;
        controlled.y += controlled.vy * TICK_DT;
        const clamped = constrainToEdges(controlled.x, controlled.y, PLAYER_RADIUS);
        controlled.x = clamped.x;
        controlled.y = clamped.y;
      }
    }

    this.updateBall();
    this.checkTotemCollisions();

    this.clock = Math.max(0, this.clock - TICK_DT);
    if (this.clock <= 0) {
      if (this.period < TOTAL_PERIODS) {
        this.period++;
        this.clock = PERIOD_DURATION;
        this.resetAfterGoal();
      } else {
        this.phase = 'ended';
        if (this.interval) { clearInterval(this.interval); this.interval = null; }
      }
    }

    this.broadcastState();
  }

  private updateBall(): void {
    const speed = Math.sqrt(this.ball.vx * this.ball.vx + this.ball.vy * this.ball.vy);
    if (speed > 0.01) {
      const friction = BALL_FRICTION * TICK_DT;
      const newSpeed = Math.max(0, speed - friction);
      const ratio = newSpeed / speed;
      this.ball.vx *= ratio;
      this.ball.vy *= ratio;
    } else {
      this.ball.vx = 0;
      this.ball.vy = 0;
    }

    this.ball.x += this.ball.vx * TICK_DT;
    this.ball.y += this.ball.vy * TICK_DT;

    for (const pl of this.players) {
      const d = dist(this.ball.x, this.ball.y, pl.x, pl.y);
      const minDist = BALL_RADIUS + PLAYER_RADIUS;
      if (d < minDist && d > 0) {
        const nx = (this.ball.x - pl.x) / d;
        const ny = (this.ball.y - pl.y) / d;
        const pen = minDist - d;
        this.ball.x += nx * pen;
        this.ball.y += ny * pen;

        const plSpeed = Math.sqrt(pl.vx * pl.vx + pl.vy * pl.vy);
        const pushDot = pl.vx * nx + pl.vy * ny;

        if (plSpeed > 0.5 && pushDot > 0) {
          const pushForce = 6.0;
          this.ball.vx = nx * pushDot * pushForce / plSpeed;
          this.ball.vy = ny * pushDot * pushForce / plSpeed;
        } else {
          const dn = 2 * dot(this.ball.vx, this.ball.vy, nx, ny);
          this.ball.vx = (this.ball.vx - dn * nx) * BALL_RESTITUTION;
          this.ball.vy = (this.ball.vy - dn * ny) * BALL_RESTITUTION;
          const ballSpeed = Math.sqrt(this.ball.vx * this.ball.vx + this.ball.vy * this.ball.vy);
          if (ballSpeed < 1.0) {
            this.ball.vx = nx * 2.0;
            this.ball.vy = ny * 2.0;
          }
        }

        this.ball.lastTeam = pl.team;
        this.pendingSounds.push({ cue: 'ballBounce', x: this.ball.x, y: this.ball.y });
      }
    }

    for (const edge of ARENA_EDGES) {
      const dx = this.ball.x - edge.sx;
      const dy = this.ball.y - edge.sy;
      const ex = edge.ex - edge.sx;
      const ey = edge.ey - edge.sy;
      const edgeLenSq = ex * ex + ey * ey;
      let t = (dx * ex + dy * ey) / edgeLenSq;
      t = Math.max(0, Math.min(1, t));
      const cx = edge.sx + ex * t;
      const cy = edge.sy + ey * t;
      const d = dist(this.ball.x, this.ball.y, cx, cy);
      if (d < BALL_RADIUS) {
        const pen = BALL_RADIUS - d;
        const nx = d > 0 ? (this.ball.x - cx) / d : edge.nx;
        const ny = d > 0 ? (this.ball.y - cy) / d : edge.ny;
        this.ball.x += nx * pen;
        this.ball.y += ny * pen;
        const dn = 2 * dot(this.ball.vx, this.ball.vy, nx, ny);
        this.ball.vx = (this.ball.vx - dn * nx) * BALL_RESTITUTION;
        this.ball.vy = (this.ball.vy - dn * ny) * BALL_RESTITUTION;
        this.ball.touchedWall = true;
        this.pendingSounds.push({ cue: 'wallHit', x: this.ball.x, y: this.ball.y });
      }
    }

    const ballClamped = constrainToEdges(this.ball.x, this.ball.y, BALL_RADIUS);
    this.ball.x = ballClamped.x;
    this.ball.y = ballClamped.y;

    const ballDist = Math.sqrt(this.ball.x * this.ball.x + this.ball.y * this.ball.y);
    if (ballDist > ARENA_RADIUS) {
      this.ball.x = 0;
      this.ball.y = 0;
      this.ball.vx = 0;
      this.ball.vy = 0;
    }
  }

  private checkTotemCollisions(): void {
    const totems: { team: TeamId; x: number; y: number }[] = [
      { team: 'home', x: 0, y: TOTEM_OFFSET },
      { team: 'away', x: 0, y: -TOTEM_OFFSET },
    ];
    for (const totem of totems) {
      const d = dist(this.ball.x, this.ball.y, totem.x, totem.y);
      if (d < BALL_RADIUS + TOTEM_RADIUS) {
        if (this.ball.lastTeam && this.ball.lastTeam !== totem.team) {
          const pts = this.ball.touchedWall ? 2 : 1;
          this.score[this.ball.lastTeam] += pts;
          this.lastScoringTeam = this.ball.lastTeam;

          this.broadcast({
            type: 'goal',
            scoringTeam: this.ball.lastTeam,
            points: pts,
            score: { ...this.score },
          });

          this.resetAfterGoal();
          this.kickoffTimer = KICKOFF_DELAY;
          return;
        }
        this.ball.x = 0; this.ball.y = 0;
        this.ball.vx = 0; this.ball.vy = 0;
        this.ball.touchedWall = false;
        this.ball.lastTeam = null;
      }
    }
  }

  private performKickoff(): void {
    const dir = this.lastScoringTeam === 'home' ? -1 : 1;
    const angle = (Math.random() - 0.5) * 0.6;
    const speed = 4.0;
    this.ball = {
      x: 0, y: 0,
      vx: Math.sin(angle) * speed,
      vy: dir * Math.cos(angle) * speed,
      touchedWall: false, lastTeam: null,
    };
  }

  private broadcastState(): void {
    const sounds = this.pendingSounds;
    this.pendingSounds = [];

    for (const p of this.participants) {
      this.send(p.ws, {
        type: 'state',
        ball: { x: this.ball.x, y: this.ball.y, vx: this.ball.vx, vy: this.ball.vy },
        players: this.players.map(pl => ({ id: pl.id, team: pl.team, x: pl.x, y: pl.y })),
        score: this.score,
        clock: this.clock,
        period: this.period,
        phase: this.phase,
        controlledId: p.controlledId,
        sounds,
      });
    }
  }

  private broadcast(msg: Record<string, unknown>): void {
    const data = JSON.stringify(msg);
    for (const p of this.participants) {
      if (p.ws.readyState === p.ws.OPEN) p.ws.send(data);
    }
  }

  private send(ws: WebSocket, msg: Record<string, unknown>): void {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  }
}
