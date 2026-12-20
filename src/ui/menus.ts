const screens = ['screen-main', 'screen-against', 'screen-create', 'screen-waiting', 'screen-join', 'screen-connecting'];

export function showScreen(id: string): void {
  for (const s of screens) {
    const el = document.getElementById(s);
    if (el) el.classList.toggle('active', s === id);
  }
}

export function hideAllScreens(): void {
  for (const s of screens) {
    const el = document.getElementById(s);
    if (el) el.classList.remove('active');
  }
}

export function showCanvas(): void {
  const el = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (el) el.style.display = 'block';
}

export function setRoomCode(code: string): void {
  const el = document.getElementById('room-code');
  if (el) el.textContent = code;
}

export function setError(elementId: string, msg: string): void {
  const el = document.getElementById(elementId);
  if (el) el.textContent = msg;
}
