import { GameAction } from './control-mapping';

export class TouchControls {
  private activeActions = new Set<GameAction>();
  private justPressedActions = new Set<GameAction>();
  private dpadActive = false;
  private visible = false;

  constructor() {
    this.createGamepad();
  }

  show(): void {
    this.visible = true;
    const el = document.getElementById('touch-gamepad');
    if (el) el.style.display = 'flex';
  }

  hide(): void {
    this.visible = false;
    const el = document.getElementById('touch-gamepad');
    if (el) el.style.display = 'none';
  }

  isVisible(): boolean {
    return this.visible;
  }

  isActive(action: GameAction): boolean {
    return this.activeActions.has(action);
  }

  wasJustPressed(action: GameAction): boolean {
    return this.justPressedActions.has(action);
  }

  consumeJustPressed(): void {
    this.justPressedActions.clear();
  }

  private createGamepad(): void {
    const gamepad = document.createElement('div');
    gamepad.id = 'touch-gamepad';
    gamepad.innerHTML = `
      <div class="touch-dpad" id="touch-dpad">
        <div class="dpad-bg"></div>
        <div class="dpad-knob" id="dpad-knob"></div>
      </div>
      <div class="touch-buttons">
        <button class="touch-btn touch-btn-throw" id="touch-throw">⚡</button>
        <button class="touch-btn touch-btn-switch" id="touch-switch">⇄</button>
      </div>
    `;
    document.body.appendChild(gamepad);

    this.setupDpad();
    this.setupButton('touch-throw', 'throw');
    this.setupButton('touch-switch', 'switch_player');
  }

  private getPointerPos(e: TouchEvent | MouseEvent): { x: number; y: number } | null {
    if ('touches' in e) {
      const t = e.changedTouches[0];
      return t ? { x: t.clientX, y: t.clientY } : null;
    }
    return { x: e.clientX, y: e.clientY };
  }

  private setupDpad(): void {
    const dpad = document.getElementById('touch-dpad')!;
    const knob = document.getElementById('dpad-knob')!;
    const radius = 50;

    const updateDirection = (px: number, py: number) => {
      const rect = dpad.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = px - centerX;
      const dy = py - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const clampedDist = Math.min(dist, radius);
      const angle = Math.atan2(dy, dx);

      const kx = Math.cos(angle) * clampedDist;
      const ky = Math.sin(angle) * clampedDist;
      knob.style.transform = `translate(${kx}px, ${ky}px)`;

      this.activeActions.delete('move_up');
      this.activeActions.delete('move_down');
      this.activeActions.delete('move_left');
      this.activeActions.delete('move_right');

      const deadzone = 15;
      if (dist > deadzone) {
        const nx = dx / dist;
        const ny = dy / dist;
        if (nx < -0.4) this.activeActions.add('move_left');
        if (nx > 0.4) this.activeActions.add('move_right');
        if (ny < -0.4) this.activeActions.add('move_up');
        if (ny > 0.4) this.activeActions.add('move_down');
      }
    };

    const resetDpad = () => {
      this.dpadActive = false;
      knob.style.transform = 'translate(0px, 0px)';
      this.activeActions.delete('move_up');
      this.activeActions.delete('move_down');
      this.activeActions.delete('move_left');
      this.activeActions.delete('move_right');
    };

    dpad.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.dpadActive = true;
      const pos = this.getPointerPos(e);
      if (pos) updateDirection(pos.x, pos.y);
    }, { passive: false });

    dpad.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (this.dpadActive) {
        const pos = this.getPointerPos(e);
        if (pos) updateDirection(pos.x, pos.y);
      }
    }, { passive: false });

    dpad.addEventListener('touchend', () => resetDpad());
    dpad.addEventListener('touchcancel', () => resetDpad());

    dpad.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.dpadActive = true;
      updateDirection(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.dpadActive) {
        updateDirection(e.clientX, e.clientY);
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.dpadActive) resetDpad();
    });
  }

  private setupButton(id: string, action: GameAction): void {
    const btn = document.getElementById(id)!;

    const press = (e: Event) => {
      e.preventDefault();
      this.activeActions.add(action);
      this.justPressedActions.add(action);
      btn.classList.add('active');
    };

    const release = () => {
      this.activeActions.delete(action);
      btn.classList.remove('active');
    };

    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); release(); });
    btn.addEventListener('touchcancel', release);

    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  }
}

export function isMobileDevice(): boolean {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}
