import { GameAction, DEFAULT_KEY_MAP } from './control-mapping';

export class KeyboardControls {
  private pressed = new Set<string>();
  private justPressed = new Set<string>();
  private keyMap: Record<string, GameAction>;

  constructor(keyMap = DEFAULT_KEY_MAP) {
    this.keyMap = keyMap;

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') e.preventDefault();
      if (!this.pressed.has(e.key)) {
        this.justPressed.add(e.key);
      }
      this.pressed.add(e.key);
    });

    window.addEventListener('keyup', (e) => {
      this.pressed.delete(e.key);
    });
  }

  isActive(action: GameAction): boolean {
    for (const [key, mapped] of Object.entries(this.keyMap)) {
      if (mapped === action && this.pressed.has(key)) return true;
    }
    return false;
  }

  wasJustPressed(action: GameAction): boolean {
    for (const [key, mapped] of Object.entries(this.keyMap)) {
      if (mapped === action && this.justPressed.has(key)) return true;
    }
    return false;
  }

  consumeJustPressed(): void {
    this.justPressed.clear();
  }
}
