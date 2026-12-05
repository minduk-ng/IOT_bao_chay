import { BellRing, Fan, History, Lock, Trash2 } from 'lucide-react';

const SEVERITY_BADGE = {
  SOS: 'bg-red-500/20 text-red-300 border-red-500/40',
  ALARM: 'bg-red-500/20 text-red-300 border-red-500/40',
  WARNING: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  SAFE: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
};

const SEVERITY_TEXT = {
  SOS: 'SOS',
  ALARM: 'BÁO CHÁY',
  WARNING: 'NGHI NGỜ',
  SAFE: 'AN TOÀN',
};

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
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Khối điều khiển Quạt & Còi */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm sm:text-base font-semibold text-slate-100">Điều khiển Thiết bị</h2>
          {!isManual ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full">
              <Lock className="w-3 h-3" /> Đang khóa ({mode})
            </span>
          ) : (
            <span className="text-[11px] font-medium text-sky-300 bg-sky-500/15 border border-sky-400/30 px-2.5 py-1 rounded-full">
              Cho phép điều khiển tay
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Công tắc Quạt */}
          <button
            type="button"
            disabled={!brokerReady || !isManual}
            onClick={() => onSendCommand({ fan: !fanOn })}
            className={`min-h-[64px] flex items-center justify-between p-3 rounded-xl border text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 ${
              fanOn
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                : 'bg-slate-800/70 border-slate-700 text-slate-300'
            }`}
          >
            <div>
              <div className="text-xs opacity-80">Relay xử lý (Quạt/Bơm)</div>
              <div className="text-sm font-bold mt-0.5">{fanOn ? 'ĐANG BẬT' : 'ĐANG TẮT'}</div>
            </div>
            <Fan className={`w-6 h-6 shrink-0 ${fanOn ? 'text-emerald-400 animate-spin' : 'text-slate-500'}`} />
          </button>

          {/* Công tắc Còi */}
          <button
            type="button"
            disabled={!brokerReady || !isManual}
            onClick={() => onSendCommand({ buzzer: !buzzerOn })}
            className={`min-h-[64px] flex items-center justify-between p-3 rounded-xl border text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 ${
              buzzerOn
                ? 'bg-red-500/25 border-red-400/70 text-red-100'
                : 'bg-slate-800/70 border-slate-700 text-slate-300'
            }`}
          >
            <div>
              <div className="text-xs opacity-80">Còi báo động</div>
              <div className="text-sm font-bold mt-0.5">{buzzerOn ? 'ĐANG KÊU' : 'ĐANG TẮT'}</div>
            </div>
            <BellRing className={`w-6 h-6 shrink-0 ${buzzerOn ? 'text-red-400 animate-pulse' : 'text-slate-500'}`} />
          </button>
        </div>

        {!isManual && mode !== 'SOS' && telemetry && (
          <p className="mt-2.5 text-[11px] text-slate-400">
            Đang ở chế độ Tự động. Chuyển sang <strong className="text-sky-300">Manual</strong> ở thanh trên để bật/tắt Relay và Còi thủ công.
          </p>
        )}
      </div>

      {/* Khối Nhật ký cảnh báo */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 flex-1 flex flex-col min-h-[200px]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            <History className="w-4 h-4 text-slate-400" />
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">Nhật ký Cảnh báo</h2>
          </div>
          {alertHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300 cursor-pointer transition"
            >
              <Trash2 className="w-3.5 h-3.5" /> Xóa log
            </button>
          )}
        </div>

        {alertHistory.length === 0 ? (
          <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500 p-4">
            Chưa ghi nhận sự cố cảnh báo nào.
          </div>
        ) : (
          <ul className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {alertHistory.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
                      SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.WARNING
                    }`}
                  >
                    {SEVERITY_TEXT[item.severity] || item.severity}
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{item.time}</span>
                </div>
                <p className="mt-1 font-medium text-slate-200">{item.message}</p>
                {item.detail && <p className="mt-0.5 text-[11px] text-slate-400">{item.detail}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
