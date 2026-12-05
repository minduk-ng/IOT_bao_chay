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

export function RealtimeChart({ chartData }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs flex flex-col h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">Biểu đồ Thời gian thực</h2>
          <p className="text-xs text-slate-500">Khí Gas / Khói (MQ-2) và Nhiệt độ (°C)</p>
        </div>
        <span className="font-mono-num text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
          {chartData.length}/40 mẫu
        </span>
      </div>

      <div className="h-56 sm:h-64 w-full min-w-0">
        {chartData.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
            Chờ dữ liệu cảm biến để vẽ biểu đồ...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <ReferenceArea yAxisId="gas" y1={THRESHOLDS.gasWarn} y2={THRESHOLDS.gasAlarm} fill="#fef3c7" fillOpacity={0.55} />
              <ReferenceArea yAxisId="gas" y1={THRESHOLDS.gasAlarm} y2={4095} fill="#fee2e2" fillOpacity={0.55} />
              <XAxis dataKey="time" tick={{ fill: '#6b7280', fontSize: 11 }} minTickGap={22} />
              <YAxis yAxisId="gas" domain={[0, 4095]} tick={{ fill: '#b45309', fontSize: 11 }} />
              <YAxis yAxisId="temp" orientation="right" domain={[0, 80]} tick={{ fill: '#0369a1', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#cbd5e1',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: '#111827',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine
                yAxisId="gas"
                y={THRESHOLDS.gasWarn}
                stroke="#d97706"
                strokeDasharray="4 4"
                label={{ value: `Ngưỡng 1 (${THRESHOLDS.gasWarn})`, fill: '#b45309', fontSize: 10, position: 'insideTopRight' }}
              />
              <ReferenceLine
                yAxisId="gas"
                y={THRESHOLDS.gasAlarm}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{ value: `Ngưỡng 2 (${THRESHOLDS.gasAlarm})`, fill: '#b91c1c', fontSize: 10, position: 'insideTopRight' }}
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
