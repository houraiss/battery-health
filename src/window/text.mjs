// Everything the window says about a battery, in plain words.

export const GRADES = {
  good: { label: 'Good', advice: 'No action needed.' },
  worn: { label: 'Worn', advice: "Fine for now, but it's aging." },
  wornOut: { label: 'Worn out', advice: 'Replacing the battery would fix that.' },
  unknown: { label: 'Unknown', advice: '' },
};

export function summaryText({ health, grade }) {
  if (health === null) {
    return "This battery doesn't report its original capacity, so its health can't be worked out.";
  }
  const life =
    health === 100
      ? 'A full charge lasts as long as it did when new.'
      : `A full charge lasts about ${health}% as long as it did when new.`;
  return `${life} ${GRADES[grade].advice}`;
}

/** Null when there is nothing meaningful to show. */
export function capacityText(value, unit) {
  if (!value) return null;
  if (unit === 'mWh') return `${(value / 1000).toFixed(1)} Wh`;
  if (unit === 'mAh') return `${Math.round(value).toLocaleString('en')} mAh`;
  return null;
}

/** @param {{ level: number, charging: boolean, dischargingTime: number }} power */
export function chargeText({ level, charging, dischargingTime }) {
  const percent = `${Math.round(level * 100)}%`;
  if (charging) return `${percent}, plugged in`;
  if (!Number.isFinite(dischargingTime) || dischargingTime <= 0) return `${percent}, on battery`;
  return `${percent}, about ${durationText(dischargingTime)} left`;
}

function durationText(seconds) {
  const total = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
}
