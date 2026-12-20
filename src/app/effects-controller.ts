import { Vec2 } from '@/physics/vector';
import { AudioManager } from '@/audio/audio-manager';
import { SoundCueName } from '@/audio/sound-config';
import { ARENA_RADIUS } from '@/game/arena';
import { RippleEffect } from '@/rendering/effects-renderer';
import { TotemGlow, ScoreFlash } from './game-state';
import { TeamId, TEAMS } from '@/game/teams';

export class EffectsController {
  ripples: RippleEffect[] = [];
  totemGlows: TotemGlow[] = [];
  scoreFlash: ScoreFlash | null = null;

  constructor(private audio: AudioManager) {}

  playSound(cue: SoundCueName, position: Vec2, listenerPos: Vec2): void {
    const pan = Math.max(-1, Math.min(1, (position.x - listenerPos.x) / ARENA_RADIUS));
    this.audio.play(cue, pan);
  }

  wallHit(position: Vec2, listenerPos: Vec2): void {
    this.playSound('wallHit', position, listenerPos);
    this.addRipple(position, '#5a5aff');
  }

  ballBounce(position: Vec2, listenerPos: Vec2): void {
    this.playSound('ballBounce', position, listenerPos);
  }

  totemHit(position: Vec2, listenerPos: Vec2): void {
    this.playSound('totemHit', position, listenerPos);
  }

  goal(scoringTeam: TeamId, points: number, totemTeam: TeamId, totemPosition: Vec2): void {
    const now = performance.now() / 1000;
    const color = TEAMS[scoringTeam].color;

    this.totemGlows.push({ team: totemTeam, startTime: now, duration: 1.5, color });
    this.scoreFlash = { team: scoringTeam, startTime: now, duration: 2.0, points };
    this.addRipple(totemPosition, color);
    this.addRipple(totemPosition, color);
    this.audio.playGoalFanfare();
  }

  matchStart(): void {
    this.audio.play('matchStart');
  }

  prune(): void {
    const now = performance.now() / 1000;
    this.ripples = this.ripples.filter(r => now - r.startTime < r.duration);
    this.totemGlows = this.totemGlows.filter(g => now - g.startTime < g.duration);
    if (this.scoreFlash && now - this.scoreFlash.startTime >= this.scoreFlash.duration) {
      this.scoreFlash = null;
    }
  }

  private addRipple(position: Vec2, color: string): void {
    this.ripples.push({
      position: { ...position },
      startTime: performance.now() / 1000,
      duration: 0.5,
      maxRadius: 2.0,
      color,
    });
  }
}
