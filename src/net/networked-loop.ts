import { GameClient } from './client';
import { ServerMsg, ServerStateMsg, ServerGoalMsg } from './protocol';
import { CanvasRenderer } from '@/rendering/canvas-renderer';
import { AudioManager } from '@/audio/audio-manager';
import { drawArena } from '@/rendering/arena-renderer';
import { drawPlayers } from '@/rendering/player-renderer';
import { drawBall } from '@/rendering/ball-renderer';
import { drawRipples } from '@/rendering/effects-renderer';
import { drawHud } from '@/ui/hud';
import { createArena } from '@/game/arena';
import { createBall, Ball } from '@/game/ball';
import { Player, PLAYER_RADIUS } from '@/game/player';
import { MatchState } from '@/game/match';
import { TeamId, TEAMS } from '@/game/teams';
import { KeyboardControls } from '@/input/keyboard-controls';
import { InputManager } from '@/input/input-manager';
import { Vec2, vec2, distance, length, sub } from '@/physics/vector';
import { TotemGlow, ScoreFlash } from '@/app/game-state';
import { RippleEffect } from '@/rendering/effects-renderer';
import { ARENA_RADIUS } from '@/game/arena';

export class NetworkedLoop {
  private running = false;
  private arena = createArena();
  private ball: Ball = createBall();
  private players: Player[] = [];
  private match: MatchState = { phase: 'pre_match', period: 1, clock: 360, score: { home: 0, away: 0 } };
  private controlledPlayerId = 1;
  private ripples: RippleEffect[] = [];
  private totemGlows: TotemGlow[] = [];
  private scoreFlash: ScoreFlash | null = null;
  private input: InputManager;
  private prevBallVel: Vec2 = vec2(0, 0);

  constructor(
    private client: GameClient,
    private audio: AudioManager,
    private renderer: CanvasRenderer,
    keyboard: KeyboardControls,
  ) {
    this.input = new InputManager(keyboard);

    for (let i = 0; i < 6; i++) {
      this.players.push({
        id: i,
        team: i < 3 ? 'home' : 'away',
        position: vec2(0, 0),
        velocity: vec2(0, 0),
        radius: PLAYER_RADIUS,
        hasBall: false,
        stepCount: 0,
      });
    }

    client.onMessage((msg) => this.handleServerMsg(msg));
  }

  setTeam(team: TeamId): void {
    this.controlledPlayerId = team === 'home' ? 1 : 4;
  }

  start(): void {
    this.running = true;
    this.audio.play('matchStart');
    requestAnimationFrame((t) => this.frame(t));
  }

  stop(): void {
    this.running = false;
  }

  private frame(_now: number): void {
    if (!this.running) return;

    try {
      this.sendInput();
      this.pruneEffects();
      this.render(_now / 1000);
      this.input.consumeFrame();
    } catch (err) {
      console.error('[ECHOS NET] frame error:', err);
    }

    requestAnimationFrame((t) => this.frame(t));
  }

  private sendInput(): void {
    const dir = this.input.getMovementDirection();
    const switchPlayer = this.input.isSwitchPlayerPressed();

    this.client.send({
      type: 'input',
      dir: { x: dir.x, y: dir.y },
      switchPlayer,
    });
  }

  private handleServerMsg(msg: ServerMsg): void {
    switch (msg.type) {
      case 'state':
        this.applyState(msg as ServerStateMsg);
        break;
      case 'goal':
        this.handleGoal(msg as ServerGoalMsg);
        break;
    }
  }

  private applyState(msg: ServerStateMsg): void {
    const newBallPos = vec2(msg.ball.x, msg.ball.y);
    const newBallVel = vec2(msg.ball.vx, msg.ball.vy);

    this.detectSounds(newBallPos, newBallVel);

    this.prevBallVel = newBallVel;
    this.ball.position = newBallPos;
    this.ball.velocity = newBallVel;

    for (const np of msg.players) {
      const p = this.players.find(x => x.id === np.id);
      if (p) {
        p.position = vec2(np.x, np.y);
        p.team = np.team;
      }
    }

    this.match.score = msg.score;
    this.match.clock = msg.clock;
    this.match.period = msg.period;
    this.match.phase = msg.phase;
    this.controlledPlayerId = msg.controlledId;
  }

  private detectSounds(newPos: Vec2, newVel: Vec2): void {
    const velChange = length(sub(newVel, this.prevBallVel));

    if (velChange < 0.5) return;

    const listener = this.players.find(p => p.id === this.controlledPlayerId);
    const listenerX = listener?.position.x ?? 0;
    const pan = Math.max(-1, Math.min(1, (newPos.x - listenerX) / ARENA_RADIUS));

    const distFromCenter = length(newPos);
    const nearWall = distFromCenter > ARENA_RADIUS * 0.7;

    let nearPlayer = false;
    for (const p of this.players) {
      if (distance(p.position, newPos) < 2.0) {
        nearPlayer = true;
        break;
      }
    }

    if (nearWall) {
      this.audio.play('wallHit', pan);
    } else if (nearPlayer) {
      this.audio.play('ballBounce', pan);
    } else if (velChange > 2.0) {
      this.audio.play('ballBounce', pan);
    }
  }

  private handleGoal(msg: ServerGoalMsg): void {
    const now = performance.now() / 1000;
    const color = msg.scoringTeam === 'home' ? TEAMS.home.color : TEAMS.away.color;
    const totemTeam: TeamId = msg.scoringTeam === 'home' ? 'away' : 'home';

    this.totemGlows.push({ team: totemTeam, startTime: now, duration: 1.5, color });
    this.scoreFlash = { team: msg.scoringTeam, startTime: now, duration: 2.0, points: msg.points };

    this.ripples.push(
      { position: { ...this.arena.totems[totemTeam].position }, startTime: now, duration: 0.5, maxRadius: 2.0, color },
    );

    this.match.score = msg.score;
    this.audio.playGoalFanfare();
  }

  private pruneEffects(): void {
    const now = performance.now() / 1000;
    this.ripples = this.ripples.filter(r => now - r.startTime < r.duration);
    this.totemGlows = this.totemGlows.filter(g => now - g.startTime < g.duration);
    if (this.scoreFlash && now - this.scoreFlash.startTime >= this.scoreFlash.duration) {
      this.scoreFlash = null;
    }
  }

  private render(now: number): void {
    this.renderer.clear();
    drawArena(this.renderer, this.arena, this.totemGlows, now);
    drawRipples(this.renderer, this.ripples, now);
    drawPlayers(this.renderer, this.players, this.controlledPlayerId);
    drawBall(this.renderer, this.ball);

    const rect = this.renderer.context.canvas.getBoundingClientRect();
    drawHud(this.renderer.context, this.match, rect.width, rect.height, this.scoreFlash, now);
  }
}
