import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capacityText, chargeText, summaryText } from '../src/window/text.mjs';

test('capacity uses the unit the system reports', () => {
  assert.equal(capacityText(30073, 'mWh'), '30.1 Wh');
  assert.equal(capacityText(4395, 'mAh'), '4,395 mAh');
  assert.equal(capacityText(null, 'mWh'), null);
  assert.equal(capacityText(5000, null), null);
});

test('charge says whether the laptop is plugged in', () => {
  assert.equal(chargeText({ level: 1, charging: true, dischargingTime: Infinity }), '100%, plugged in');
  assert.equal(chargeText({ level: 0.824, charging: false, dischargingTime: Infinity }), '82%, on battery');
});

test('charge gives the time left when the system knows it', () => {
  const left = (dischargingTime) => chargeText({ level: 0.5, charging: false, dischargingTime });
  assert.equal(left(77 * 60), '50%, about 1 h 17 min left');
  assert.equal(left(59 * 60 + 40), '50%, about 1 h left');
  assert.equal(left(20), '50%, about 1 min left');
});

test('summary explains health as running time', () => {
  assert.match(summaryText({ health: 36, grade: 'wornOut' }), /^A full charge lasts about 36% as long as it did when new\. /);
  assert.match(summaryText({ health: 100, grade: 'good' }), /^A full charge lasts as long as it did when new\. /);
  assert.match(summaryText({ health: null, grade: 'unknown' }), /doesn't report its original capacity/);
});
