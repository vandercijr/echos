import { Vec2, vec2, normalize, length } from '@/physics/vector';
import { KeyboardControls } from './keyboard-controls';

export class InputManager {
  constructor(private keyboard: KeyboardControls) {}

  getMovementDirection(): Vec2 {
    let x = 0;
    let y = 0;

    if (this.keyboard.isActive('move_up')) y -= 1;
    if (this.keyboard.isActive('move_down')) y += 1;
    if (this.keyboard.isActive('move_left')) x -= 1;
    if (this.keyboard.isActive('move_right')) x += 1;

    const dir = vec2(x, y);
    return length(dir) > 0 ? normalize(dir) : dir;
  }

  isPassPressed(): boolean {
    return this.keyboard.isActive('pass');
  }

  isThrowPressed(): boolean {
    return this.keyboard.isActive('throw');
  }

  isPausePressed(): boolean {
    return this.keyboard.isActive('pause');
  }

  isSwitchPlayerPressed(): boolean {
    return this.keyboard.wasJustPressed('switch_player');
  }

  consumeFrame(): void {
    this.keyboard.consumeJustPressed();
  }
}
