// Input: mouse drag and keyboard, translated into game actions.
// The canvas stretches to the window, so client pixels are mapped back
// to the game's 1280 x 800 logical view before any hit test.
//
// A press on a star is either a tap or a drag, and they mean different
// things: a tap on the last star of the path takes it back off, a tap on
// an earlier star truncates the path to it; a drag only ever grows the
// path — it never pops a star just because the line passes near it again.
import { VIEW_W, VIEW_H, starAt, buttonAt } from './render.js';

/**
 * Wire the canvas to the game. `hooks` receives the player's intent:
 * button(id) when a drawn button is clicked, starDown(index) when a press
 * starts on a star, starEnter(index) as a drag crosses a star,
 * tap(index) when a press ends without moving, dragEnd() when a drag is
 * released, and key(name) for keyboard actions.
 */
export function bindInput(canvas, state, hooks) {
  const toLogical = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  let dragging = false;
  let downIndex = -1;
  let downX = 0;
  let downY = 0;
  let moved = false;

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    const button = buttonAt(state, p.x, p.y);
    if (button) {
      hooks.button(button);
      return;
    }
    if (state.screen !== 'play' || state.rulesOpen) return;
    const index = starAt(p.x, p.y, state.sky.size);
    if (index < 0) return;
    dragging = true;
    downIndex = index;
    downX = p.x;
    downY = p.y;
    moved = false;
    canvas.setPointerCapture(event.pointerId);
    hooks.starDown(index);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const p = toLogical(event);
    if (Math.abs(p.x - downX) > 8 || Math.abs(p.y - downY) > 8) moved = true;
    const index = starAt(p.x, p.y, state.sky.size);
    if (index >= 0) hooks.starEnter(index);
  });

  const endPress = () => {
    if (!dragging) return;
    dragging = false;
    if (moved) hooks.dragEnd();
    else if (downIndex >= 0) hooks.tap(downIndex);
    downIndex = -1;
  };
  canvas.addEventListener('pointerup', endPress);
  canvas.addEventListener('pointercancel', endPress);

  window.addEventListener('keydown', (event) => {
    const name = event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(name)) {
      event.preventDefault();
    }
    hooks.key(name);
  });
}
