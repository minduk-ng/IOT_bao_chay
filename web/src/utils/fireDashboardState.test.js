import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTelemetryPayload,
  appendChartPoint,
  shouldLogAlert,
  createAlertEntry,
  loadAlertHistory,
  saveAlertHistory,
  buildCommandPayload,
  canMuteAlarm,
} from './fireDashboardState.js';

test('parseTelemetryPayload parses valid ESP32 telemetry JSON', () => {
  const raw = JSON.stringify({
    mq2: 420,
    temp: 29.5,
    hum: 68.0,
    dhtOk: true,
    flame: false,
    mode: 'AUTO',
    level: 'SAFE',
    muted: false,
    fan: false,
    buzzer: false,
    hazard: false,
    reason: 'NONE',
  });

  const res = parseTelemetryPayload(raw);
  assert.equal(res.ok, true);
  assert.equal(res.data.mq2, 420);
  assert.equal(res.data.temp, 29.5);
  assert.equal(res.data.mode, 'AUTO');
});

test('parseTelemetryPayload handles null temp/hum when dhtOk is false', () => {
  const raw = JSON.stringify({
    mq2: 510,
    temp: null,
    hum: null,
    dhtOk: false,
    flame: false,
    mode: 'AUTO',
    level: 'SAFE',
    muted: false,
    fan: false,
    buzzer: false,
    hazard: false,
    reason: 'NONE',
  });

  const res = parseTelemetryPayload(raw);
  assert.equal(res.ok, true);
  assert.equal(res.data.dhtOk, false);
  assert.equal(res.data.temp, null);
});

test('parseTelemetryPayload rejects malformed JSON or missing required fields', () => {
  assert.equal(parseTelemetryPayload('{bad json').ok, false);
  assert.equal(parseTelemetryPayload(JSON.stringify({ hello: 'world' })).ok, false);
  assert.equal(parseTelemetryPayload(JSON.stringify({ mq2: 'NaN', mode: 'AUTO', level: 'SAFE' })).ok, false);
});

test('appendChartPoint caps history length at maxPoints', () => {
  let chart = [];
  for (let i = 0; i < 45; i++) {
    chart = appendChartPoint(chart, { mq2: 300 + i, temp: 28.0, dhtOk: true }, 40, `00:00:${i}`);
  }
  assert.equal(chart.length, 40);
  assert.equal(chart[0].mq2, 305);
  assert.equal(chart[39].mq2, 344);
});

test('shouldLogAlert logs state transitions and deduplicates repeated states', () => {
  const safe = { mode: 'AUTO', level: 'SAFE', reason: 'NONE' };
  const warn = { mode: 'AUTO', level: 'WARNING', reason: 'GAS_WARNING' };
  const alarm = { mode: 'AUTO', level: 'ALARM', reason: 'GAS_HIGH' };
  const sos = { mode: 'SOS', level: 'SAFE', reason: 'SOS_BUTTON' };

  assert.equal(shouldLogAlert(null, safe), false);
  assert.equal(shouldLogAlert(safe, warn), true);
  assert.equal(shouldLogAlert(warn, warn), false);
  assert.equal(shouldLogAlert(warn, alarm), true);
  assert.equal(shouldLogAlert(alarm, alarm), false);
  assert.equal(shouldLogAlert(alarm, safe), true);
  assert.equal(shouldLogAlert(safe, sos), true);
  assert.equal(shouldLogAlert(sos, sos), false);
});

test('createAlertEntry formats human-readable Vietnamese alert record', () => {
  const entry = createAlertEntry(
    { mq2: 1950, temp: 33.2, dhtOk: true, flame: false, mode: 'AUTO', level: 'ALARM', reason: 'GAS_HIGH' },
    '01:25:10'
  );
  assert.equal(entry.time, '01:25:10');
  assert.equal(entry.severity, 'ALARM');
  assert.match(entry.message, /Gas|Khói/i);
});

test('loadAlertHistory and saveAlertHistory persist up to 50 entries in storage', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };

  const items = Array.from({ length: 60 }, (_, idx) => ({ id: idx, time: '00:00', severity: 'WARNING', message: `m${idx}` }));
  saveAlertHistory(mockStorage, items);
  const loaded = loadAlertHistory(mockStorage);
  assert.equal(loaded.length, 50);
  assert.equal(loaded[0].id, 0);
});

test('buildCommandPayload generates exact JSON strings for ESP32 TOPIC_CMD', () => {
  assert.deepEqual(JSON.parse(buildCommandPayload({ mode: 'MANUAL' })), { mode: 'MANUAL' });
  assert.deepEqual(JSON.parse(buildCommandPayload({ mute: true })), { mute: true });
  assert.deepEqual(JSON.parse(buildCommandPayload({ fan: true })), { fan: true });
  assert.deepEqual(JSON.parse(buildCommandPayload({ buzzer: false })), { buzzer: false });
});

test('canMuteAlarm returns false in MANUAL mode when buzzer is off even if sensor level is ALARM', () => {
  assert.equal(canMuteAlarm(null), false);
  assert.equal(canMuteAlarm({ mode: 'MANUAL', level: 'ALARM', muted: false, buzzer: false }), false);
  assert.equal(canMuteAlarm({ mode: 'MANUAL', level: 'ALARM', muted: false, buzzer: true }), true);
  assert.equal(canMuteAlarm({ mode: 'AUTO', level: 'ALARM', muted: false, buzzer: true }), true);
  assert.equal(canMuteAlarm({ mode: 'AUTO', level: 'ALARM', muted: true, buzzer: false }), false);
  assert.equal(canMuteAlarm({ mode: 'SOS', level: 'SAFE', muted: false, buzzer: true }), true);
  assert.equal(canMuteAlarm({ mode: 'SOS', level: 'SAFE', muted: true, buzzer: false }), false);
});
