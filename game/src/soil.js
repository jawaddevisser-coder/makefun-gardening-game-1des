// Soil moisture and the watering can: every bed holds 0–2 moisture, watering adds one,
// each night takes one away, and the can holds a limited number of pours before a refill
// at the water butt.
import { CAN_MAX, MOISTURE_MAX } from './config.js';

/** A fresh watering can, full. */
export function createCan() {
  return { pours: CAN_MAX, max: CAN_MAX };
}

/** Pour once on a bed: moisture up by one (capped), can down by one. Returns true if poured. */
export function pourOn(bed, can) {
  if (can.pours <= 0) return false;
  if (bed.moisture >= MOISTURE_MAX) return false;
  bed.moisture += 1;
  can.pours -= 1;
  return true;
}

/** Refill the can at the water butt. Returns true when something was refilled. */
export function refillCan(can) {
  if (can.pours >= can.max) return false;
  can.pours = can.max;
  return true;
}

/** Overnight: every bed dries by one step. */
export function dryOvernight(beds) {
  for (const bed of beds) bed.moisture = Math.max(0, bed.moisture - 1);
}

/** Words for a moisture level, for the bed's label. */
export function moistureWord(moisture) {
  return moisture >= 2 ? 'soaked' : moisture === 1 ? 'damp' : 'dry';
}
