import { GameClient } from './client';
import { ServerMsg, ServerStateMsg, ServerGoalMsg } from './protocol';
import { EffectsController } from '@/app/effects-controller';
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
import { TeamId } from '@/game/teams';
import { KeyboardControls } from '@/input/keyboard-controls';
import { InputManager } from '@/input/input-manager';
import { vec2 } from '@/physics/vector';
import { SoundCueName } from '@/audio/sound-config';
import { TouchControls } from '@/input/touch-controls';

export class NetworkedLoop {
  private running = false;
  private arena = createArena();
  private ball: Ball = createBall();
  private players: Player[] = [];
  private match: MatchState = { phase: 'pre_match', period: 1, clock: 360, score: { home: 0, away: 0 } };
  private controlledPlayerId = 1;
  private fx: EffectsController;
  private input: InputManager;

  constructor(
    private client: GameClient,
    audio: AudioManager,
    private renderer: CanvasRenderer,
    keyboard: KeyboardControls,
  ) {
    this.fx = new EffectsController(audio);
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

  enableTouch(touch: TouchControls): void {
    this.input.enableTouch(touch);
  }

  setTeam(team: TeamId): void {
    this.controlledPlayerId = team === 'home' ? 1 : 4;
  }

  start(): void {
    this.running = true;
    this.fx.matchStart();
    requestAnimationFrame((t) => this.frame(t));
  }

  stop(): void {
    this.running = false;
  }

  private getListenerPos() {
    const p = this.players.find(p => p.id === this.controlledPlayerId);
    return p?.position ?? vec2(0, 0);
  }

  private frame(_now: number): void {
    if (!this.running) return;

    try {
      this.sendInput();
      this.fx.prune();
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
    this.ball.position = vec2(msg.ball.x, msg.ball.y);
    this.ball.velocity = vec2(msg.ball.vx, msg.ball.vy);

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

    if (msg.sounds) {
      const listenerPos = this.getListenerPos();
      for (const s of msg.sounds) {
        const pos = vec2(s.x, s.y);
        switch (s.cue) {
          case 'wallHit':
            this.fx.wallHit(pos, listenerPos);
            break;
          case 'ballBounce':
            this.fx.ballBounce(pos, listenerPos);
            break;
          case 'totemHit':
            this.fx.totemHit(pos, listenerPos);
            break;
          default:
            this.fx.playSound(s.cue as SoundCueName, pos, listenerPos);
            break;
        }
      }
    }
  }

  private handleGoal(msg: ServerGoalMsg): void {
    const totemTeam: TeamId = msg.scoringTeam === 'home' ? 'away' : 'home';
    this.fx.goal(msg.scoringTeam, msg.points, totemTeam, this.arena.totems[totemTeam].position);
    this.match.score = msg.score;
  }

  private render(now: number): void {
    this.renderer.clear();
    drawArena(this.renderer, this.arena, this.fx.totemGlows, now);
    drawRipples(this.renderer, this.fx.ripples, now);
    drawPlayers(this.renderer, this.players, this.controlledPlayerId);
    drawBall(this.renderer, this.ball);

    const rect = this.renderer.context.canvas.getBoundingClientRect();
    drawHud(this.renderer.context, this.match, rect.width, rect.height, this.fx.scoreFlash, now);
  }
}
