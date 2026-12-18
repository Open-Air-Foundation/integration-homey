/**
 * Breakpoint checks for the 2024 PM2.5 AQI table.
 * Category edges are the values that change Good, Moderate, and the upper bands.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { aqiLevelFromUsAqi, pm25ToUsAqi } from '../lib/common/aqi.ts';
import { pm1Level, pm10Level, pm25Level } from '../lib/common/pmLevels.ts';

test('PM2.5 AQI uses the 2024 category edges', () => {
  assert.equal(pm25ToUsAqi(9.0), 50);
  assert.equal(pm25ToUsAqi(9.1), 51);
  assert.equal(pm25ToUsAqi(12), 56);
  assert.equal(pm25ToUsAqi(35.4), 100);
  assert.equal(pm25ToUsAqi(35.5), 101);
  assert.equal(pm25ToUsAqi(55.4), 150);
  assert.equal(pm25ToUsAqi(55.5), 151);
  assert.equal(pm25ToUsAqi(125.4), 200);
  assert.equal(pm25ToUsAqi(125.5), 201);
  assert.equal(pm25ToUsAqi(225.4), 300);
  assert.equal(pm25ToUsAqi(225.5), 301);
  assert.equal(pm25ToUsAqi(325.4), 500);
  assert.equal(pm25ToUsAqi(400), 500);
  assert.equal(pm25ToUsAqi(null), null);
  assert.equal(pm25ToUsAqi(-1), 0);
});

test('AQI index edges stay on the EPA categories', () => {
  assert.equal(aqiLevelFromUsAqi(50), 'good');
  assert.equal(aqiLevelFromUsAqi(51), 'moderate');
  assert.equal(aqiLevelFromUsAqi(150), 'unhealthy_sensitive');
  assert.equal(aqiLevelFromUsAqi(151), 'unhealthy');
  assert.equal(aqiLevelFromUsAqi(300), 'very_unhealthy');
  assert.equal(aqiLevelFromUsAqi(301), 'hazardous');
});

test('PM levels follow the same Good, Moderate, and sensitive-group cuts', () => {
  assert.equal(pm25Level(9.0), 'low');
  assert.equal(pm25Level(9.1), 'medium');
  assert.equal(pm25Level(35.4), 'medium');
  assert.equal(pm25Level(35.5), 'high');
  assert.equal(pm25Level(55.4), 'high');
  assert.equal(pm25Level(55.5), 'critical');
  assert.equal(pm1Level(6.8), 'low');
  assert.equal(pm1Level(6.9), 'medium');
  assert.equal(pm10Level(54), 'low');
  assert.equal(pm10Level(55), 'medium');
});
