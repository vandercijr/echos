import { Vec2, vec2, normalize, length } from '@/physics/vector';
import { KeyboardControls } from './keyboard-controls';
import { TouchControls } from './touch-controls';
import { GameAction } from './control-mapping';

export class InputManager {
  private touch: TouchControls | null = null;

  constructor(private keyboard: KeyboardControls) {}

  enableTouch(touch: TouchControls): void {
    this.touch = touch;
  }

  getMovementDirection(): Vec2 {
    let x = 0;
    let y = 0;

    if (this.isActive('move_up')) y -= 1;
    if (this.isActive('move_down')) y += 1;
    if (this.isActive('move_left')) x -= 1;
    if (this.isActive('move_right')) x += 1;

    const dir = vec2(x, y);
    return length(dir) > 0 ? normalize(dir) : dir;
  }

  isPassPressed(): boolean {
    return this.isActive('pass');
  }

  isThrowPressed(): boolean {
    return this.isActive('throw');
  }

  isPausePressed(): boolean {
    return this.isActive('pause');
  }

  isSwitchPlayerPressed(): boolean {
    return this.keyboard.wasJustPressed('switch_player') ||
      (this.touch?.wasJustPressed('switch_player') ?? false);
  }

  consumeFrame(): void {
    this.keyboard.consumeJustPressed();
    this.touch?.consumeJustPressed();
  }

  private isActive(action: GameAction): boolean {
    return this.keyboard.isActive(action) ||
      (this.touch?.isActive(action) ?? false);
  }
}
