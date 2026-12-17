// What the popup says about the charge, in plain words.

import { LOW } from './reminders.mjs';

/** @typedef {{ level: number, charging: boolean, chargingTime: number, dischargingTime: number }} Power */

/** A word or two: charging, plugged in, on battery or low. @param {Power} power */
export function stateText({ level, charging, chargingTime }) {
  if (charging) return level < 1 && isKnown(chargingTime) ? 'Charging' : 'Plugged in';
  return Math.round(level * 100) <= LOW ? 'Low' : 'On battery';
}

/** How long until full or empty, when Chrome knows. @param {Power} power */
export function timeText({ level, charging, chargingTime, dischargingTime }) {
  if (charging) {
    if (level >= 1) return 'Full';
    return isKnown(chargingTime) ? `Full in about ${durationText(chargingTime)}` : '';
  }
  if (isKnown(dischargingTime)) return `About ${durationText(dischargingTime)} left`;
  return Math.round(level * 100) <= LOW ? 'Plug in soon' : '';
}

export function durationText(seconds) {
  const total = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
}

function isKnown(seconds) {
  return Number.isFinite(seconds) && seconds > 0;
}
