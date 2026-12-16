/**
 * @typedef {object} Battery
 * @property {string | null} model
 * @property {string | null} maker
 * @property {string | null} type
 * @property {number | null} design  Capacity when new.
 * @property {number | null} full    Capacity of a full charge today.
 * @property {'mWh' | 'mAh' | null} unit
 * @property {number | null} cycles  Null when the battery doesn't report it.
 *
 * @typedef {'good' | 'worn' | 'wornOut' | 'unknown'} Grade
 * @typedef {Battery & { health: number | null, grade: Grade }} Reading
 */

const READERS = {
  win32: () => require('./windows'),
  darwin: () => require('./macos'),
  linux: () => require('./linux'),
};

// Manufacturers commonly rate a battery as worn once it drops below 80% of its
// original capacity. The 50% line is this app's own choice.
const WORN_BELOW = 80;
const WORN_OUT_BELOW = 50;

/** @returns {Promise<Reading[]>} One entry per battery, empty if there is none. */
async function readBatteries() {
  const batteries = await READERS[process.platform]().read();
  return batteries.map((battery) => ({ ...battery, ...assess(battery) }));
}

/** @returns {{ health: number | null, grade: Grade }} */
function assess({ design, full }) {
  if (!design || !full) return { health: null, grade: 'unknown' };
  // A new battery often holds slightly more than its rated capacity.
  const health = Math.min(100, Math.round((full / design) * 100));
  if (health < WORN_OUT_BELOW) return { health, grade: 'wornOut' };
  if (health < WORN_BELOW) return { health, grade: 'worn' };
  return { health, grade: 'good' };
}

/** The battery most in need of attention, which is the one the tray icon shows. */
function weakest(readings) {
  return readings.reduce((low, r) => (r.health !== null && (low?.health ?? 101) > r.health ? r : low), readings[0] ?? null);
}

module.exports = { readBatteries, assess, weakest };
