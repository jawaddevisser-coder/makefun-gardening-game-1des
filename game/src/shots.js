// The screenshot scenes behind ?shot=cover|spring|summer|autumn. Each one plays the
// real rules forward from a fresh world — planting, watering and ending days through
// the same world functions the player uses — so every frame is what a real game looks
// like and the same seed always gives the same frame.
import { CROP_ORDER } from './config.js';
import {
  bedCentre, endDay, harvestBed, plantSeed, refillAtButt, resetYear, waterBed,
} from './world.js';
import { SCREEN_PLAY } from './render.js';

/** Give the staging world plenty of seed to plant with. */
function stockSeeds(state) {
  for (const id of CROP_ORDER) state.seeds[id] = 9;
}

/** Water every planted bed once, refilling the can at the butt as needed. */
function waterAll(state) {
  for (let i = 0; i < state.beds.length; i += 1) {
    if (!state.beds[i].crop) continue;
    if (state.can.pours <= 0) refillAtButt(state);
    waterBed(state, i);
  }
}

/** Plant one crop in one bed. */
function plant(state, bedIndex, cropId) {
  state.selectedSeed = cropId;
  state.tool = cropId;
  plantSeed(state, bedIndex);
}

/** Water the beds, then end the day, `times` times. */
function advanceDays(state, times) {
  for (let i = 0; i < times; i += 1) {
    waterAll(state);
    endDay(state);
  }
}

/** The cover: Summer day 4, every growth stage on screen at once. */
function stageCover(state) {
  state.season = 1;
  state.day = 1;
  state.totalDay = 8;
  stockSeeds(state);
  // Stagger the crops so the frame holds stages 0 to 4 at once.
  plant(state, 0, 'radish');
  plant(state, 1, 'radish');
  plant(state, 2, 'lettuce');
  plant(state, 3, 'lettuce');
  plant(state, 4, 'carrot');
  plant(state, 5, 'carrot');
  plant(state, 6, 'tomato');
  plant(state, 7, 'tomato');
  plant(state, 8, 'pumpkin');
  plant(state, 9, 'pumpkin');
  plant(state, 10, 'lettuce');
  plant(state, 11, 'carrot');
  advanceDays(state, 3);
  // Harvest two ripe radishes, then replant both beds so fresh seedlings show too.
  state.tool = 'hand';
  harvestBed(state, 1);
  harvestBed(state, 0);
  plant(state, 0, 'radish');
  plant(state, 1, 'radish');
  // Dampen every bed again so the soil reads dark and watered, then leave the
  // gardener mid-bed with the can, watering a tomato.
  waterAll(state);
  state.tool = 'can';
  state.gardener = bedCentre(6);
  if (state.can.pours <= 0) refillAtButt(state);
  waterBed(state, 6);
  state.can.pours = 4;
  state.coins = 86;
  state.message = 'Summer day 4 — the beds are bursting. Water, harvest, sell!';
  state.lastSummary = 'Yesterday: 5 plants grew · 2 radishes harvested.';
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Spring day 2: the first seedlings, the can in hand, the water butt nearby. */
function stageSpring(state) {
  state.season = 0;
  state.day = 1;
  state.totalDay = 1;
  stockSeeds(state);
  plant(state, 0, 'radish');
  plant(state, 1, 'lettuce');
  plant(state, 2, 'lettuce');
  plant(state, 3, 'carrot');
  plant(state, 4, 'radish');
  plant(state, 5, 'tomato');
  advanceDays(state, 1);
  waterAll(state);
  state.tool = 'can';
  state.gardener = bedCentre(0);
  if (state.can.pours <= 0) refillAtButt(state);
  waterBed(state, 0);
  state.can.pours = 5;
  state.coins = 30;
  state.message = 'Spring day 2 — first seedlings are up. Keep the soil damp!';
  state.lastSummary = 'Yesterday: 3 plants grew.';
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Summer day 6: ripe crops everywhere and the market stall open. */
function stageSummer(state) {
  state.season = 1;
  state.day = 1;
  state.totalDay = 8;
  stockSeeds(state);
  plant(state, 0, 'radish');
  plant(state, 1, 'radish');
  plant(state, 2, 'lettuce');
  plant(state, 3, 'lettuce');
  plant(state, 4, 'carrot');
  plant(state, 5, 'carrot');
  plant(state, 6, 'tomato');
  plant(state, 7, 'tomato');
  plant(state, 8, 'pumpkin');
  plant(state, 9, 'pumpkin');
  plant(state, 10, 'carrot');
  plant(state, 11, 'lettuce');
  advanceDays(state, 5);
  state.tool = 'hand';
  harvestBed(state, 0);
  harvestBed(state, 2);
  harvestBed(state, 4);
  waterAll(state);
  state.tool = 'can';
  state.gardener = bedCentre(7);
  if (state.can.pours <= 0) refillAtButt(state);
  waterBed(state, 7);
  state.can.pours = 4;
  state.marketOpen = true;
  state.coins = 124;
  state.message = 'Summer day 6 — tomatoes are ★ favourites: they sell for +50%!';
  state.lastSummary = 'Yesterday: 4 plants grew · 3 crops harvested.';
  return { screen: SCREEN_PLAY, best: 0 };
}

/** Autumn day 5: orange light, big pumpkins, the year winding down. */
function stageAutumn(state) {
  state.season = 2;
  state.day = 1;
  state.totalDay = 15;
  stockSeeds(state);
  plant(state, 0, 'pumpkin');
  plant(state, 1, 'pumpkin');
  plant(state, 2, 'carrot');
  plant(state, 3, 'carrot');
  plant(state, 4, 'tomato');
  plant(state, 5, 'lettuce');
  plant(state, 6, 'pumpkin');
  plant(state, 7, 'carrot');
  plant(state, 8, 'radish');
  plant(state, 9, 'radish');
  plant(state, 10, 'lettuce');
  plant(state, 11, 'tomato');
  advanceDays(state, 4);
  state.tool = 'hand';
  harvestBed(state, 8);
  harvestBed(state, 2);
  waterAll(state);
  state.tool = 'can';
  state.gardener = bedCentre(0);
  if (state.can.pours <= 0) refillAtButt(state);
  waterBed(state, 0);
  state.can.pours = 3;
  state.coins = 142;
  state.message = 'Autumn day 5 — pumpkins are ★ favourites. Winter is coming!';
  state.lastSummary = 'Yesterday: +58 coins from the market · 6 plants grew.';
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * Set `state` to the named scene (cover, spring, summer or autumn; anything else is
 * the cover) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, state) {
  resetYear(state);
  let scene;
  if (name === 'spring') scene = stageSpring(state);
  else if (name === 'summer') scene = stageSummer(state);
  else if (name === 'autumn') scene = stageAutumn(state);
  else scene = stageCover(state);
  // The staging days end at night; lift the veil so the shot shows daylight.
  state.nightTimer = 0;
  return scene;
}
