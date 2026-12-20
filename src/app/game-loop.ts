import { GameState } from './game-state';
import { EffectsController } from './effects-controller';
import { InputManager } from '@/input/input-manager';
import { AudioManager } from '@/audio/audio-manager';
import { CanvasRenderer } from '@/rendering/canvas-renderer';
import { drawArena } from '@/rendering/arena-renderer';
import { drawPlayers } from '@/rendering/player-renderer';
import { drawBall } from '@/rendering/ball-renderer';
import { drawRipples } from '@/rendering/effects-renderer';
import { drawHud } from '@/ui/hud';
import { tickClock } from '@/game/match';
import { PLAYER_MAX_SPEED, resetPlayersToStarting } from '@/game/player';
import { updateBallPosition, resolveBallEdgeCollision, resolveBallPlayerCollision } from '@/physics/ball-physics';
import { applyVelocity } from '@/physics/movement';
import { circleVsCircle, constrainCircleToEdges } from '@/physics/collision';
import { ARENA_RADIUS } from '@/game/arena';
import { evaluateGoal, applyGoal } from '@/game/scoring';
import { resetBall } from '@/game/ball';
import { scale, vec2, length } from '@/physics/vector';
import { updateBotPlayers } from '@/ai/bot-controller';

const KICKOFF_DELAY = 1.5;
const FIXED_DT = 1 / 60;

export class GameLoop {
  private running = false;
  private accumulator = 0;
  private lastTime = 0;
  private state: GameState;
  private fx: EffectsController;

  constructor(
    state: GameState,
    private input: InputManager,
    audio: AudioManager,
    private renderer: CanvasRenderer,
  ) {
    this.state = state;
    this.fx = new EffectsController(audio);
  }

  start(): void {
    this.running = true;
    this.lastTime = performance.now();
    this.fx.matchStart();
    requestAnimationFrame((t) => this.frame(t));
  }

  stop(): void {
    this.running = false;
  }

  private frame(now: number): void {
    if (!this.running) return;

    try {
      const frameTime = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;
      this.accumulator += frameTime;

      while (this.accumulator >= FIXED_DT) {
        this.update(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      this.render(now / 1000);
      this.input.consumeFrame();
    } catch (err) {
      console.error('[ECHOS] frame error:', err);
    }

    requestAnimationFrame((t) => this.frame(t));
  }

  private getListenerPos() {
    const p = this.state.players.find((p) => p.id === this.state.controlledPlayerId);
    return p?.position ?? vec2(0, 0);
  }

  private update(dt: number): void {
    if (this.state.kickoffTimer > 0) {
      this.state.kickoffTimer -= dt;
      if (this.state.kickoffTimer <= 0) {
        this.performKickoff();
      }
      this.state.match = tickClock(this.state.match, dt);
      this.fx.prune();
      return;
    }

    this.handleSwitchPlayer();
    this.updateControlledPlayer(dt);
    this.updateBotTeam(dt);
    this.updateBall(dt);
    this.checkTotemCollisions();
    this.state.match = tickClock(this.state.match, dt);
    this.fx.prune();
  }

  private handleSwitchPlayer(): void {
    if (!this.input.isSwitchPlayerPressed()) return;

    const teamPlayers = this.state.players
      .filter((p) => p.team === 'home')
      .sort((a, b) => a.id - b.id);

    const currentIndex = teamPlayers.findIndex((p) => p.id === this.state.controlledPlayerId);
    const nextIndex = (currentIndex + 1) % teamPlayers.length;
    this.state.controlledPlayerId = teamPlayers[nextIndex].id;
    this.fx.playSound('possession', teamPlayers[nextIndex].position, this.getListenerPos());
  }

  private updateBotTeam(dt: number): void {
    updateBotPlayers(this.state.players, 'away', this.state.ball, this.state.arena, dt);
  }

  private updateControlledPlayer(dt: number): void {
    const dir = this.input.getMovementDirection();
    const player = this.state.players.find((p) => p.id === this.state.controlledPlayerId);
    if (!player) return;

    player.velocity = scale(dir, PLAYER_MAX_SPEED);
    player.position = applyVelocity(player.position, player.velocity, dt);
    player.position = constrainCircleToEdges(player.position, player.radius, this.state.arena.edges);
  }

  private updateBall(dt: number): void {
    const updated = updateBallPosition(this.state.ball, dt);
    this.state.ball = { ...this.state.ball, position: updated.position, velocity: updated.velocity };

    for (const player of this.state.players) {
      const result = resolveBallPlayerCollision(
        this.state.ball,
        { position: player.position, radius: player.radius },
        player.velocity,
      );
      if (result.hit) {
        this.state.ball = {
          ...result.ball,
          touchedWall: this.state.ball.touchedWall,
          lastTeamToTouch: player.team,
        };
        this.fx.ballBounce(player.position, this.getListenerPos());
      }
    }

    for (const edge of this.state.arena.edges) {
      const result = resolveBallEdgeCollision(this.state.ball, edge);
      if (result.hit) {
        this.state.ball = { ...result.ball, touchedWall: true, lastTeamToTouch: this.state.ball.lastTeamToTouch };
        this.fx.wallHit(this.state.ball.position, this.getListenerPos());
      }
    }

    this.state.ball.position = constrainCircleToEdges(
      this.state.ball.position, this.state.ball.radius, this.state.arena.edges,
    );

    if (length(this.state.ball.position) > ARENA_RADIUS) {
      this.state.ball.position = vec2(0, 0);
      this.state.ball.velocity = vec2(0, 0);
    }
  }

  private checkTotemCollisions(): void {
    for (const [team, totem] of Object.entries(this.state.arena.totems) as ['home' | 'away', typeof this.state.arena.totems.home][]) {
      const result = circleVsCircle(
        { position: this.state.ball.position, radius: this.state.ball.radius },
        { position: totem.position, radius: totem.radius },
      );

      if (result.hit) {
        const goal = evaluateGoal(this.state.ball, team);
        if (goal) {
          this.state.match.score = applyGoal(this.state.match.score, goal);
          this.fx.goal(goal.scoringTeam, goal.points, team, totem.position);

          this.state.ball = resetBall(this.state.ball);
          resetPlayersToStarting(this.state.players);
          this.state.kickoffTimer = KICKOFF_DELAY;
          this.state.lastScoringTeam = goal.scoringTeam;
          return;
        } else {
          this.fx.totemHit(totem.position, this.getListenerPos());
        }
        this.state.ball = resetBall(this.state.ball);
      }
    }
  }

  private performKickoff(): void {
    const direction = this.state.lastScoringTeam === 'home' ? -1 : 1;
    const angle = (Math.random() - 0.5) * 0.6;
    const speed = 4.0;
    this.state.ball = resetBall(this.state.ball);
    this.state.ball.velocity = vec2(
      Math.sin(angle) * speed,
      direction * Math.cos(angle) * speed,
    );
    this.fx.matchStart();
  }

  private render(now: number): void {
    this.renderer.clear();
    drawArena(this.renderer, this.state.arena, this.fx.totemGlows, now);
    drawRipples(this.renderer, this.fx.ripples, now);
    drawPlayers(this.renderer, this.state.players, this.state.controlledPlayerId);
    drawBall(this.renderer, this.state.ball);

    const rect = this.renderer.context.canvas.getBoundingClientRect();
    drawHud(this.renderer.context, this.state.match, rect.width, rect.height, this.fx.scoreFlash, now);
  }
}
