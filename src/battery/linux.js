// Linux: the kernel exposes every battery as a folder of small text files.

const fs = require('node:fs/promises');
const path = require('node:path');

const TYPE = {
  'Li-ion': 'Lithium-ion',
  'Li-poly': 'Lithium polymer',
  LiFe: 'Lithium iron phosphate',
  NiMH: 'Nickel-metal hydride',
  NiCd: 'Nickel-cadmium',
};

async function read(root = '/sys/class/power_supply') {
  const names = await fs.readdir(root).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const batteries = await Promise.all(names.sort().map((name) => readOne(path.join(root, name))));
  return batteries.filter(Boolean);
}

async function readOne(dir) {
  const text = async (file) => {
    const value = await fs.readFile(path.join(dir, file), 'utf8').catch(() => '');
    return value.trim() || null;
  };
  const number = async (file) => Number(await text(file)) || null;

  if ((await text('type')) !== 'Battery') return null;
  // "Device" marks a wireless mouse, keyboard or headset rather than the laptop.
  if ((await text('scope')) === 'Device') return null;
  if ((await text('present')) === '0') return null;

  // Drivers report either energy (µWh) or charge (µAh), never a mix.
  const energy = await number('energy_full_design');
  const prefix = energy ? 'energy' : 'charge';
  const thousandths = (value) => (value ? value / 1000 : null);
  const technology = await text('technology');

  return {
    model: await text('model_name'),
    maker: await text('manufacturer'),
    type: TYPE[technology] ?? (technology === 'Unknown' ? null : technology),
    design: thousandths(await number(`${prefix}_full_design`)),
    full: thousandths(await number(`${prefix}_full`)),
    unit: energy ? 'mWh' : 'mAh',
    // Laptops that don't count cycles report 0, so 0 means "not reported".
    cycles: await number('cycle_count'),
  };
}

module.exports = { read };
