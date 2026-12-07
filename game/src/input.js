// Keyboard + mouse input. Keys are edge-triggered for pass/shoot so one
// press is one action; movement keys are held state.
export function createInput() {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false, pass: false, shoot: false,
  };
  const keys = {};
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const mapped = KEYMAP[e.code];
    if (mapped) { keys[mapped] = true; input[mapped] = true; e.preventDefault(); }
    if (e.code === 'Space') { input.pass = true; e.preventDefault(); }
    if (e.code === 'KeyX' || e.code === 'KeyK') { input.shoot = true; e.preventDefault(); }
    if (e.code === 'KeyM') input._mute = true;
    if (e.code === 'KeyR') input._restart = true;
    if (e.code === 'Enter') input._confirm = true;
  });
  window.addEventListener('keyup', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) { keys[mapped] = false; input[mapped] = false; }
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) { keys[k] = false; input[k] = false; }
  });
  return input;
}

// Click a canvas point: used by the title/full-time overlays (DOM buttons)
// and, during play, to set a move target hint (players still run with keys).
export function bindCanvasClick(canvas, onPoint) {
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    onPoint(x, y);
  });
}
