// Boot and the one loop: clicks are read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and year over.
//
// ?seed=N fixes the random pattern. ?shot=cover|spring|summer|autumn (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROP_ORDER, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  bedAt, createInput, harvestRowAt, marketZoneAt, seedRowAt, zoneAt,
  ACTION_CONFIRM, ACTION_HELP, ACTION_MUTE, ACTION_PAUSE,
} from './input.js';
import {
  buySeed, createWorld, endDay, EVENT_YEAR_OVER, refillAtButt, resetYear,
  score, sellAll, sellCrop, step, useBed,
} from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, audio.isMuted(), 1.2, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let showHelp = false;
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startYear() {
    resetYear(state);
    screen = SCREEN_PLAY;
    showHelp = false;
    announce('Playing. Plant seeds, water the beds, harvest and sell.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (score(state) > best) {
      best = score(state);
      saveBest(best);
    }
    announce(`The year is over. Final score ${score(state)}. Best ${best}.`);
  }

  function doEndDay() {
    const seasonBefore = state.season;
    const event = endDay(state);
    audio.night();
    if (state.season !== seasonBefore && !state.yearOver) audio.season();
    if (event & EVENT_YEAR_OVER) endYear();
  }

  /** One click on the play screen: beds, panels, buttons or the market overlay. */
  function handleClick(point) {
    audio.unlock();
    if (state.marketOpen) {
      const zone = marketZoneAt(point);
      if (zone === 'close') {
        state.marketOpen = false;
      } else if (zone === 'sellall') {
        sellAll(state);
        audio.sell();
      } else if (zone && zone.startsWith('buy:')) {
        buySeed(state, zone.slice(4));
      } else if (zone && zone.startsWith('sell:')) {
        sellCrop(state, zone.slice(5));
        audio.sell();
      }
      return;
    }
    const bed = bedAt(point);
    if (bed >= 0) {
      const result = useBed(state, bed);
      if (result.startsWith('Watered')) audio.water();
      else if (result.startsWith('Harvested')) audio.harvest();
      else if (result.includes(' planted.')) audio.plant();
      else audio.error();
      return;
    }
    const seedRow = seedRowAt(point);
    if (seedRow >= 0) {
      const id = CROP_ORDER[seedRow];
      state.selectedSeed = id;
      state.tool = id;
      state.message = `${CROPS[id].name} selected — click an empty bed to plant it.`;
      return;
    }
    const harvestRow = harvestRowAt(point);
    if (harvestRow >= 0) {
      sellCrop(state, CROP_ORDER[harvestRow]);
      audio.sell();
      return;
    }
    const zone = zoneAt(point);
    if (zone === 'can') {
      state.tool = 'can';
      state.message = 'Watering can in hand — click a bed to water it.';
    } else if (zone === 'hand') {
      state.tool = 'hand';
      state.message = 'Hand ready — click a ripe crop to harvest it.';
    } else if (zone === 'market') {
      state.marketOpen = true;
      state.message = 'Welcome to the market stall!';
    } else if (zone === 'butt') {
      refillAtButt(state);
      audio.water();
    } else if (zone === 'endday') {
      doEndDay();
    } else if (zone === 'mute') {
      const muted = audio.toggleMute();
      state.message = muted ? 'Sound off.' : 'Sound on.';
    } else if (zone === 'help') {
      showHelp = !showHelp;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      state.message = muted ? 'Sound off.' : 'Sound on.';
    }
    if (actions & ACTION_HELP) showHelp = !showHelp;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startYear();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (actions & ACTION_CONFIRM) {
        doEndDay();
      }
    }
    const seedId = input.takeSeedKey(state);
    if (seedId) {
      state.selectedSeed = seedId;
      state.tool = seedId;
      state.message = `${CROPS[seedId].name} selected — click an empty bed to plant it.`;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed += dt;
    handleActions();
    for (const point of input.takeClicks()) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        if (showHelp) showHelp = false;
        else startYear();
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else {
        handleClick(point);
      }
    }
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        step(state, STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // Splashes and the night veil still fade while paused or on other screens.
      step(state, dt);
    }
    renderer.draw(state, screen, best, audio.isMuted(), elapsed, showHelp);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Dewdrop Allotment. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
