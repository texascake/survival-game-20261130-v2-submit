// input.js — keyboard + mouse, one place. The game reads `input` each frame;
// nothing here knows about game rules.
// v2: right mouse button aims the Beam (rmb), Arrow Left/Right rotate it
// (beamLeft / beamRight) — arrows are NOT movement keys any more (WASD moves).
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false, run: false,
    mouseX: 640, mouseY: 360, mouseDown: false, rmb: false, clicked: false,
    beamLeft: false, beamRight: false,
    // Edge-triggered keys, consumed by main.js each frame.
    pressed: new Set(),
  };
  const KEYMAP = {
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    ShiftLeft: 'run', ShiftRight: 'run',
  };
  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code] !== undefined) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (e.code === 'ArrowLeft') { input.beamLeft = true; e.preventDefault(); }
    if (e.code === 'ArrowRight') { input.beamRight = true; e.preventDefault(); }
    if (!e.repeat) input.pressed.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
    if (e.code === 'ArrowLeft') input.beamLeft = false;
    if (e.code === 'ArrowRight') input.beamRight = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    if (e.button === 0) { input.mouseDown = true; input.clicked = true; }
    if (e.button === 2) input.rmb = true; // hold RMB: aim the Beam
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
    if (e.button === 2) input.rmb = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.run = false;
    input.beamLeft = input.beamRight = false;
    input.rmb = false;
    input.pressed.clear();
    input.clicked = false;
  });
  return input;
}

/** Was `code` pressed since the last frame? Consumes it. */
export function wasPressed(input, code) {
  if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
  return false;
}

/** Clear all edge presses (e.g. when a panel opens). */
export function clearPressed(input) {
  input.pressed.clear();
  input.clicked = false;
}
