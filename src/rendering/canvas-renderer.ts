import { ARENA_RADIUS } from '@/game/arena';

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padding = 40;
    const viewSize = ARENA_RADIUS * 2 * 1.15;
    this.scale = Math.min(
      (rect.width - padding * 2) / viewSize,
      (rect.height - padding * 2) / viewSize,
    );
    this.offsetX = rect.width / 2;
    this.offsetY = rect.height / 2;
  }

  clear(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.ctx.clearRect(0, 0, rect.width, rect.height);
    this.ctx.fillStyle = '#0a0a0f';
    this.ctx.fillRect(0, 0, rect.width, rect.height);
  }

  worldToScreen(wx: number, wy: number): [number, number] {
    return [
      this.offsetX + wx * this.scale,
      this.offsetY + wy * this.scale,
    ];
  }

  worldToPixels(worldUnits: number): number {
    return worldUnits * this.scale;
  }

  get context(): CanvasRenderingContext2D {
    return this.ctx;
  }
}
