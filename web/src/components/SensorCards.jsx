import { Flame, Thermometer, Wind } from 'lucide-react';
import { THRESHOLDS } from '../config/mqttConfig';

export function SensorCards({ telemetry }) {
  const mq2 = telemetry?.mq2 ?? 0;
  const mq2Pct = Math.min(100, Math.round((mq2 / 4095) * 100));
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
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-400">Khí Gas / Khói (MQ-2)</span>
          <Wind className={`w-5 h-5 ${gasDanger ? 'text-red-400' : gasWarn ? 'text-amber-400' : 'text-emerald-400'}`} />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl sm:text-3xl font-bold tabular-nums ${
              gasDanger ? 'text-red-400' : gasWarn ? 'text-amber-300' : 'text-slate-100'
            }`}
          >
            {telemetry ? mq2 : '--'}
          </span>
          <span className="text-xs text-slate-400">/ 4095</span>
        </div>
        <div className="mt-3">
          <div className="relative h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                gasDanger ? 'bg-red-500' : gasWarn ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
              style={{ width: `${telemetry ? mq2Pct : 0}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
            <span>Nghi ngờ: {THRESHOLDS.gasWarn}</span>
            <span>Báo cháy: {THRESHOLDS.gasAlarm}</span>
          </div>
        </div>
      </div>

      {/* Thẻ 2: Nhiệt độ & Độ ẩm DHT11 */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-400">Nhiệt độ &amp; Độ ẩm (DHT11)</span>
          <Thermometer className={`w-5 h-5 ${tempHigh ? 'text-red-400' : 'text-sky-400'}`} />
        </div>
        {!telemetry ? (
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-500">-- °C</div>
        ) : dhtOk ? (
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <div>
              <span className={`text-2xl sm:text-3xl font-bold tabular-nums ${tempHigh ? 'text-red-400' : 'text-slate-100'}`}>
                {temp.toFixed(1)}°C
              </span>
              <span className="ml-2 text-xs text-slate-400">Ngưỡng: {THRESHOLDS.tempAlarm}°C</span>
            </div>
            <div className="text-right">
              <div className="text-lg sm:text-xl font-semibold text-sky-300 tabular-nums">{hum.toFixed(0)}%</div>
              <div className="text-[11px] text-slate-400">Độ ẩm</div>
            </div>
          </div>
        ) : (
          <div className="mt-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-xs text-amber-200">
            Chưa đọc được DHT11 (lỏng dây chân D4)
          </div>
        )}
      </div>

      {/* Thẻ 3: Cảm biến Lửa KY-026 */}
      <div
        className={`rounded-2xl border p-4 transition-colors ${
          flame ? 'border-red-500/80 bg-red-950/50' : 'border-slate-800 bg-slate-900/75'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-400">Cảm biến Ngọn Lửa</span>
          <Flame className={`w-5 h-5 ${flame ? 'text-red-400 animate-bounce' : 'text-slate-500'}`} />
        </div>
        <div className="mt-2">
          <span
            className={`text-xl sm:text-2xl font-bold ${
              !telemetry ? 'text-slate-500' : flame ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {!telemetry ? '--' : flame ? 'PHÁT HIỆN LỬA!' : 'Không có lửa'}
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {flame ? 'Cảnh báo ngọn lửa trực tiếp mức Mức 2' : 'Giám sát tia hồng ngoại 760–1100nm'}
        </p>
      </div>
    </section>
  );
}
