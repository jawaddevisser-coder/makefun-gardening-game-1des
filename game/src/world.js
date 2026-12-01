// The allotment's state and rules: twelve beds, seed and harvest stores, coins, the
// season calendar, the daily order, the market stall and the end of each day. A plant
// grows overnight only when its bed is damp; a dry bed two nights running wilts it,
// and two more dry nights kill it. Winter freezes the ground: nothing grows.
import {
  BEDS, CAN_MAX, CROP_ORDER, CROPS, DAYS_PER_SEASON, DIE_AFTER_WILT_DAYS,
  SEASONS, START_COINS, START_SEEDS, WILT_AFTER_DRY_DAYS,
} from './config.js';
import { createCan, dryOvernight, pourOn, refillCan } from './soil.js';
import { daysToRipe, isRipe, sellPrice } from './crops.js';

export const EVENT_NONE = 0;
export const EVENT_YEAR_OVER = 1;

/** A fresh bed: empty soil, dry. */
function emptyBed() {
  return { crop: null, grown: 0, moisture: 0, dryNights: 0, wilted: false, justWatered: 0 };
}

/** A fresh allotment, ready for its first spring morning. */
export function createWorld(random) {
  const state = {
    random,
    beds: Array.from({ length: BEDS.cols * BEDS.rows }, () => emptyBed()),
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    coins: START_COINS,
    season: 0,
    day: 1,
    totalDay: 1,
    can: createCan(),
    tool: 'can',
    selectedSeed: 'radish',
    marketOpen: false,
    order: null,
    orderDone: false,
    message: 'Welcome to Dewdrop Allotment! Pick a seed, plant it, water it.',
    lastSummary: '',
    nightTimer: 0,
    yearOver: false,
    earned: 0,
    harvestedCount: 0,
    gardener: { x: 0.5, y: 0.55 },
    splash: null,
    sparkles: [],
  };
  state.order = makeOrder(state);
  return state;
}

/** A new daily order: a crop, a quantity, a coin bonus. */
export function makeOrder(state) {
  const pick = CROP_ORDER[Math.floor(state.random() * CROP_ORDER.length)];
  const qty = 2 + Math.floor(state.random() * 3);
  return { crop: pick, qty, bonus: 15 + qty * 5 };
}

export function seasonName(state) {
  return SEASONS[state.season];
}

export function isWinter(state) {
  return state.season === 3;
}

export function daysLeftInSeason(state) {
  return DAYS_PER_SEASON - state.day;
}

/** Plant the selected seed in an empty bed. Returns a message for the player. */
export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.crop) return 'That bed is already planted.';
  const seedId = state.selectedSeed;
  if ((state.seeds[seedId] ?? 0) <= 0) return `No ${CROPS[seedId].name} seeds left — buy more at the market.`;
  state.seeds[seedId] -= 1;
  bed.crop = seedId;
  bed.grown = 0;
  bed.dryNights = 0;
  bed.wilted = false;
  state.message = `${CROPS[seedId].name} planted. Water it so it grows tonight!`;
  return state.message;
}

/** Water a bed with the can in hand. */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (state.can.pours <= 0) {
    state.message = 'The can is empty — refill it at the water butt.';
    return state.message;
  }
  if (!pourOn(bed, state.can)) {
    state.message = 'That bed is already soaked.';
    return state.message;
  }
  bed.justWatered = 0.5;
  bed.dryNights = 0;
  bed.wilted = false;
  state.splash = { bed: bedIndex, t: 0.4 };
  state.message = `Watered. Soil is ${bed.moisture >= 2 ? 'soaked' : 'damp'} — the plant will grow tonight.`;
  return state.message;
}

/** Harvest a ripe plant by hand. */
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.crop) return 'Nothing planted here yet.';
  if (!isRipe(bed.crop, bed.grown, state.season)) {
    return `${CROPS[bed.crop].name} is not ripe yet — ${daysToRipe(bed.crop, state.season) - bed.grown} more day(s).`;
  }
  state.harvest[bed.crop] += 1;
  state.harvestedCount += 1;
  const name = CROPS[bed.crop].name;
  state.beds[bedIndex] = emptyBed();
  state.beds[bedIndex].moisture = bed.moisture;
  state.message = `Harvested a ${name}! Sell it at the market stall.`;
  checkOrder(state);
  return state.message;
}

/** Clicking a bed does whatever the tool in hand does. */
export function useBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  state.gardener = bedCentre(bedIndex);
  if (state.tool === 'can') return waterBed(state, bedIndex);
  if (state.tool === 'hand') return harvestBed(state, bedIndex);
  return plantSeed(state, bedIndex);
}

/** Where a bed sits, as a fraction of the field, for the gardener to walk to. */
export function bedCentre(bedIndex) {
  const col = bedIndex % BEDS.cols;
  const row = Math.floor(bedIndex / BEDS.cols);
  return {
    x: (BEDS.x + col * (BEDS.w + BEDS.gapX) + BEDS.w / 2) / 1280,
    y: (BEDS.y + row * (BEDS.h + BEDS.gapY) + BEDS.h * 0.85) / 720,
  };
}

/** Refill the can at the water butt. */
export function refillAtButt(state) {
  if (!refillCan(state.can)) {
    state.message = 'The can is already full.';
    return state.message;
  }
  state.message = 'Can refilled — 6 pours ready.';
  return state.message;
}

/** Sell every harvested crop, at this season's prices. */
export function sellAll(state) {
  let gained = 0;
  let sold = 0;
  for (const id of CROP_ORDER) {
    const count = state.harvest[id];
    if (count > 0) {
      gained += count * sellPrice(id, state.season);
      sold += count;
      state.harvest[id] = 0;
    }
  }
  if (sold === 0) {
    state.message = 'Nothing harvested to sell yet.';
    return state.message;
  }
  state.coins += gained;
  state.earned += gained;
  state.message = `Sold ${sold} crop(s) for ${gained} coins!`;
  return state.message;
}

/** Sell one kind of harvest. */
export function sellCrop(state, cropId) {
  const count = state.harvest[cropId];
  if (count <= 0) return `No ${CROPS[cropId].name} harvested to sell.`;
  const gained = count * sellPrice(cropId, state.season);
  state.harvest[cropId] = 0;
  state.coins += gained;
  state.earned += gained;
  state.message = `Sold ${count} ${CROPS[cropId].name} for ${gained} coins!`;
  return state.message;
}

/** Buy one seed of a kind, if the coins stretch. */
export function buySeed(state, cropId) {
  const price = CROPS[cropId].seedPrice;
  if (state.coins < price) {
    state.message = `Not enough coins for ${CROPS[cropId].name} seed (${price}c).`;
    return state.message;
  }
  state.coins -= price;
  state.seeds[cropId] += 1;
  state.message = `Bought a ${CROPS[cropId].name} seed for ${price} coins.`;
  return state.message;
}

/** Has today's order been filled? Pay the bonus once. */
export function checkOrder(state) {
  const order = state.order;
  if (!order || state.orderDone) return;
  if (state.harvest[order.crop] >= order.qty) {
    state.orderDone = true;
    state.coins += order.bonus;
    state.earned += order.bonus;
    state.message = `Order filled! ${order.qty} ${CROPS[order.crop].name} — bonus ${order.bonus} coins!`;
  }
}

/** Advance one frame of timers (splashes, wilting animation). */
export function step(state, dt) {
  if (state.splash) {
    state.splash.t -= dt;
    if (state.splash.t <= 0) state.splash = null;
  }
  for (const bed of state.beds) {
    if (bed.justWatered > 0) bed.justWatered = Math.max(0, bed.justWatered - dt);
  }
  if (state.nightTimer > 0) state.nightTimer = Math.max(0, state.nightTimer - dt);
}

/** End the day: night falls, damp plants grow, dry ones suffer, the calendar moves. */
export function endDay(state) {
  if (state.yearOver) return EVENT_NONE;
  state.nightTimer = 1.2;
  let grown = 0;
  let wilted = 0;
  let died = 0;
  const frozen = isWinter(state);
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    if (frozen) continue;
    if (bed.moisture >= 1) {
      bed.grown += 1;
      bed.dryNights = 0;
      grown += 1;
    } else {
      bed.dryNights += 1;
      if (bed.dryNights >= WILT_AFTER_DRY_DAYS + DIE_AFTER_WILT_DAYS) {
        bed.crop = null;
        bed.grown = 0;
        bed.dryNights = 0;
        bed.wilted = false;
        died += 1;
      } else if (bed.dryNights >= WILT_AFTER_DRY_DAYS) {
        bed.wilted = true;
        wilted += 1;
      }
    }
  }
  dryOvernight(state.beds);
  state.lastSummary = frozen
    ? `Day ${state.totalDay} — Winter: the ground is frozen, nothing grew.`
    : `Day ${state.totalDay} — ${grown} plant(s) grew${wilted ? `, ${wilted} wilted (dry!)` : ''}${died ? `, ${died} died of thirst` : ''}.`;
  state.day += 1;
  state.totalDay += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.season += 1;
    if (state.season > 3) {
      state.season = 3;
      state.yearOver = true;
      state.message = 'The year is over — what a harvest!';
      return EVENT_YEAR_OVER;
    }
    state.message = `A new season: ${SEASONS[state.season]}! ${frozen ? '' : 'Check the calendar for the favourite crop.'}`;
  } else {
    state.message = state.lastSummary;
  }
  state.order = makeOrder(state);
  state.orderDone = false;
  return EVENT_NONE;
}

/** Start a fresh year, keeping nothing but the best score (handled by main.js). */
export function resetYear(state) {
  const fresh = createWorld(state.random);
  Object.assign(state, fresh);
}

/** Coins on hand plus the value of everything harvested: the score. */
export function score(state) {
  let value = state.coins;
  for (const id of CROP_ORDER) value += state.harvest[id] * sellPrice(id, state.season);
  return value;
}
