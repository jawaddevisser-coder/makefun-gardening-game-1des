// Mouse and keyboard: clicks on beds, seed rows, tools, the market stall, the water
// butt and the End Day button, plus the keys 1–5, Q, E, Space, P/Esc, M and H.
import { BEDS, CROP_ORDER, CROPS, FIELD, PANEL } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_HELP = 16;

/** Convert a pointer event on the canvas to logical field coordinates. */
export function eventPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
    y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function inside(point, x, y, w, h) {
  return point.x >= x && point.x < x + w && point.y >= y && point.y < y + h;
}

/** Which bed, if any, sits under this point (-1 when none). */
export function bedAt(point) {
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) {
      const x = BEDS.x + col * (BEDS.w + BEDS.gapX);
      const y = BEDS.y + row * (BEDS.h + BEDS.gapY);
      if (inside(point, x, y, BEDS.w, BEDS.h)) return row * BEDS.cols + col;
    }
  }
  return -1;
}

/** Which seed row, if any, sits under this point (-1 when none). */
export function seedRowAt(point) {
  const top = PANEL.left.y + 40;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(point, PANEL.left.x + 8, top + i * 30, PANEL.left.w - 16, 28)) return i;
  }
  return -1;
}

/** Which harvest row, if any, sits under this point (-1 when none). */
export function harvestRowAt(point) {
  const top = PANEL.left.y + 228;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(point, PANEL.left.x + 8, top + i * 30, PANEL.left.w - 16, 28)) return i;
  }
  return -1;
}

/** Named clickable zones in the right panel and bottom bar. */
export function zoneAt(point) {
  const r = PANEL.right;
  if (inside(point, r.x + 10, r.y + 40, 148, 64)) return 'can';
  if (inside(point, r.x + 162, r.y + 40, 148, 64)) return 'hand';
  if (inside(point, r.x + 10, r.y + 128, 300, 44)) return 'market';
  if (inside(point, r.x + 10, r.y + 178, 300, 44)) return 'butt';
  if (inside(point, r.x + 10, r.y + 388, 300, 52)) return 'endday';
  if (inside(point, 10, 668, 300, 36)) return 'mute';
  if (inside(point, 320, 668, 300, 36)) return 'help';
  return null;
}

/** Market overlay hit zones, when it is open. */
export function marketZoneAt(point) {
  const box = { x: 330, y: 150, w: 620, h: 420 };
  if (!inside(point, box.x, box.y, box.w, box.h)) return 'close';
  if (inside(point, box.x + box.w - 46, box.y + 8, 38, 30)) return 'close';
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const y = box.y + 108 + i * 54;
    if (inside(point, box.x + 350, y, 120, 34)) return `buy:${CROP_ORDER[i]}`;
    if (inside(point, box.x + 480, y, 120, 34)) return `sell:${CROP_ORDER[i]}`;
  }
  if (inside(point, box.x + 40, box.y + box.h - 56, 200, 40)) return 'sellall';
  return null;
}

export function createInput(canvas) {
  const clicks = [];
  let actions = ACTION_NONE;
  const keys = new Set();

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    clicks.push(eventPoint(canvas, event));
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') actions |= ACTION_PAUSE;
    if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
    if (event.key === 'h' || event.key === 'H') actions |= ACTION_HELP;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

  return {
    /** Drain queued clicks since the last call. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** Drain queued action flags since the last call. */
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    /** The seed key (1–5) or tool key (q/e) pressed since the last call. */
    takeSeedKey(state) {
      for (const id of CROP_ORDER) {
        if (keys.has(CROPS[id].key)) {
          keys.delete(CROPS[id].key);
          return id;
        }
      }
      if (keys.has('q')) {
        keys.delete('q');
        state.tool = 'can';
      } else if (keys.has('e')) {
        keys.delete('e');
        state.tool = 'hand';
      }
      return null;
    },
    /** Is Space held right now (for the End Day shortcut)? */
    spacePressed() {
      return keys.has(' ');
    },
  };
}
