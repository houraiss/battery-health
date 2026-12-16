const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { describe, test } = require('node:test');
const { assess, weakest } = require('../src/battery');
const linux = require('../src/battery/linux');
const macos = require('../src/battery/macos');
const windows = require('../src/battery/windows');

const fixture = (name) => fs.readFile(path.join(__dirname, 'fixtures', name), 'utf8');

describe('health', () => {
  test('is the share of the original capacity that is left', () => {
    assert.deepEqual(assess({ design: 84292, full: 30073 }), { health: 36, grade: 'wornOut' });
  });

  test('changes grade at 80% and 50%', () => {
    const grade = (full) => assess({ design: 100, full }).grade;
    assert.deepEqual([100, 80, 79, 50, 49, 1].map(grade), ['good', 'good', 'worn', 'worn', 'wornOut', 'wornOut']);
  });

  test('stops at 100% when a new battery holds more than its rating', () => {
    assert.equal(assess({ design: 4382, full: 4395 }).health, 100);
  });

  test('is unknown when either capacity is missing', () => {
    assert.deepEqual(assess({ design: null, full: 30073 }), { health: null, grade: 'unknown' });
    assert.deepEqual(assess({ design: 84292, full: null }), { health: null, grade: 'unknown' });
  });

  test('of a laptop with several batteries follows the weakest known one', () => {
    const unknown = { health: null };
    assert.equal(weakest([{ health: 90 }, { health: 40 }, unknown]).health, 40);
    assert.equal(weakest([unknown, { health: 70 }]).health, 70);
    assert.equal(weakest([unknown]), unknown);
    assert.equal(weakest([]), null);
  });
});

describe('Windows', () => {
  test('reads a real Dell XPS 15 report', async () => {
    assert.deepEqual(windows.parse(await fixture('windows-dell-xps-15.xml')), [
      {
        model: 'DELL M59JH18',
        maker: 'BYD',
        type: 'Lithium polymer',
        design: 84292,
        full: 30073,
        unit: 'mWh',
        cycles: null, // The report says 0, which a worn battery can't have.
      },
    ]);
  });

  test('reads several batteries and skips a UPS', () => {
    const battery = (id, longTerm) =>
      `<Battery><Id>${id}</Id><LongTerm>${longTerm}</LongTerm><DesignCapacity>24000</DesignCapacity><CycleCount>312</CycleCount></Battery>`;
    const found = windows.parse(battery('Front &amp; main', 1) + battery('Rear', 1) + battery('UPS', 0));
    assert.deepEqual(found.map((b) => b.model), ['Front & main', 'Rear']);
    assert.equal(found[0].cycles, 312);
  });

  test('treats blank and zero capacities as not reported', () => {
    const [battery] = windows.parse(
      '<Battery><Id></Id><DesignCapacity>0</DesignCapacity><FullChargeCapacity></FullChargeCapacity></Battery>',
    );
    assert.deepEqual([battery.model, battery.design, battery.full], [null, null, null]);
  });

  test('has no unit when the battery uses its own scale', () => {
    const [battery] = windows.parse('<Battery><RelativeCapacity>1</RelativeCapacity></Battery>');
    assert.equal(battery.unit, null);
  });

  test('finds nothing in a report without batteries', () => {
    assert.deepEqual(windows.parse('<BatteryReport><Batteries></Batteries></BatteryReport>'), []);
  });

  test('reads this computer', { skip: process.platform !== 'win32' }, async () => {
    assert.ok(Array.isArray(await windows.read()));
  });
});

describe('macOS', () => {
  test('reads a real Intel MacBook Pro', async () => {
    const [battery] = macos.parse(await fixture('macos-intel-macbook-pro.txt'));
    assert.deepEqual([battery.design, battery.full, battery.unit, battery.cycles], [6559, 5243, 'mAh', 455]);
  });

  test('uses the raw capacity on Apple silicon, where MaxCapacity is a percentage', () => {
    const [battery] = macos.parse(`
      "MaxCapacity" = 100
      "BatteryData" = {"DesignCapacity"=1,"AppleRawMaxCapacity"=1,"CycleCount"=1}
      "BatteryInstalled" = Yes
      "DesignCapacity" = 4382
      "AppleRawMaxCapacity" = 4100
      "CycleCount" = 0`);
    assert.deepEqual([battery.design, battery.full, battery.cycles], [4382, 4100, 0]);
  });

  test('never mistakes the percentage for a capacity', () => {
    const [battery] = macos.parse('  "MaxCapacity" = 100\n  "DesignCapacity" = 4382\n');
    assert.equal(battery.full, null);
  });

  test('finds nothing on a Mac without a battery', () => {
    assert.deepEqual(macos.parse(''), []);
    assert.deepEqual(macos.parse('  "BatteryInstalled" = No\n  "DesignCapacity" = 0\n'), []);
  });
});

describe('Linux', () => {
  async function powerSupplies(t, devices) {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'power-supply-'));
    t.after(() => fs.rm(root, { recursive: true }));
    for (const [name, files] of Object.entries(devices)) {
      await fs.mkdir(path.join(root, name));
      for (const [file, value] of Object.entries(files)) {
        await fs.writeFile(path.join(root, name, file), `${value}\n`);
      }
    }
    return root;
  }

  test('reads the laptop battery and skips the charger and a wireless mouse', async (t) => {
    const root = await powerSupplies(t, {
      AC: { type: 'Mains', online: 1 },
      BAT0: {
        type: 'Battery',
        present: 1,
        technology: 'Li-poly',
        manufacturer: 'SMP',
        model_name: '5B10W13930',
        energy_full_design: 50500000,
        energy_full: 41230000,
        cycle_count: 287,
      },
      hidpp_battery_0: { type: 'Battery', scope: 'Device', model_name: 'Wireless Mouse' },
    });
    assert.deepEqual(await linux.read(root), [
      {
        model: '5B10W13930',
        maker: 'SMP',
        type: 'Lithium polymer',
        design: 50500,
        full: 41230,
        unit: 'mWh',
        cycles: 287,
      },
    ]);
  });

  test('reads batteries that report charge instead of energy', async (t) => {
    const root = await powerSupplies(t, {
      BAT1: { type: 'Battery', technology: 'Unknown', charge_full_design: 4400000, charge_full: 3900000, cycle_count: 0 },
    });
    const [battery] = await linux.read(root);
    assert.deepEqual([battery.design, battery.full, battery.unit], [4400, 3900, 'mAh']);
    assert.deepEqual([battery.type, battery.cycles], [null, null]);
  });

  test('finds nothing when there are no power supplies', async () => {
    assert.deepEqual(await linux.read(path.join(os.tmpdir(), 'no-such-folder')), []);
  });
});
