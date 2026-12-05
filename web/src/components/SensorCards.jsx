import { Flame, Thermometer, Wind } from 'lucide-react';
import { THRESHOLDS } from '../config/mqttConfig';

export function SensorCards({ telemetry }) {
  const mq2 = telemetry?.mq2 ?? 0;
  const mq2Pct = Math.max(0, Math.min(100, Math.round((mq2 / 4095) * 100)));
  const warnMarkerPct = Math.round((THRESHOLDS.gasWarn / 4095) * 100);
  const alarmMarkerPct = Math.round((THRESHOLDS.gasAlarm / 4095) * 100);

  const gasDanger = mq2 >= THRESHOLDS.gasAlarm;
  const gasWarn = mq2 >= THRESHOLDS.gasWarn && !gasDanger;

  const dhtOk = telemetry?.dhtOk;
  const temp = telemetry?.temp;
  const hum = telemetry?.hum;
  const tempHigh = dhtOk && temp !== null && temp >= THRESHOLDS.tempAlarm;

  const flame = Boolean(telemetry?.flame);

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
      {/* Thẻ 1: Khí Gas / Khói MQ-2 */}
      <div className="rounded-lg border border-slate-200 dark:border-[#242933] bg-white dark:bg-[#13161b] p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Khí Gas / Khói (MQ-2)
          </span>
          <Wind
            className={`w-4 h-4 ${
              gasDanger
                ? 'text-red-600 dark:text-red-400'
                : gasWarn
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-400 dark:text-slate-500'
            }`}
          />
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`font-mono-num text-3xl sm:text-4xl font-bold ${
              !telemetry
                ? 'text-slate-300 dark:text-slate-600'
                : gasDanger
                  ? 'text-red-600 dark:text-red-400'
                  : gasWarn
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {telemetry ? mq2 : '--'}
          </span>
          <span className="font-mono-num text-xs text-slate-400 dark:text-slate-500">/ 4095 ADC</span>
        </div>

        <div className="mt-3">
          <div className="relative h-2 w-full rounded bg-slate-100 dark:bg-[#1c2129] overflow-visible border border-slate-200 dark:border-[#2a303c]">
            <div
              className={`h-full rounded-l transition-all duration-300 ${
                gasDanger ? 'bg-red-600' : gasWarn ? 'bg-amber-500' : 'bg-emerald-600'
              }`}
              style={{ width: `${telemetry ? mq2Pct : 0}%` }}
            />
            <span
              title={`Ngưỡng nghi ngờ: ${THRESHOLDS.gasWarn}`}
              className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-amber-500"
              style={{ left: `${warnMarkerPct}%` }}
            />
            <span
              title={`Ngưỡng báo cháy: ${THRESHOLDS.gasAlarm}`}
              className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-red-600"
              style={{ left: `${alarmMarkerPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
            <span>Mức 1: {THRESHOLDS.gasWarn}</span>
            <span>Mức 2: {THRESHOLDS.gasAlarm}</span>
          </div>
        </div>
      </div>

      {/* Thẻ 2: Nhiệt độ & Độ ẩm DHT11 */}
      <div className="rounded-lg border border-slate-200 dark:border-[#242933] bg-white dark:bg-[#13161b] p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Nhiệt độ &amp; Độ ẩm (DHT11)
          </span>
          <Thermometer
            className={`w-4 h-4 ${tempHigh ? 'text-red-600 dark:text-red-400' : 'text-slate-400 dark:text-slate-500'}`}
          />
        </div>

        {!telemetry ? (
          <div className="mt-2 font-mono-num text-3xl sm:text-4xl font-bold text-slate-300 dark:text-slate-600">
            --.-°C
          </div>
        ) : dhtOk ? (
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <div
                className={`font-mono-num text-3xl sm:text-4xl font-bold ${
                  tempHigh ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {temp.toFixed(1)}°C
              </div>
              <div className="mt-1 font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                Ngưỡng nhiệt: {THRESHOLDS.tempAlarm}°C
              </div>
            </div>
            <div className="text-right border-l border-slate-200 dark:border-[#242933] pl-3">
              <div className="font-mono-num text-xl sm:text-2xl font-semibold text-sky-700 dark:text-sky-400">
                {hum.toFixed(0)}%
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Độ ẩm</div>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200">
            Lỗi đọc DHT11 (kiểm tra dây chân D4)
          </div>
        )}
      </div>

      {/* Thẻ 3: Cảm biến Ngọn lửa KY-026 */}
      <div
        className={`rounded-lg border p-4 shadow-xs transition-colors ${
          flame
            ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-[#221215]'
            : 'border-slate-200 dark:border-[#242933] bg-white dark:bg-[#13161b]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cảm biến Ngọn lửa (KY-026)
          </span>
          <Flame className={`w-4 h-4 ${flame ? 'text-red-600 dark:text-red-400' : 'text-slate-400 dark:text-slate-500'}`} />
        </div>

        <div className="mt-2.5">
          <span
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              !telemetry
                ? 'text-slate-300 dark:text-slate-600'
                : flame
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {!telemetry ? '--' : flame ? 'PHÁT HIỆN LỬA' : 'Bình thường'}
          </span>
        </div>

        <p className="mt-2 font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
          {!telemetry
            ? 'Kênh số DO (GPIO 35): Chờ dữ liệu'
            : flame
              ? 'DO = LOW • Kích hoạt báo cháy mức 2'
              : 'DO = HIGH • Không phát hiện tia lửa'}
        </p>
      </div>
    </section>
  );
}
