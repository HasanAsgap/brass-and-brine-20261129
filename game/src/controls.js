// Controls — keyboard helm, sail steps, ammo, stances, and the mouse.
// The mouse swings the highlighted cannon arc across the water; a click or
// Space fires the broadside that faces it. Audio unlocks on first gesture.
export function createControls(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 400, down: false, clicked: false },
    muted: false,
    anyGesture: false,
  };

  const KEYMAP = {
    KeyA: 'port', ArrowLeft: 'port',
    KeyD: 'starboard', ArrowRight: 'starboard',
    KeyW: 'sailUp', ArrowUp: 'sailUp',
    KeyS: 'sailDown', ArrowDown: 'sailDown',
    Space: 'fire',
    KeyQ: 'ammo',
    Digit1: 'stance1', Digit2: 'stance2', Digit3: 'stance3', Digit4: 'stance4',
    KeyE: 'dock', KeyJ: 'jettison',
    KeyM: 'chart', Tab: 'chart',
    KeyV: 'mute',
  };

  function onKeyDown(e) {
    if (e.code === 'Tab') e.preventDefault();
    if (e.code === 'Space') e.preventDefault();
    const action = KEYMAP[e.code];
    if (!action) return;
    input.anyGesture = true;
    if (!e.repeat) input.keys.add(action);
  }
  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (action) input.keys.delete(action);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onMouseDown(e) {
    input.anyGesture = true;
    input.mouse.down = true;
    input.mouse.clicked = true;
    onMouseMove(e);
  }
  function onMouseUp() { input.mouse.down = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // Edge-triggered actions: consumed once per press.
  input.consume = function (action) {
    if (input.keys.has(action)) { input.keys.delete(action); return true; }
    return false;
  };
  input.held = function (action) { return input.keys.has(action); };
  input.consumeClick = function () {
    if (input.mouse.clicked) { input.mouse.clicked = false; return true; }
    return false;
  };
  input.dispose = function () {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
  };
  return input;
}
