// Dewdrop Allotment — every tuning number, colour and layout constant in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const BEST_KEY = 'dewdrop-allotment-best';

/** One year of gardening: 4 seasons of 7 days each. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const CROPS = {
  radish: { name: 'Radish', days: 2, seedPrice: 3, sellPrice: 8, favourite: 0, key: '1' },
  lettuce: { name: 'Lettuce', days: 3, seedPrice: 5, sellPrice: 14, favourite: 0, key: '2' },
  carrot: { name: 'Carrot', days: 4, seedPrice: 6, sellPrice: 18, favourite: 2, key: '3' },
  tomato: { name: 'Tomato', days: 6, seedPrice: 10, sellPrice: 34, favourite: 1, key: '4' },
  pumpkin: { name: 'Pumpkin', days: 8, seedPrice: 14, sellPrice: 55, favourite: 2, key: '5' },
};
export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'pumpkin'];
export const STAGES = 5; // 0 seed, 1 sprout, 2 bush, 3 flower/young fruit, 4 ripe

export const START_COINS = 30;
export const START_SEEDS = { radish: 3, lettuce: 2, carrot: 0, tomato: 0, pumpkin: 0 };
export const CAN_MAX = 6;
export const MOISTURE_MAX = 2;
/** A crop left dry this many end-of-days in a row wilts; twice that and it dies. */
export const WILT_AFTER_DRY_DAYS = 2;
export const DIE_AFTER_WILT_DAYS = 2;

/** Layout of the 12 beds: 4 columns by 3 rows, the hero of the screen. */
export const BEDS = {
  cols: 4,
  rows: 3,
  x: 214,
  y: 92,
  w: 172,
  h: 138,
  gapX: 16,
  gapY: 16,
};

export const PANEL = {
  left: { x: 10, y: 92, w: 192, h: 452 },
  right: { x: 950, y: 92, w: 320, h: 452 },
  top: { x: 0, y: 0, w: 1280, h: 76 },
  bottom: { x: 0, y: 560, w: 1280, h: 160 },
};

export const PALETTE = {
  spring: {
    sky: '#eef7e4', grass: '#9ecb6f', grassDark: '#7fb356', soil: '#8a5a33', soilWet: '#5d3a1e',
    bedEdge: '#6b4423', leaf: '#4e9a3d', accent: '#e86a92', text: '#2c3a22', panel: '#fdf8ea',
  },
  summer: {
    sky: '#fdf3cf', grass: '#79bd4f', grassDark: '#5da338', soil: '#7d5230', soilWet: '#54371d',
    bedEdge: '#5f3d1e', leaf: '#2f8a2a', accent: '#e8a13a', text: '#2c3a22', panel: '#fdf8ea',
  },
  autumn: {
    sky: '#fbe8c8', grass: '#c9a24e', grassDark: '#a9853c', soil: '#7a4e2c', soilWet: '#503216',
    bedEdge: '#5a3a1c', leaf: '#c96a1e', accent: '#c94f1e', text: '#33261a', panel: '#fdf3df',
  },
  winter: {
    sky: '#e8f0f8', grass: '#cdd9e2', grassDark: '#aebfce', soil: '#6f5a44', soilWet: '#4a3a2a',
    bedEdge: '#54432f', leaf: '#5e7d8a', accent: '#5a8fc9', text: '#24313d', panel: '#f4f8fb',
  },
};
export const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];
