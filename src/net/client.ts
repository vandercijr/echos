import { ServerMsg } from './protocol';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected';

export class GameClient {
  private ws: WebSocket | null = null;
  private _state: ConnectionState = 'disconnected';
  private listeners: ((msg: ServerMsg) => void)[] = [];
  private stateListeners: ((state: ConnectionState) => void)[] = [];

  get state(): ConnectionState {
    return this._state;
  }

  connect(url: string): void {
    this._state = 'connecting';
    this.notifyState();

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this._state = 'connected';
      this.notifyState();
    };

    this.ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data as string) as ServerMsg;
        for (const fn of this.listeners) fn(msg);
      } catch { /* ignore bad messages */ }
    };

    this.ws.onclose = () => {
      this._state = 'disconnected';
      this.notifyState();
    };

    this.ws.onerror = () => {
      this._state = 'disconnected';
      this.notifyState();
    };
  }

  send(msg: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  onMessage(fn: (msg: ServerMsg) => void): void {
    this.listeners.push(fn);
  }

  onStateChange(fn: (state: ConnectionState) => void): void {
    this.stateListeners.push(fn);
  }

  disconnect(): void {
    this.ws?.close();
    this.ws = null;
    this._state = 'disconnected';
  }

  private notifyState(): void {
    for (const fn of this.stateListeners) fn(this._state);
  }
}
