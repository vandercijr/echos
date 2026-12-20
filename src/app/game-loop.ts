import { GameState } from './game-state';
import { InputManager } from '@/input/input-manager';
import { AudioManager } from '@/audio/audio-manager';
import { playSoundEvent, GameSoundEvent } from '@/audio/sound-events';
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
import { circleVsCircle } from '@/physics/collision';
import { evaluateGoal, applyGoal } from '@/game/scoring';
import { resetBall } from '@/game/ball';
import { scale, vec2 } from '@/physics/vector';
import { updateBotPlayers } from '@/ai/bot-controller';

const KICKOFF_DELAY = 1.5;

const FIXED_DT = 1 / 60;

export class GameLoop {
  private running = false;
  private accumulator = 0;
  private lastTime = 0;
  private state: GameState;
  private soundQueue: GameSoundEvent[] = [];
  private goalFanfarePending = false;

  constructor(
    state: GameState,
    private input: InputManager,
    private audio: AudioManager,
    private renderer: CanvasRenderer,
  ) {
    this.state = state;
  }

  start(): void {
    this.running = true;
    this.lastTime = performance.now();
    this.audio.play('matchStart');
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
      this.flushSounds();
      this.input.consumeFrame();
    } catch (err) {
      console.error('[ECHOS] frame error:', err);
    }

    requestAnimationFrame((t) => this.frame(t));
  }

  private update(dt: number): void {
    if (this.state.kickoffTimer > 0) {
      this.state.kickoffTimer -= dt;
      if (this.state.kickoffTimer <= 0) {
        this.performKickoff();
      }
      this.state.match = tickClock(this.state.match, dt);
      this.pruneEffects();
      return;
    }

    this.handleSwitchPlayer();
    this.updateControlledPlayer(dt);
    this.updateBotTeam(dt);
    this.updateBall(dt);
    this.checkTotemCollisions();
    this.state.match = tickClock(this.state.match, dt);
    this.pruneEffects();
  }

  private handleSwitchPlayer(): void {
    if (!this.input.isSwitchPlayerPressed()) return;

    const teamPlayers = this.state.players
      .filter((p) => p.team === 'home')
      .sort((a, b) => a.id - b.id);

    const currentIndex = teamPlayers.findIndex((p) => p.id === this.state.controlledPlayerId);
    const nextIndex = (currentIndex + 1) % teamPlayers.length;
    this.state.controlledPlayerId = teamPlayers[nextIndex].id;
    this.emitSound({ type: 'possession', position: { ...teamPlayers[nextIndex].position } });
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
  }

  private updateBall(dt: number): void {
    const updated = updateBallPosition(this.state.ball, dt);
    this.state.ball = { ...this.state.ball, position: updated.position, velocity: updated.velocity };

    for (const edge of this.state.arena.edges) {
      const result = resolveBallEdgeCollision(this.state.ball, edge);
      if (result.hit) {
        this.state.ball = { ...result.ball, touchedWall: true, lastTeamToTouch: this.state.ball.lastTeamToTouch };
        this.emitSound({ type: 'wall_hit', position: { ...this.state.ball.position } });
        this.addRipple(this.state.ball.position, '#5a5aff');
      }
    }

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
        this.emitSound({ type: 'ball_bounce', position: { ...player.position } });
      }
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

          const scoringColor = goal.scoringTeam === 'home' ? '#00e5ff' : '#ffab00';
          const now = performance.now() / 1000;

          this.state.totemGlows.push({
            team,
            startTime: now,
            duration: 1.5,
            color: scoringColor,
          });

          this.state.scoreFlash = {
            team: goal.scoringTeam,
            startTime: now,
            duration: 2.0,
            points: goal.points,
          };

          this.addRipple(totem.position, scoringColor);
          this.addRipple(totem.position, scoringColor);
          this.goalFanfarePending = true;

          this.state.ball = resetBall(this.state.ball);
          resetPlayersToStarting(this.state.players);
          this.state.kickoffTimer = KICKOFF_DELAY;
          this.state.lastScoringTeam = goal.scoringTeam;
          return;
        } else {
          this.emitSound({ type: 'totem_hit', position: { ...totem.position } });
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
    this.emitSound({ type: 'match_start' });
  }

  private emitSound(event: GameSoundEvent): void {
    this.soundQueue.push(event);
  }

  private flushSounds(): void {
    const listener = this.state.players.find((p) => p.id === this.state.controlledPlayerId);
    const listenerPos = listener?.position ?? vec2(0, 0);

    for (const event of this.soundQueue) {
      playSoundEvent(this.audio, event, listenerPos);
    }
    this.soundQueue = [];

    if (this.goalFanfarePending) {
      this.audio.playGoalFanfare();
      this.goalFanfarePending = false;
    }
  }

  private addRipple(position: { x: number; y: number }, color: string): void {
    this.state.ripples.push({
      position: { ...position },
      startTime: performance.now() / 1000,
      duration: 0.5,
      maxRadius: 2.0,
      color,
    });
  }

  private pruneEffects(): void {
    const now = performance.now() / 1000;
    this.state.ripples = this.state.ripples.filter((r) => now - r.startTime < r.duration);
    this.state.totemGlows = this.state.totemGlows.filter((g) => now - g.startTime < g.duration);
    if (this.state.scoreFlash && now - this.state.scoreFlash.startTime >= this.state.scoreFlash.duration) {
      this.state.scoreFlash = null;
    }
  }

  private render(now: number): void {
    this.renderer.clear();
    drawArena(this.renderer, this.state.arena, this.state.totemGlows, now);
    drawRipples(this.renderer, this.state.ripples, now);
    drawPlayers(this.renderer, this.state.players, this.state.controlledPlayerId);
    drawBall(this.renderer, this.state.ball);

    const rect = this.renderer.context.canvas.getBoundingClientRect();
    drawHud(this.renderer.context, this.state.match, rect.width, rect.height, this.state.scoreFlash, now);
  }
}
