import { createInitialState } from '@/app/game-state';
import { GameLoop } from '@/app/game-loop';
import { AudioManager } from '@/audio/audio-manager';
import { CanvasRenderer } from '@/rendering/canvas-renderer';
import { KeyboardControls } from '@/input/keyboard-controls';
import { InputManager } from '@/input/input-manager';
import { TouchControls, isMobileDevice } from '@/input/touch-controls';
import { showScreen, hideAllScreens, showCanvas, setRoomCode, setError } from '@/ui/menus';
import { GameClient } from '@/net/client';
import { NetworkedLoop } from '@/net/networked-loop';
import { ServerMsg } from '@/net/protocol';
import { TeamId } from '@/game/teams';

function getWsUrl(): string {
  const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isDev && window.location.port === '5173') {
    return `ws://${window.location.hostname}:3001`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
}

const WS_URL = getWsUrl();

let audio: AudioManager | null = null;
let keyboard: KeyboardControls | null = null;
let touch: TouchControls | null = null;
const isMobile = isMobileDevice();

function ensureInputs(): { audio: AudioManager; keyboard: KeyboardControls } {
  if (!audio) {
    audio = new AudioManager();
    audio.init();
    audio.resume();
  }
  if (!keyboard) {
    keyboard = new KeyboardControls();
  }
  if (!touch) {
    touch = new TouchControls();
  }
  return { audio, keyboard };
}

function setupInput(input: InputManager): void {
  if (touch) {
    input.enableTouch(touch);
  }
  if (isMobile) {
    touch?.show();
  }
}

function showToggleButton(): void {
  const btn = document.getElementById('toggle-gamepad');
  if (!btn || isMobile) return;
  btn.style.display = 'block';
  btn.addEventListener('click', () => {
    if (touch?.isVisible()) {
      touch.hide();
      btn.textContent = 'Controle';
    } else {
      touch?.show();
      btn.textContent = 'Teclado';
    }
  });
}

function startSinglePlayer(): void {
  const { audio, keyboard } = ensureInputs();
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

  hideAllScreens();
  showCanvas();

  const renderer = new CanvasRenderer(canvas);
  const input = new InputManager(keyboard);
  setupInput(input);
  showToggleButton();

  const state = createInitialState();
  const loop = new GameLoop(state, input, audio, renderer);

  window.addEventListener('resize', () => renderer.resize());
  loop.start();
}

function startAgainstCreate(): void {
  const nameInput = document.getElementById('input-create-name') as HTMLInputElement;
  const name = nameInput.value.trim();
  if (!name) {
    setError('create-error', 'Enter your name');
    return;
  }

  const { audio, keyboard } = ensureInputs();
  const client = new GameClient();

  showScreen('screen-connecting');
  client.connect(WS_URL);

  client.onStateChange((state) => {
    if (state === 'connected') {
      client.send({ type: 'create', name });
    }
    if (state === 'disconnected') {
      setError('create-error', 'Connection failed');
      showScreen('screen-create');
    }
  });

  client.onMessage((msg: ServerMsg) => {
    switch (msg.type) {
      case 'room_created':
        setRoomCode((msg as { code: string }).code);
        showScreen('screen-waiting');
        break;

      case 'start': {
        const startMsg = msg as { yourTeam: TeamId };
        hideAllScreens();
        showCanvas();
        showToggleButton();

        const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        const renderer = new CanvasRenderer(canvas);
        const loop = new NetworkedLoop(client, audio, renderer, keyboard);
        if (touch) loop.enableTouch(touch);
        if (isMobile) touch?.show();
        loop.setTeam(startMsg.yourTeam);
        window.addEventListener('resize', () => renderer.resize());
        loop.start();
        break;
      }

      case 'error':
        setError('create-error', (msg as { msg: string }).msg);
        showScreen('screen-create');
        break;
    }
  });
}

function startAgainstJoin(): void {
  const nameInput = document.getElementById('input-join-name') as HTMLInputElement;
  const codeInput = document.getElementById('input-join-code') as HTMLInputElement;
  const name = nameInput.value.trim();
  const code = codeInput.value.trim().toUpperCase();

  if (!name) { setError('join-error', 'Enter your name'); return; }
  if (!code || code.length < 4) { setError('join-error', 'Enter room code'); return; }

  const { audio, keyboard } = ensureInputs();
  const client = new GameClient();

  showScreen('screen-connecting');
  client.connect(WS_URL);

  client.onStateChange((state) => {
    if (state === 'connected') {
      client.send({ type: 'join', room: code, name });
    }
    if (state === 'disconnected') {
      setError('join-error', 'Connection failed');
      showScreen('screen-join');
    }
  });

  client.onMessage((msg: ServerMsg) => {
    switch (msg.type) {
      case 'start': {
        const startMsg = msg as { yourTeam: TeamId };
        hideAllScreens();
        showCanvas();
        showToggleButton();

        const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        const renderer = new CanvasRenderer(canvas);
        const loop = new NetworkedLoop(client, audio, renderer, keyboard);
        if (touch) loop.enableTouch(touch);
        if (isMobile) touch?.show();
        loop.setTeam(startMsg.yourTeam);
        window.addEventListener('resize', () => renderer.resize());
        loop.start();
        break;
      }

      case 'error':
        setError('join-error', (msg as { msg: string }).msg);
        showScreen('screen-join');
        break;
    }
  });
}

function bootstrap(): void {
  document.getElementById('btn-single')!.addEventListener('click', startSinglePlayer);

  document.getElementById('btn-against')!.addEventListener('click', () => showScreen('screen-against'));
  document.getElementById('btn-back-main')!.addEventListener('click', () => showScreen('screen-main'));

  document.getElementById('btn-create')!.addEventListener('click', () => showScreen('screen-create'));
  document.getElementById('btn-join-screen')!.addEventListener('click', () => showScreen('screen-join'));

  document.getElementById('btn-back-against1')!.addEventListener('click', () => showScreen('screen-against'));
  document.getElementById('btn-back-against2')!.addEventListener('click', () => showScreen('screen-against'));

  document.getElementById('btn-create-go')!.addEventListener('click', startAgainstCreate);
  document.getElementById('btn-join-go')!.addEventListener('click', startAgainstJoin);

  document.getElementById('input-create-name')!.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') startAgainstCreate();
  });
  document.getElementById('input-join-code')!.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') startAgainstJoin();
  });
}

bootstrap();
