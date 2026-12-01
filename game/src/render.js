// Everything on screen, drawn procedurally on one canvas: the season sky, the twelve
// beds with plants at five growth stages, the gardener with the watering can in hand,
// the seed and harvest panels, the season calendar, the market stall and the screens
// (title, paused, year over). No images, no fonts from anywhere: system sans-serif only.
import {
  BEDS, CROP_ORDER, CROPS, DAYS_PER_SEASON, FIELD, PANEL, PALETTE, SEASON_KEYS, SEASONS,
} from './config.js';
import { daysToRipe, favouritesOf, growthStage, isRipe, sellPrice } from './crops.js';
import { daysLeftInSeason, isWinter, score, seasonName } from './world.js';
import { moistureWord } from './soil.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** One leaf: an ellipse rotated around its base. */
function leaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A plant at one growth stage, drawn at (cx, baseY) with `size` roughly its height. */
export function drawPlant(ctx, cropId, stage, cx, baseY, size, wilted, time) {
  const droop = wilted ? 0.5 : 0;
  const sway = wilted ? 0 : Math.sin(time * 1.6 + cx * 0.05) * 0.05;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (stage === 0) {
    // A fresh mound with the seed just tucked in.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(0, -4, size * 0.32, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, -8, size * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Two small leaves.
    leaf(ctx, 0, -2, size * 0.34, size * 0.2, -0.5 - droop, '#5da338');
    leaf(ctx, 0, -2, size * 0.34, size * 0.2, 0.5 + droop, '#6fbf45');
  } else if (stage === 2) {
    // A leafy bush, coloured by crop.
    const greens = { radish: '#4e9a3d', lettuce: '#8fce62', carrot: '#3f8f3a', tomato: '#2f7d33', pumpkin: '#55803a' };
    const g = greens[cropId] ?? '#4e9a3d';
    leaf(ctx, 0, -2, size * 0.55, size * 0.3, -0.7 - droop, g);
    leaf(ctx, 0, -2, size * 0.6, size * 0.3, -0.15 - droop, '#6fbf45');
    leaf(ctx, 0, -2, size * 0.55, size * 0.3, 0.45 + droop, g);
    leaf(ctx, 0, -2, size * 0.5, size * 0.26, 0.95 + droop, '#7cc24f');
  } else if (stage === 3) {
    // Flowering or young fruit: bush plus blossom or first fruit.
    const greens = { radish: '#4e9a3d', lettuce: '#8fce62', carrot: '#3f8f3a', tomato: '#2f7d33', pumpkin: '#55803a' };
    const g = greens[cropId] ?? '#4e9a3d';
    leaf(ctx, 0, -2, size * 0.5, size * 0.28, -0.6 - droop, g);
    leaf(ctx, 0, -2, size * 0.55, size * 0.28, 0.1 - droop, '#6fbf45');
    leaf(ctx, 0, -2, size * 0.5, size * 0.28, 0.8 + droop, g);
    if (cropId === 'lettuce') {
      ctx.fillStyle = '#c9e89a';
      ctx.beginPath();
      ctx.arc(0, -size * 0.42, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'tomato') {
      ctx.fillStyle = '#f7d54a';
      for (const [dx, dy] of [[-10, -26], [8, -32], [0, -18]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cropId === 'radish') {
      ctx.fillStyle = '#e85d75';
      ctx.beginPath();
      ctx.arc(0, -size * 0.3, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'carrot') {
      ctx.fillStyle = '#f2a541';
      ctx.beginPath();
      ctx.moveTo(-6, -size * 0.28);
      ctx.lineTo(6, -size * 0.28);
      ctx.lineTo(0, -size * 0.12);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.arc(0, -size * 0.3, size * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Ripe: the crop itself, big and unmistakable, with a sparkle.
    if (cropId === 'radish') {
      leaf(ctx, 0, -size * 0.42, size * 0.4, size * 0.18, -0.5, '#4e9a3d');
      leaf(ctx, 0, -size * 0.42, size * 0.4, size * 0.18, 0.5, '#6fbf45');
      ctx.fillStyle = '#e84a63';
      ctx.beginPath();
      ctx.arc(0, -size * 0.22, size * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f78ba0';
      ctx.beginPath();
      ctx.arc(-size * 0.07, -size * 0.3, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'lettuce') {
      ctx.fillStyle = '#a8d94e';
      for (const [dx, dy, r] of [[-12, -14, 13], [12, -14, 13], [0, -24, 15], [0, -10, 14]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d6ec9a';
      ctx.beginPath();
      ctx.arc(0, -18, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropId === 'carrot') {
      leaf(ctx, 0, -size * 0.5, size * 0.42, size * 0.16, -0.4, '#3f8f3a');
      leaf(ctx, 0, -size * 0.5, size * 0.42, size * 0.16, 0.1, '#57ab4a');
      leaf(ctx, 0, -size * 0.5, size * 0.42, size * 0.16, 0.6, '#3f8f3a');
      ctx.fillStyle = '#f2831e';
      ctx.beginPath();
      ctx.moveTo(-11, -size * 0.5);
      ctx.lineTo(11, -size * 0.5);
      ctx.lineTo(0, -size * 0.06);
      ctx.closePath();
      ctx.fill();
    } else if (cropId === 'tomato') {
      leaf(ctx, 0, -2, size * 0.5, size * 0.26, -0.6, '#2f7d33');
      leaf(ctx, 0, -2, size * 0.55, size * 0.26, 0.2, '#3f9a3a');
      leaf(ctx, 0, -2, size * 0.5, size * 0.26, 0.9, '#2f7d33');
      ctx.fillStyle = '#e8332a';
      for (const [dx, dy] of [[-12, -26], [10, -30], [0, -16]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, size * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff8a7a';
      ctx.beginPath();
      ctx.arc(-14, -30, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pumpkin: one big orange fruit with ribs.
      ctx.fillStyle = '#f2831e';
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.24, size * 0.34, size * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a1e';
      ctx.lineWidth = 2;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.ellipse(dx * 0.5, -size * 0.24, size * 0.1, size * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#3f8f3a';
      ctx.fillRect(-2, -size * 0.52, 4, 8);
    }
    // Sparkle for ripe crops.
    const tw = 0.5 + 0.5 * Math.sin(time * 4 + cx * 0.1);
    ctx.fillStyle = `rgba(255, 240, 140, ${0.5 + 0.5 * tw})`;
    const sx = size * 0.3;
    const sy = -size * 0.55;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 6);
    ctx.lineTo(sx + 2, sy - 2);
    ctx.lineTo(sx + 6, sy);
    ctx.lineTo(sx + 2, sy + 2);
    ctx.lineTo(sx, sy + 6);
    ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 6, sy);
    ctx.lineTo(sx - 2, sy - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The gardener: straw hat, teal shirt, and the watering can in hand. */
function drawGardener(ctx, x, y, time, holdingCan) {
  const bob = Math.sin(time * 2) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-9, -16, 7, 16);
  ctx.fillRect(2, -16, 7, 16);
  // Body (teal shirt).
  ctx.fillStyle = '#2e8b8b';
  roundRect(ctx, -13, -38, 26, 24, 7);
  ctx.fill();
  // Arm + watering can.
  ctx.strokeStyle = '#2e8b8b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -32);
  ctx.lineTo(24, -24);
  ctx.stroke();
  if (holdingCan) {
    ctx.fillStyle = '#7fb3d5';
    roundRect(ctx, 20, -30, 26, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#5a8fb0';
    ctx.fillRect(42, -26, 12, 5);
    ctx.beginPath();
    ctx.moveTo(44, -24);
    ctx.lineTo(56, -18);
    ctx.lineTo(56, -12);
    ctx.lineTo(44, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8d8f0';
    ctx.fillRect(20, -34, 10, 5);
  }
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -46, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -52, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -54, 9, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

/** One garden bed: soil (darker when damp), plant, moisture dots, labels. */
function drawBed(ctx, state, index, palette, time) {
  const col = index % BEDS.cols;
  const row = Math.floor(index / BEDS.cols);
  const x = BEDS.x + col * (BEDS.w + BEDS.gapX);
  const y = BEDS.y + row * (BEDS.h + BEDS.gapY);
  const bed = state.beds[index];
  const frozen = isWinter(state);

  // Wooden edge, then soil.
  ctx.fillStyle = palette.bedEdge;
  roundRect(ctx, x - 4, y - 4, BEDS.w + 8, BEDS.h + 8, 10);
  ctx.fill();
  ctx.fillStyle = frozen ? '#e8eef2' : bed.moisture >= 2 ? palette.soilWet : bed.moisture === 1 ? '#6f4526' : palette.soil;
  roundRect(ctx, x, y, BEDS.w, BEDS.h, 8);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (BEDS.h / 4) * i);
    ctx.lineTo(x + BEDS.w - 10, y + (BEDS.h / 4) * i);
    ctx.stroke();
  }
  if (bed.crop) {
    const needed = daysToRipe(bed.crop, state.season);
    const ripe = isRipe(bed.crop, bed.grown, state.season);
    const shownStage = ripe ? 4 : growthStage(bed.grown, needed);
    drawPlant(ctx, bed.crop, shownStage, x + BEDS.w / 2, y + BEDS.h - 34, 64, bed.wilted, time);
    text(ctx, CROPS[bed.crop].name, x + BEDS.w / 2, y + BEDS.h - 8, 15, '#ffffff', 'center');
    if (ripe) {
      ctx.fillStyle = '#ffd94a';
      roundRect(ctx, x + BEDS.w / 2 - 52, y + 30, 104, 24, 12);
      ctx.fill();
      text(ctx, 'READY!', x + BEDS.w / 2, y + 48, 15, '#5a3a00', 'center');
    } else if (bed.wilted) {
      ctx.fillStyle = '#e85d3a';
      roundRect(ctx, x + BEDS.w / 2 - 44, y + 30, 88, 24, 12);
      ctx.fill();
      text(ctx, 'WILTED', x + BEDS.w / 2, y + 48, 15, '#ffffff', 'center');
    }
    // Growth pips, top-right: filled dots show progress to ripe.
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i < shownStage ? '#ffd94a' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(x + BEDS.w - 16 - i * 14, y + 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    text(ctx, 'empty bed', x + BEDS.w / 2, y + BEDS.h / 2 - 6, 15, 'rgba(255,255,255,0.55)', 'center');
    text(ctx, 'plant a seed', x + BEDS.w / 2, y + BEDS.h / 2 + 14, 13, 'rgba(255,255,255,0.45)', 'center');
  }
  // Moisture dots + word, top-left: blue = wet, grey = dry.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < bed.moisture ? '#5ab8e8' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x + 14 + i * 14, y + 16, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, moistureWord(bed.moisture), x + 40, y + 21, 12, 'rgba(255,255,255,0.85)', 'left');
  // Splash droplets right after watering.
  if (state.splash && state.splash.bed === index) {
    const drops = 6;
    for (let i = 0; i < drops; i += 1) {
      const dx = (i / drops - 0.5) * 90;
      const dy = -30 - ((i * 37) % 40);
      ctx.fillStyle = 'rgba(120, 200, 240, 0.9)';
      ctx.beginPath();
      ctx.arc(x + BEDS.w / 2 + dx, y + 60 + dy * state.splash.t, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The top strip: title, the season calendar, the day, and the coins. */
function drawTopBar(ctx, state, palette) {
  ctx.fillStyle = palette.panel;
  ctx.fillRect(PANEL.top.x, PANEL.top.y, PANEL.top.w, PANEL.top.h);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 74, 1280, 3);
  text(ctx, 'Dewdrop Allotment', 16, 34, 30, palette.text);
  text(ctx, 'a community garden game', 16, 58, 14, '#6a7a5a', 'left', 'normal');

  // Season calendar: four chips, the current one lit up.
  const chipW = 108;
  const chipH = 44;
  const chipY = 14;
  const chipGap = 10;
  for (let i = 0; i < SEASONS.length; i += 1) {
    const chipX = 470 + i * (chipW + chipGap);
    const active = i === state.season;
    ctx.fillStyle = active ? palette.accent : '#e8e2d0';
    roundRect(ctx, chipX, chipY, chipW, chipH, 9);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, chipX, chipY, chipW, chipH, 9);
      ctx.stroke();
    }
    text(ctx, SEASONS[i], chipX + chipW / 2, chipY + 19, 16, active ? '#ffffff' : '#5a5344', 'center');
    const fav = favouritesOf(i).map((id) => CROPS[id].name).join(' & ');
    text(ctx, `★ ${fav}`, chipX + chipW / 2, chipY + 37, 11, active ? '#fff3c4' : '#8a8266', 'center', 'normal');
  }
  text(
    ctx,
    `Day ${state.day} of ${DAYS_PER_SEASON} — ${seasonName(state)}  ·  ${daysLeftInSeason(state)} day(s) left${isWinter(state) ? ' · ground frozen' : ''}`,
    470, 70, 14, palette.text, 'left', 'normal',
  );
  text(ctx, `${state.coins} coins`, 1264, 40, 26, palette.text, 'right');
  text(ctx, `Year day ${state.totalDay} of 28`, 1264, 62, 13, '#6a7a5a', 'right', 'normal');
}

/** Left panel: the seed store and the harvest store, side by side in one list. */
function drawLeftPanel(ctx, state, palette) {
  const p = PANEL.left;
  ctx.fillStyle = palette.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = palette.bedEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();

  text(ctx, 'SEEDS', p.x + 12, p.y + 24, 17, palette.text);
  text(ctx, 'click to pick', p.x + p.w - 12, p.y + 24, 12, '#6a7a5a', 'right', 'normal');
  const seedTop = p.y + 40;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const rowY = seedTop + i * 30;
    const selected = state.tool === id;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, p.x + 8, rowY - 2, p.w - 16, 28, 8);
      ctx.fill();
    }
    const star = CROPS[id].favourite === state.season ? ' ★' : '';
    text(ctx, `${CROPS[id].key} ${CROPS[id].name}${star}`, p.x + 14, rowY + 19, 15, palette.text);
    text(ctx, `x${state.seeds[id]}`, p.x + p.w - 14, rowY + 19, 15, palette.text, 'right');
  }

  const harvestTitleY = p.y + 206;
  text(ctx, 'HARVEST', p.x + 12, harvestTitleY, 17, palette.text);
  text(ctx, 'sell at market', p.x + p.w - 12, harvestTitleY, 12, '#6a7a5a', 'right', 'normal');
  const harvestTop = p.y + 228;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const rowY = harvestTop + i * 30;
    const price = sellPrice(id, state.season);
    text(ctx, CROPS[id].name, p.x + 14, rowY + 19, 15, palette.text);
    text(ctx, `x${state.harvest[id]}`, p.x + 104, rowY + 19, 15, palette.text, 'left');
    text(ctx, `${price}c`, p.x + p.w - 14, rowY + 19, 15, '#2f7d33', 'right');
  }
  text(ctx, `Score: ${score(state)}`, p.x + 12, p.y + p.h - 20, 14, palette.text);
}

/** Right panel: tools, market, water butt, the daily order and End Day. */
function drawRightPanel(ctx, state, palette, time) {
  const p = PANEL.right;
  ctx.fillStyle = palette.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = palette.bedEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();

  text(ctx, 'TOOLS  (Q / E)', p.x + 12, p.y + 26, 17, palette.text);
  // Watering can card.
  const canSelected = state.tool === 'can';
  ctx.fillStyle = canSelected ? '#cfe8f7' : '#e8e2d0';
  roundRect(ctx, p.x + 10, p.y + 40, 148, 64, 9);
  ctx.fill();
  if (canSelected) {
    ctx.strokeStyle = '#2e8b8b';
    ctx.lineWidth = 3;
    roundRect(ctx, p.x + 10, p.y + 40, 148, 64, 9);
    ctx.stroke();
  }
  // A small watering can drawn on the card.
  ctx.fillStyle = '#5a8fb0';
  roundRect(ctx, p.x + 22, p.y + 62, 34, 20, 4);
  ctx.fill();
  ctx.fillRect(p.x + 52, p.y + 66, 16, 5);
  ctx.fillStyle = '#7fb3d5';
  ctx.fillRect(p.x + 22, p.y + 56, 12, 6);
  text(ctx, 'Watering can', p.x + 66, p.y + 62, 14, palette.text);
  text(ctx, `${state.can.pours}/${state.can.max} pours`, p.x + 66, p.y + 82, 13, '#5a5344', 'left', 'normal');
  // Pour meter: six drops.
  for (let i = 0; i < state.can.max; i += 1) {
    ctx.fillStyle = i < state.can.pours ? '#3a9bd4' : '#cfc8b4';
    ctx.beginPath();
    ctx.arc(p.x + 26 + i * 12, p.y + 96, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hand card.
  const handSelected = state.tool === 'hand';
  ctx.fillStyle = handSelected ? '#cfe8f7' : '#e8e2d0';
  roundRect(ctx, p.x + 162, p.y + 40, 148, 64, 9);
  ctx.fill();
  if (handSelected) {
    ctx.strokeStyle = '#2e8b8b';
    ctx.lineWidth = 3;
    roundRect(ctx, p.x + 162, p.y + 40, 148, 64, 9);
    ctx.stroke();
  }
  text(ctx, '✋ Hand', p.x + 174, p.y + 66, 16, palette.text);
  text(ctx, 'harvest ripe crops', p.x + 174, p.y + 88, 12, '#5a5344', 'left', 'normal');

  // Market stall + water butt buttons.
  ctx.fillStyle = '#e8a13a';
  roundRect(ctx, p.x + 10, p.y + 128, 300, 44, 9);
  ctx.fill();
  text(ctx, '🏪  Market stall — buy seeds, sell crops', p.x + 160, p.y + 156, 15, '#ffffff', 'center');
  ctx.fillStyle = '#5a9bd4';
  roundRect(ctx, p.x + 10, p.y + 178, 300, 44, 9);
  ctx.fill();
  text(ctx, '💧  Water butt — refill the can (free)', p.x + 160, p.y + 206, 15, '#ffffff', 'center');

  // Today's order board.
  ctx.fillStyle = '#fdf3cf';
  roundRect(ctx, p.x + 10, p.y + 236, 300, 84, 9);
  ctx.fill();
  ctx.strokeStyle = '#c9a24e';
  ctx.lineWidth = 2;
  roundRect(ctx, p.x + 10, p.y + 236, 300, 84, 9);
  ctx.stroke();
  text(ctx, "TODAY'S ORDER", p.x + 22, p.y + 262, 15, palette.text);
  const order = state.order;
  if (order) {
    const have = state.harvest[order.crop];
    text(
      ctx,
      `${order.qty}× ${CROPS[order.crop].name}  (${have}/${order.qty})  →  +${order.bonus}c`,
      p.x + 22, p.y + 290, 15, state.orderDone ? '#2f7d33' : palette.text, 'left', 'normal',
    );
    text(ctx, state.orderDone ? '✓ Filled! Bonus paid.' : 'Harvest to fill it.', p.x + 22, p.y + 312, 13, '#6a7a5a', 'left', 'normal');
  }

  // End Day button.
  ctx.fillStyle = '#3f7d3a';
  roundRect(ctx, p.x + 10, p.y + 388, 300, 52, 10);
  ctx.fill();
  text(ctx, '🌙  END DAY  (Space)', p.x + 160, p.y + 421, 20, '#ffffff', 'center');
  void time;
}

/** Bottom bar: the message line and the keys. */
function drawBottomBar(ctx, state, palette, muted) {
  ctx.fillStyle = palette.panel;
  ctx.fillRect(0, 560, 1280, 160);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 560, 1280, 3);
  text(ctx, state.message, 16, 596, 17, palette.text, 'left', 'normal');
  if (state.lastSummary) text(ctx, state.lastSummary, 16, 624, 15, '#5a7a3a', 'left', 'normal');
  text(ctx, 'Click a bed to plant, water or harvest · 1–5 pick a seed · Q can · E hand · Space end day · P pause · M mute · H help', 16, 652, 14, '#6a7a5a', 'left', 'normal');
  ctx.fillStyle = '#e8e2d0';
  roundRect(ctx, 10, 668, 300, 36, 8);
  ctx.fill();
  text(ctx, muted ? '🔇 Sound: off (M)' : '🔊 Sound: on (M)', 160, 692, 14, palette.text, 'center');
  ctx.fillStyle = '#e8e2d0';
  roundRect(ctx, 320, 668, 300, 36, 8);
  ctx.fill();
  text(ctx, '❓ Help (H)', 470, 692, 14, palette.text, 'center');
}

/** The market overlay: buy seeds and sell harvests, with favourite-season prices. */
function drawMarket(ctx, state, palette) {
  ctx.fillStyle = 'rgba(30, 40, 25, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const box = { x: 330, y: 150, w: 620, h: 420 };
  ctx.fillStyle = palette.panel;
  roundRect(ctx, box.x, box.y, box.w, box.h, 14);
  ctx.fill();
  ctx.strokeStyle = palette.bedEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, box.x, box.y, box.w, box.h, 14);
  ctx.stroke();
  text(ctx, '🏪  Market Stall', box.x + 30, box.y + 44, 26, palette.text);
  text(ctx, `You have ${state.coins} coins`, box.x + 30, box.y + 70, 16, palette.text, 'left', 'normal');
  text(ctx, '✕', box.x + box.w - 28, box.y + 40, 22, palette.text, 'center');
  text(ctx, 'Crop', box.x + 30, box.y + 92, 14, '#6a7a5a');
  text(ctx, 'Have', box.x + 210, box.y + 92, 14, '#6a7a5a');
  text(ctx, 'Buy seed', box.x + 350, box.y + 92, 14, '#6a7a5a');
  text(ctx, 'Sell harvest', box.x + 480, box.y + 92, 14, '#6a7a5a');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const y = box.y + 108 + i * 54;
    const star = CROPS[id].favourite === state.season ? ' ★ +50%' : '';
    text(ctx, `${CROPS[id].name}${star}`, box.x + 30, y + 26, 16, palette.text);
    text(ctx, `${state.seeds[id]} seeds · ${state.harvest[id]} picked`, box.x + 210, y + 26, 14, palette.text, 'left', 'normal');
    ctx.fillStyle = '#3f7d3a';
    roundRect(ctx, box.x + 350, y, 120, 34, 8);
    ctx.fill();
    text(ctx, `Buy ${CROPS[id].seedPrice}c`, box.x + 410, y + 23, 14, '#ffffff', 'center');
    ctx.fillStyle = state.harvest[id] > 0 ? '#e8a13a' : '#b8b0a0';
    roundRect(ctx, box.x + 480, y, 120, 34, 8);
    ctx.fill();
    text(ctx, `Sell ${sellPrice(id, state.season)}c`, box.x + 540, y + 23, 14, '#ffffff', 'center');
  }
  ctx.fillStyle = '#3f7d3a';
  roundRect(ctx, box.x + 40, box.y + box.h - 56, 200, 40, 9);
  ctx.fill();
  text(ctx, 'Sell everything', box.x + 140, box.y + box.h - 29, 16, '#ffffff', 'center');
  text(ctx, 'Click outside or ✕ to close', box.x + box.w - 30, box.y + box.h - 29, 14, '#6a7a5a', 'right', 'normal');
}

/** Season dressing: blossoms in spring, sun in summer, falling leaves in autumn, snow in winter. */
function drawSeasonDressing(ctx, state, palette, time) {
  const key = SEASON_KEYS[state.season];
  if (key === 'spring') {
    ctx.fillStyle = 'rgba(232, 106, 146, 0.5)';
    for (let i = 0; i < 12; i += 1) {
      const x = 60 + ((i * 97) % 1160);
      const y = 90 + ((i * 53) % 440);
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'summer') {
    ctx.fillStyle = '#f7d54a';
    ctx.beginPath();
    ctx.arc(1210, 40, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7d54a';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(1210 + Math.cos(a) * 28, 40 + Math.sin(a) * 28);
      ctx.lineTo(1210 + Math.cos(a) * 38, 40 + Math.sin(a) * 38);
      ctx.stroke();
    }
  } else if (key === 'autumn') {
    for (let i = 0; i < 14; i += 1) {
      const fall = (time * 22 + i * 61) % 460;
      const x = 40 + ((i * 89) % 1200) + Math.sin(time + i) * 12;
      ctx.fillStyle = i % 2 ? 'rgba(201, 106, 30, 0.75)' : 'rgba(232, 161, 58, 0.75)';
      ctx.beginPath();
      ctx.ellipse(x, 90 + fall, 6, 3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 24; i += 1) {
      const fall = (time * 14 + i * 47) % 460;
      const x = 30 + ((i * 53) % 1220) + Math.sin(time * 0.7 + i) * 8;
      ctx.beginPath();
      ctx.arc(x, 90 + fall, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void palette;
}

/** A dark night veil while the day turns over. */
function drawNight(ctx, state) {
  if (state.nightTimer <= 0) return;
  const alpha = Math.min(0.55, state.nightTimer * 0.5);
  ctx.fillStyle = `rgba(20, 28, 60, ${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, '🌙 Night falls… the garden grows', FIELD.width / 2, FIELD.height / 2, 30, '#ffffff', 'center');
}

function drawPlay(ctx, state, best, muted, time) {
  const palette = PALETTE[SEASON_KEYS[state.season]];
  ctx.fillStyle = palette.sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = palette.grass;
  ctx.fillRect(0, 76, FIELD.width, 484);
  ctx.fillStyle = palette.grassDark;
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 173) % 1280;
    const y = 90 + ((i * 89) % 450);
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSeasonDressing(ctx, state, palette, time);
  drawTopBar(ctx, state, palette);
  drawLeftPanel(ctx, state, palette);
  for (let i = 0; i < state.beds.length; i += 1) drawBed(ctx, state, i, palette, time);
  drawGardener(ctx, state.gardener.x * FIELD.width, state.gardener.y * FIELD.height, time, state.tool === 'can');
  drawRightPanel(ctx, state, palette, time);
  drawBottomBar(ctx, state, palette, muted);
  drawNight(ctx, state);
  if (state.marketOpen) drawMarket(ctx, state, palette);
  void best;
}

function drawTitle(ctx, state, best, time) {
  const palette = PALETTE.spring;
  drawPlay(ctx, state, best, false, time);
  ctx.fillStyle = 'rgba(30, 45, 25, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = palette.panel;
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.fill();
  ctx.strokeStyle = palette.bedEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 420, 18);
  ctx.stroke();
  text(ctx, '🌱 Dewdrop Allotment', 640, 220, 40, palette.text, 'center');
  text(ctx, 'Grow a community garden through four seasons.', 640, 262, 18, palette.text, 'center', 'normal');
  text(ctx, 'Plant seeds · water the beds · harvest ripe crops', 640, 296, 17, palette.text, 'center', 'normal');
  text(ctx, 'Sell at the market · fill the daily order · mind the seasons', 640, 324, 17, palette.text, 'center', 'normal');
  text(ctx, 'Winter freezes the ground — plan ahead!', 640, 352, 17, '#c94f1e', 'center', 'normal');
  text(ctx, 'Click or press Space to start', 640, 420, 24, '#3f7d3a', 'center');
  text(ctx, '1–5 seeds · Q watering can · E hand · Space end day · P pause', 640, 460, 15, '#6a7a5a', 'center', 'normal');
  if (best > 0) text(ctx, `Best score: ${best}`, 640, 500, 17, palette.text, 'center');
  text(ctx, 'A year is 28 days. How many coins can you grow?', 640, 534, 15, '#6a7a5a', 'center', 'normal');
}

function drawPaused(ctx, state, best, time) {
  drawPlay(ctx, state, best, false, time);
  ctx.fillStyle = 'rgba(30, 45, 25, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'Paused', FIELD.width / 2, 330, 48, '#ffffff', 'center');
  text(ctx, 'Press P or click to keep gardening', FIELD.width / 2, 380, 20, '#ffffff', 'center', 'normal');
}

function drawOver(ctx, state, best, time) {
  const palette = PALETTE[SEASON_KEYS[state.season]];
  drawPlay(ctx, state, best, false, time);
  ctx.fillStyle = 'rgba(30, 45, 25, 0.65)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = palette.panel;
  roundRect(ctx, 340, 160, 600, 400, 18);
  ctx.fill();
  ctx.strokeStyle = palette.bedEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 160, 600, 400, 18);
  ctx.stroke();
  text(ctx, '🍂 The year is over!', 640, 230, 38, palette.text, 'center');
  text(ctx, `Final score: ${score(state)}`, 640, 292, 26, palette.text, 'center');
  text(ctx, `Coins earned: ${state.earned}  ·  Crops harvested: ${state.harvestedCount}`, 640, 336, 18, palette.text, 'center', 'normal');
  text(ctx, `Best score: ${Math.max(best, score(state))}`, 640, 372, 18, palette.text, 'center', 'normal');
  text(ctx, 'Click or press Space to plant a new year', 640, 440, 22, '#3f7d3a', 'center');
  text(ctx, 'Tip: favourite-season crops grow a day faster and sell for +50%.', 640, 486, 15, '#6a7a5a', 'center', 'normal');
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(30, 45, 25, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#fdf8ea';
  roundRect(ctx, 380, 180, 520, 360, 16);
  ctx.fill();
  text(ctx, 'How to play', 640, 236, 30, '#2c3a22', 'center');
  const lines = [
    '1–5: pick a seed, then click an empty bed to plant it.',
    'Q: watering can — click a bed to water it (6 pours).',
    'E: hand — click a ripe crop to harvest it.',
    'Plants grow overnight only when their bed is damp.',
    'Dry two nights in a row: the plant wilts. Dry more: it dies.',
    'Market stall: buy seeds, sell harvests. ★ crops sell +50%.',
    'Winter: the ground is frozen, nothing grows — sell & plan.',
    'Space: end the day. P: pause. M: mute. H: close this help.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 280 + i * 30, 15, '#2c3a22', 'center', 'normal'));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    draw(state, screen, best, muted, time, showHelp) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, time);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx, state, best, time);
      else if (screen === SCREEN_OVER) drawOver(ctx, state, best, time);
      else drawPlay(ctx, state, best, muted, time);
      if (showHelp) drawHelp(ctx, state);
    },
  };
}
