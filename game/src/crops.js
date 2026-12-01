// Crop definitions and growth maths: how long each crop takes, what a favourite season
// does to it, and which visible stage a plant is in on any day.
import { CROPS, CROP_ORDER, STAGES } from './config.js';

/** Days from sowing to ripe, one less when the crop is in its favourite season. */
export function daysToRipe(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  return crop.days - (crop.favourite === seasonIndex ? 1 : 0);
}

/** Sell price, +50% in the crop's favourite season. */
export function sellPrice(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  return crop.favourite === seasonIndex ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

/** Visible stage (0..4) of a plant that has grown `grown` days of `needed`. */
export function growthStage(grown, needed) {
  if (grown >= needed) return STAGES - 1;
  return Math.min(STAGES - 2, Math.floor((grown / needed) * (STAGES - 1)));
}

/** Is this crop ripe after `grown` days in this season? */
export function isRipe(cropId, grown, seasonIndex) {
  return grown >= daysToRipe(cropId, seasonIndex);
}

/** The crop (or crops) that love this season, for the calendar strip. */
export function favouritesOf(seasonIndex) {
  return CROP_ORDER.filter((id) => CROPS[id].favourite === seasonIndex);
}

/** A short, readable line for a seed card, e.g. "2 days · 3c · sells 8c". */
export function seedCardLine(cropId, seasonIndex) {
  const crop = CROPS[cropId];
  const star = crop.favourite === seasonIndex ? ' ★' : '';
  return `${daysToRipe(cropId, seasonIndex)} days · ${crop.seedPrice}c · sells ${sellPrice(cropId, seasonIndex)}c${star}`;
}
