import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { THRESHOLDS } from '../config/mqttConfig';

export function RealtimeChart({ chartData }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-100">Biểu đồ Thời gian thực</h2>
          <p className="text-xs text-slate-400">Theo dõi biến thiên Khí Gas/Khói (MQ-2) và Nhiệt độ (°C)</p>
        </div>
        <span className="text-[11px] text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-full">
          {chartData.length}/40 mẫu gần nhất
        </span>
      </div>

      <div className="h-56 sm:h-64 w-full min-w-0">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs sm:text-sm text-slate-500">
            Biểu đồ sẽ tự động vẽ khi nhận dữ liệu từ ESP32...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 11 }} minTickGap={20} />
              <YAxis yAxisId="gas" domain={[0, 4095]} tick={{ fill: '#fbbf24', fontSize: 11 }} />
              <YAxis yAxisId="temp" orientation="right" domain={[0, 80]} tick={{ fill: '#38bdf8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine
                yAxisId="gas"
                y={THRESHOLDS.gasWarn}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: 'Nghi ngờ', fill: '#f59e0b', fontSize: 10, position: 'insideTopLeft' }}
              />
              <ReferenceLine
                yAxisId="gas"
                y={THRESHOLDS.gasAlarm}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{ value: 'Báo cháy', fill: '#ef4444', fontSize: 10, position: 'insideTopLeft' }}
              />
              <Line
                yAxisId="gas"
                type="monotone"
                dataKey="mq2"
                name="Gas / Khói (MQ-2)"
                stroke="#fbbf24"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="temp"
                name="Nhiệt độ (°C)"
                stroke="#38bdf8"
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
