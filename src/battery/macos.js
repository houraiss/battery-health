// macOS: the battery controller publishes its raw values in the I/O Registry.

const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

async function read() {
  const { stdout } = await run('/usr/sbin/ioreg', ['-r', '-n', 'AppleSmartBattery', '-w', '0'], {
    maxBuffer: 8 * 1024 * 1024,
  });
  return parse(stdout);
}

function parse(output) {
  // Top-level entries look like `"CycleCount" = 84`. Nested dictionaries repeat
  // some of the same names but have no spaces around "=", so they don't match.
  const entries = new Map();
  for (const [, key, value] of output.matchAll(/^[\s|]*"([^"]+)" = (.*?)\s*$/gm)) {
    entries.set(key, value.replace(/^"(.*)"$/, '$1'));
  }
  if (entries.size === 0 || entries.get('BatteryInstalled') === 'No') return [];

  const number = (key) => Number(entries.get(key)) || null;

  // MaxCapacity is a percentage (always 100) on Apple silicon and mAh on older
  // Intel Macs, so it only counts as a capacity when it is above 100.
  const max = number('MaxCapacity');
  return [
    {
      // macOS only names the controller chip and an internal supplier code.
      model: null,
      maker: null,
      type: null,
      design: number('DesignCapacity'),
      full: number('AppleRawMaxCapacity') ?? (max > 100 ? max : null),
      unit: 'mAh',
      // Macs always count cycles, so 0 is a real value here.
      cycles: entries.has('CycleCount') ? Number(entries.get('CycleCount')) : null,
    },
  ];
}

module.exports = { read, parse };
