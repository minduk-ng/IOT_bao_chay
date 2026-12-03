const STORAGE_KEY = 'iot_baochay_alert_history_v1';
const MAX_ALERT_HISTORY = 50;

const VALID_MODES = new Set(['AUTO', 'MANUAL', 'SOS']);
const VALID_LEVELS = new Set(['SAFE', 'WARNING', 'ALARM']);

export const REASON_LABELS = {
  NONE: 'Môi trường ổn định',
  SOS_BUTTON: 'Kích hoạt nút Báo cháy khẩn cấp (SOS)',
  FLAME_AND_GAS: 'Phát hiện Ngọn lửa và Khí gas/Khói',
  FLAME_DETECTED: 'Phát hiện Ngọn lửa trực tiếp',
  GAS_AND_TEMP: 'Khí gas/Khói và Nhiệt độ cùng vượt ngưỡng',
  GAS_HIGH: 'Nồng độ Khí gas/Khói vượt ngưỡng nguy hiểm',
  GAS_WARNING: 'Phát hiện Khí gas/Khói nhẹ (Nghi ngờ)',
  TEMP_HIGH: 'Nhiệt độ môi trường tăng cao bất thường',
};

export function parseTelemetryPayload(rawString) {
  if (typeof rawString !== 'string' || rawString.trim().length === 0) {
    return { ok: false, error: 'Empty payload' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawString);
  } catch {
    return { ok: false, error: 'Malformed JSON' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Payload is not an object' };
  }

  if (typeof parsed.mq2 !== 'number' || !Number.isFinite(parsed.mq2)) {
    return { ok: false, error: 'Invalid mq2 field' };
  }
  if (!VALID_MODES.has(parsed.mode) || !VALID_LEVELS.has(parsed.level)) {
    return { ok: false, error: 'Invalid mode or level' };
  }

  const dhtOk = Boolean(parsed.dhtOk);
  const temp = dhtOk && typeof parsed.temp === 'number' && Number.isFinite(parsed.temp) ? parsed.temp : null;
  const hum = dhtOk && typeof parsed.hum === 'number' && Number.isFinite(parsed.hum) ? parsed.hum : null;

  return {
    ok: true,
    data: {
      mq2: Math.round(parsed.mq2),
      temp,
      hum,
      dhtOk: dhtOk && temp !== null && hum !== null,
      flame: Boolean(parsed.flame),
      mode: parsed.mode,
      level: parsed.level,
      muted: Boolean(parsed.muted),
      fan: Boolean(parsed.fan),
      buzzer: Boolean(parsed.buzzer),
      hazard: Boolean(parsed.hazard),
      reason: typeof parsed.reason === 'string' ? parsed.reason : 'NONE',
    },
  };
}

export function formatTimeLabel(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function appendChartPoint(history, telemetry, maxPoints = 40, customTimeLabel) {
  const point = {
    time: customTimeLabel || formatTimeLabel(),
    mq2: telemetry.mq2,
    temp: telemetry.dhtOk && telemetry.temp !== null ? telemetry.temp : null,
  };
  const next = [...history, point];
  if (next.length > maxPoints) {
    return next.slice(next.length - maxPoints);
  }
  return next;
}

function effectiveAlertKey(telemetry) {
  if (!telemetry) return null;
  if (telemetry.mode === 'SOS') return 'SOS';
  if (telemetry.mode === 'MANUAL') return 'MANUAL';
  return telemetry.level; // SAFE | WARNING | ALARM
}

export function shouldLogAlert(prevTelemetry, nextTelemetry) {
  if (!nextTelemetry) return false;

  const nextKey = effectiveAlertKey(nextTelemetry);
  if (!prevTelemetry) {
    return nextKey === 'WARNING' || nextKey === 'ALARM' || nextKey === 'SOS';
  }

  const prevKey = effectiveAlertKey(prevTelemetry);
  if (prevKey === nextKey && prevTelemetry.reason === nextTelemetry.reason) {
    return false;
  }

  // Ghi log khi chuyển vào cảnh báo/SOS, đổi nguyên nhân cảnh báo, hoặc khôi phục về An toàn
  if (nextKey === 'WARNING' || nextKey === 'ALARM' || nextKey === 'SOS') {
    return true;
  }
  if (nextKey === 'SAFE' && (prevKey === 'WARNING' || prevKey === 'ALARM' || prevKey === 'SOS')) {
    return true;
  }
  return false;
}

export function createAlertEntry(telemetry, customTimeLabel) {
  const severity = telemetry.mode === 'SOS' ? 'SOS' : telemetry.level;
  let message = REASON_LABELS[telemetry.reason] || telemetry.reason;

  if (severity === 'SAFE') {
    message = 'Các chỉ số đã trở về mức An toàn';
  }

  const metrics = [];
  metrics.push(`Gas: ${telemetry.mq2}`);
  if (telemetry.dhtOk && telemetry.temp !== null) {
    metrics.push(`Nhiệt: ${telemetry.temp.toFixed(1)}°C`);
  }
  if (telemetry.flame) {
    metrics.push('Có lửa');
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: customTimeLabel || formatTimeLabel(),
    severity,
    message,
    detail: metrics.join(' • '),
  };
}

export function loadAlertHistory(storage) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ALERT_HISTORY) : [];
  } catch {
    return [];
  }
}

export function saveAlertHistory(storage, items) {
  if (!storage || !Array.isArray(items)) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ALERT_HISTORY)));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildCommandPayload(action) {
  const cmd = {};
  if (action.mode !== undefined) cmd.mode = action.mode;
  if (action.mute !== undefined) cmd.mute = Boolean(action.mute);
  if (action.fan !== undefined) cmd.fan = Boolean(action.fan);
  if (action.buzzer !== undefined) cmd.buzzer = Boolean(action.buzzer);
  return JSON.stringify(cmd);
}

export function canMuteAlarm(telemetry) {
  if (!telemetry) return false;
  if (telemetry.buzzer) return true;
  if (telemetry.muted) return false;
  return telemetry.mode === 'SOS' || (telemetry.mode === 'AUTO' && telemetry.level === 'ALARM');
}
