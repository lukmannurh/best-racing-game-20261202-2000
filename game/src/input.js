// Sunset Coast Grand Prix — keyboard and mouse input.
// Arrow keys / WASD drive, R restarts, M mutes, Enter starts.
// Mouse clicks the title-screen and results-screen buttons.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    restartPressed: false,
    mutePressed: false,
    enterPressed: false,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  };

  function refresh() {
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'KeyR') state.restartPressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
    if (event.code === 'Enter' || event.code === 'Space') state.enterPressed = true;
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    refresh();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    state.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    state.mouse.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    state.mouse.clicked = true;
  });

  // One-shot flags are consumed by the game loop each frame.
  state.consumeClick = () => {
    const was = state.mouse.clicked;
    state.mouse.clicked = false;
    return was ? { x: state.mouse.clickX, y: state.mouse.clickY } : null;
  };
  state.consumeRestart = () => {
    const was = state.restartPressed;
    state.restartPressed = false;
    return was;
  };
  state.consumeMute = () => {
    const was = state.mutePressed;
    state.mutePressed = false;
    return was;
  };
  state.consumeEnter = () => {
    const was = state.enterPressed;
    state.enterPressed = false;
    return was;
  };
  return state;
}

// The player's drive command from the current input state.
export function playerDrive(input) {
  return {
    throttle: input.up ? 1 : 0,
    brake: input.down ? 1 : 0,
    steer: (input.left ? -1 : 0) + (input.right ? 1 : 0),
  };
}
