// Zoom of the Store build. Menu.setApplicationMenu(null) removes Electron's default
// menu, and with it the Ctrl +, Ctrl − and Ctrl 0 accelerators, so main.js wires them here.
// Pure functions, tested in tests/desktop-zoom.test.mjs.

// Same steps as Chromium's zoom, from 50 % to 300 %.
const LEVELS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

/** Next zoom factor: direction 1 zooms in, -1 zooms out, 0 resets to 100 %. */
function stepZoom(factor, direction) {
  if (direction === 0 || !Number.isFinite(factor)) return 1;
  if (direction > 0) return LEVELS.find(level => level > factor + 1e-6) ?? LEVELS.at(-1);
  return [...LEVELS].reverse().find(level => level < factor - 1e-6) ?? LEVELS[0];
}

/** Zoom direction for a key press from webContents 'before-input-event', or null. */
function zoomDirection(input) {
  if (input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return null;
  const {key, code} = input;
  if (key === '+' || key === '=' || code === 'NumpadAdd') return 1;
  if (key === '-' || key === '_' || code === 'NumpadSubtract') return -1;
  if (key === '0' || code === 'Digit0' || code === 'Numpad0') return 0;
  return null;
}

/** Saved zoom factor, kept only if it is one of the levels. */
function savedZoom(text) {
  try {
    const factor = JSON.parse(text).zoomFactor;
    return LEVELS.includes(factor) ? factor : 1;
  } catch {
    return 1;
  }
}

module.exports = {LEVELS, stepZoom, zoomDirection, savedZoom};
