// Windows: Microsoft's own powercfg tool writes a battery report that includes
// the original capacity. The usual WMI class for this (BatteryStaticData) fails
// on some laptops, including Dell XPS, so it is not used here.

const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);

const system32 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');

const CHEMISTRY = {
  LION: 'Lithium-ion',
  'LI-I': 'Lithium-ion',
  LIP: 'Lithium polymer',
  NIMH: 'Nickel-metal hydride',
  NICD: 'Nickel-cadmium',
  PBAC: 'Lead-acid',
};

async function read() {
  const powercfg = path.join(system32, 'powercfg.exe');
  const file = path.join(os.tmpdir(), `battery-health-${randomUUID()}.xml`);
  try {
    await run(powercfg, ['/batteryreport', '/xml', '/duration', '1', '/output', file], { windowsHide: true });
    return parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    // powercfg also fails on PCs that have no battery, and its error code varies.
    if (await hasBattery()) throw error;
    return [];
  } finally {
    await fs.rm(file, { force: true });
  }
}

async function hasBattery() {
  const powershell = path.join(system32, 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const count = '@(Get-CimInstance Win32_Battery -ErrorAction Stop).Count';
  const { stdout } = await run(powershell, ['-NoProfile', '-Command', count], { windowsHide: true });
  return stdout.trim() !== '0';
}

function parse(xml) {
  const batteries = [];
  for (const [, block] of xml.matchAll(/<Battery>([\s\S]*?)<\/Battery>/g)) {
    const text = (tag) => block.match(new RegExp(`<${tag}>([^<]*)</${tag}>`))?.[1].trim() || null;
    const number = (tag) => Number(text(tag)) || null;

    // A plugged-in UPS is listed here too, marked as a short-term battery.
    if (text('LongTerm') === '0') continue;

    const chemistry = text('Chemistry');
    batteries.push({
      model: decode(text('Id')),
      maker: decode(text('Manufacturer')),
      type: CHEMISTRY[chemistry?.toUpperCase()] ?? decode(chemistry),
      design: number('DesignCapacity'),
      full: number('FullChargeCapacity'),
      // Some batteries report capacity on their own scale rather than in mWh.
      unit: text('RelativeCapacity') === '1' ? null : 'mWh',
      // Laptops that don't count cycles report 0, so 0 means "not reported".
      cycles: number('CycleCount'),
    });
  }
  return batteries;
}

function decode(text) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return text?.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => entities[name]) ?? null;
}

module.exports = { read, parse };
