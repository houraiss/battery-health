// When to remind someone to unplug or to plug in. Batteries wear more slowly
// when they are kept between about 20% and 80%.

export const HIGH = 80;
export const LOW = 20;

export const REMINDERS = {
  unplug: {
    title: 'Charged to 80%: you can unplug',
    message: 'Unplugging before it reaches 100% helps the battery last longer.',
  },
  plugIn: {
    title: 'Down to 20%: time to plug in',
    message: 'Charging before the battery runs flat helps it last longer.',
  },
};

/**
 * Returns a function to call with every new reading of the battery. It returns
 * the reminder that is due, if any: 'unplug' when the charge reaches 80% while
 * plugged in, 'plugIn' when it drops to 20% on battery.
 *
 * There is at most one per charge or discharge, so a laptop that stops
 * charging at 80% and then wavers around it doesn't keep asking. And only
 * reaching the line counts, not being past it, because Chrome reports a
 * computer without a battery as plugged in and full.
 */
export function createWatch() {
  let last = null;
  let reminded = false;
  return ({ level, charging }) => {
    const percent = Math.round(level * 100);
    const before = last;
    last = { percent, charging };
    if (!before || before.charging !== charging) {
      reminded = false;
      return null;
    }
    if (reminded) return null;
    if (charging && before.percent < HIGH && percent >= HIGH) {
      reminded = true;
      return 'unplug';
    }
    if (!charging && before.percent > LOW && percent <= LOW) {
      reminded = true;
      return 'plugIn';
    }
    return null;
  };
}
