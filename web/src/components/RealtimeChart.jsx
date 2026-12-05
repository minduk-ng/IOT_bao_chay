import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { THRESHOLDS } from '../config/mqttConfig';

export function RealtimeChart({ chartData, darkMode }) {
  const gridColor = darkMode ? '#242933' : '#e5e7eb';
  const tickColor = darkMode ? '#9ca3af' : '#6b7280';
  const gasAxisColor = darkMode ? '#f59e0b' : '#b45309';
  const tempAxisColor = darkMode ? '#38bdf8' : '#0369a1';
  const warnAreaFill = darkMode ? '#78350f' : '#fef3c7';
  const alarmAreaFill = darkMode ? '#7f1d1d' : '#fee2e2';

  return (
    <div className="rounded-lg border border-slate-200 dark:border-[#242933] bg-white dark:bg-[#13161b] p-4 shadow-xs flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            Biểu đồ Thời gian thực
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Khí Gas / Khói (MQ-2) và Nhiệt độ (°C)</p>
        </div>
        <span className="font-mono-num text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#1c2129] border border-slate-200 dark:border-[#2a303c] px-2 py-0.5 rounded">
          {chartData.length}/40 mẫu
        </span>
      </div>

      <div className="h-56 sm:h-64 w-full min-w-0">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded border border-dashed border-slate-300 dark:border-[#2a303c] bg-slate-50 dark:bg-[#0f1217] text-xs text-slate-500 dark:text-slate-400">
            Chờ dữ liệu cảm biến để vẽ biểu đồ...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <ReferenceArea
                yAxisId="gas"
                y1={THRESHOLDS.gasWarn}
                y2={THRESHOLDS.gasAlarm}
                fill={warnAreaFill}
                fillOpacity={darkMode ? 0.25 : 0.55}
              />
              <ReferenceArea
                yAxisId="gas"
                y1={THRESHOLDS.gasAlarm}
                y2={4095}
                fill={alarmAreaFill}
                fillOpacity={darkMode ? 0.25 : 0.55}
              />
              <XAxis dataKey="time" tick={{ fill: tickColor, fontSize: 11 }} minTickGap={22} />
              <YAxis yAxisId="gas" domain={[0, 4095]} tick={{ fill: gasAxisColor, fontSize: 11 }} />
              <YAxis yAxisId="temp" orientation="right" domain={[0, 80]} tick={{ fill: tempAxisColor, fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: darkMode ? '#13161b' : '#ffffff',
                  borderColor: darkMode ? '#2a303c' : '#cbd5e1',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: darkMode ? '#f3f4f6' : '#111827',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine
                yAxisId="gas"
                y={THRESHOLDS.gasWarn}
                stroke="#d97706"
                strokeDasharray="4 4"
                label={{ value: `Ngưỡng 1 (${THRESHOLDS.gasWarn})`, fill: gasAxisColor, fontSize: 10, position: 'insideTopRight' }}
              />
              <ReferenceLine
                yAxisId="gas"
                y={THRESHOLDS.gasAlarm}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{ value: `Ngưỡng 2 (${THRESHOLDS.gasAlarm})`, fill: darkMode ? '#f87171' : '#b91c1c', fontSize: 10, position: 'insideTopRight' }}
              />
              <Line
                yAxisId="gas"
                type="monotone"
                dataKey="mq2"
                name="Gas / Khói (MQ-2)"
                stroke="#d97706"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp"
                name="Nhiệt độ (°C)"
                stroke="#0284c7"
                strokeWidth={2}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
