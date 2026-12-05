import { BellRing, Fan, History, Lock, Trash2 } from 'lucide-react';

const SEVERITY_BADGE = {
  SOS: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800',
  ALARM: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-200 dark:border-red-800',
  WARNING: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800',
  SAFE: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800',
};

const SEVERITY_TEXT = {
  SOS: 'SOS',
  ALARM: 'BÁO CHÁY',
  WARNING: 'NGHI NGỜ',
  SAFE: 'AN TOÀN',
};

function OutputSwitchCard({ title, subtitle, active, interactive, disabled, icon: Icon, activeColor, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[68px] flex items-center justify-between gap-2 p-3 rounded-lg border text-left transition ${
        active
          ? activeColor
          : 'bg-slate-50 dark:bg-[#181c23] border-slate-200 dark:border-[#2a303c] text-slate-700 dark:text-slate-300'
      } ${interactive && !disabled ? 'cursor-pointer hover:brightness-95' : 'cursor-default'}`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Icon className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{title}</span>
        </div>
        <div className="text-sm font-bold mt-1">{subtitle}</div>
      </div>

      <div
        className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
          active ? 'bg-slate-900 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
        } ${!interactive ? 'opacity-50' : ''}`}
      >
        <div
          className={`w-4 h-4 rounded-full bg-white transition-transform ${
            active ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}

export function ControlAndLogPanel({
  brokerReady,
  telemetry,
  alertHistory,
  onSendCommand,
  onClearHistory,
}) {
  const mode = telemetry?.mode ?? 'AUTO';
  const isManual = mode === 'MANUAL';
  const fanOn = Boolean(telemetry?.fan);
  const buzzerOn = Boolean(telemetry?.buzzer);

  return (
    <div className="flex flex-col gap-3 sm:gap-4 h-full">
      {/* Khối Đầu ra & Điều khiển Thiết bị */}
      <div className="rounded-lg border border-slate-200 dark:border-[#242933] bg-white dark:bg-[#13161b] p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {isManual ? 'Điều khiển Thủ công' : 'Trạng thái Đầu ra'}
          </h2>
          {!isManual ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#1c2129] border border-slate-200 dark:border-[#2a303c] px-2 py-0.5 rounded">
              <Lock className="w-3 h-3" /> Tự động ({mode})
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded">
              Bấm công tắc để bật/tắt
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <OutputSwitchCard
            title="Relay (Kênh 1)"
            subtitle={fanOn ? 'ĐANG BẬT' : 'ĐANG TẮT'}
            active={fanOn}
            interactive={isManual}
            disabled={!brokerReady || !isManual}
            icon={Fan}
            activeColor="bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
            onClick={() => onSendCommand({ fan: !fanOn })}
          />

          <OutputSwitchCard
            title="Còi Buzzer"
            subtitle={buzzerOn ? 'ĐANG KÊU' : 'ĐANG TẮT'}
            active={buzzerOn}
            interactive={isManual}
            disabled={!brokerReady || !isManual}
            icon={BellRing}
            activeColor="bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200"
            onClick={() => onSendCommand({ buzzer: !buzzerOn })}
          />
        </div>
      </div>

      {/* Khối Nhật ký sự cố */}
      <div className="rounded-lg border border-slate-200 dark:border-[#242933] bg-white dark:bg-[#13161b] p-4 shadow-xs flex-1 flex flex-col min-h-[200px]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            <History className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">Nhật ký Cảnh báo</h2>
          </div>
          {alertHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer transition"
            >
              <Trash2 className="w-3.5 h-3.5" /> Xóa log
            </button>
          )}
        </div>

        {alertHistory.length === 0 ? (
          <div className="flex-1 flex items-center justify-center rounded border border-dashed border-slate-300 dark:border-[#2a303c] bg-slate-50 dark:bg-[#0f1217] text-xs text-slate-500 dark:text-slate-400 p-4">
            Chưa ghi nhận sự cố cảnh báo nào.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#242933] max-h-52 overflow-y-auto border-t border-slate-100 dark:border-[#242933]">
            {alertHistory.map((item) => (
              <div key={item.id} className="py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                      SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.WARNING
                    }`}
                  >
                    {SEVERITY_TEXT[item.severity] || item.severity}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">{item.time}</span>
                </div>
                <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">{item.message}</p>
                {item.detail && (
                  <p className="mt-0.5 font-mono-num text-[11px] text-slate-500 dark:text-slate-400">{item.detail}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
