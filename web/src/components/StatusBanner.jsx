import {
  AlertTriangle,
  BellOff,
  CheckCircle2,
  Flame,
  ShieldAlert,
  Sliders,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { MQTT_GROUP_ID } from '../config/mqttConfig';
import { canMuteAlarm, REASON_LABELS } from '../utils/fireDashboardState';

export function StatusBanner({
  connectionStatus,
  deviceOnline,
  lastUpdated,
  telemetry,
  soundEnabled,
  onToggleSound,
  onSendCommand,
}) {
  const mode = telemetry?.mode ?? 'AUTO';
  const level = telemetry?.level ?? 'SAFE';
  const muted = Boolean(telemetry?.muted);
  const reasonText = telemetry ? REASON_LABELS[telemetry.reason] || telemetry.reason : 'Đang chờ gói tin đầu tiên từ ESP32...';

  let cardAccent = 'border-l-emerald-600 bg-white';
  let badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let title = 'HỆ THỐNG AN TOÀN';
  let Icon = CheckCircle2;
  let iconClass = 'text-emerald-600 bg-emerald-50';

  if (!telemetry) {
    cardAccent = 'border-l-slate-400 bg-white';
    badgeStyle = 'bg-slate-100 text-slate-600 border-slate-200';
    title = 'CHỜ KẾT NỐI THIẾT BỊ';
    Icon = Wifi;
    iconClass = 'text-slate-500 bg-slate-100';
  } else if (mode === 'SOS') {
    cardAccent = 'border-l-red-600 bg-red-50/70';
    badgeStyle = 'bg-red-100 text-red-800 border-red-300';
    title = 'BÁO CHÁY KHẨN CẤP (SOS)';
    Icon = ShieldAlert;
    iconClass = 'text-red-600 bg-red-100';
  } else if (mode === 'MANUAL') {
    cardAccent = 'border-l-blue-600 bg-white';
    badgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
    title = 'CHẾ ĐỘ THỦ CÔNG (MANUAL)';
    Icon = Sliders;
    iconClass = 'text-blue-600 bg-blue-50';
  } else if (level === 'ALARM') {
    cardAccent = 'border-l-red-600 bg-red-50/70';
    badgeStyle = 'bg-red-100 text-red-800 border-red-300';
    title = 'CẢNH BÁO CHÁY';
    Icon = Flame;
    iconClass = 'text-red-600 bg-red-100';
  } else if (level === 'WARNING') {
    cardAccent = 'border-l-amber-500 bg-amber-50/60';
    badgeStyle = 'bg-amber-100 text-amber-800 border-amber-300';
    title = 'NGHI NGỜ RÒ RỈ / NHIỆT CAO';
    Icon = AlertTriangle;
    iconClass = 'text-amber-600 bg-amber-100';
  }

  const brokerReady = connectionStatus === 'connected';
  const canMute = canMuteAlarm(telemetry);

  return (
    <header className="space-y-3">
      {/* Thanh nhận diện hệ thống và trạng thái kết nối */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-1 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
            Hệ thống Giám sát Báo cháy IoT
          </span>
          <span className="font-mono-num text-[11px] text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded">
            {MQTT_GROUP_ID}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-md text-slate-700">
            {brokerReady ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-600" />
            )}
            <span>MQTT: {brokerReady ? 'Ổn định' : 'Đang nối lại'}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-md text-slate-700">
            <span className={`w-2 h-2 rounded-full ${deviceOnline ? 'bg-emerald-600' : 'bg-red-500'}`} />
            <span>ESP32: {deviceOnline ? 'Online' : 'Offline'}</span>
          </span>

          {lastUpdated && (
            <span className="font-mono-num text-[11px] bg-white border border-slate-200 px-2.5 py-1 rounded-md text-slate-600">
              {lastUpdated.toLocaleTimeString('vi-VN')}
            </span>
          )}

          <button
            type="button"
            onClick={() => onToggleSound(!soundEnabled)}
            title="Bật/tắt còi cảnh báo trên trình duyệt"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer transition ${
              soundEnabled
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'Âm báo: Bật' : 'Âm báo: Tắt'}</span>
          </button>
        </div>
      </div>

      {/* Thẻ trạng thái trung tâm và bộ điều khiển chế độ */}
      <div className={`rounded-lg border border-slate-200 border-l-4 p-3.5 sm:p-4 shadow-xs ${cardAccent}`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className={`p-2 rounded-lg shrink-0 ${iconClass}`}>
              <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight break-words">{title}</h1>
                <span className={`text-[11px] font-semibold border px-2 py-0.5 rounded ${badgeStyle}`}>
                  {mode}
                </span>
                {muted && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 border border-amber-300 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    <BellOff className="w-3 h-3" /> Đã tắt còi (Mute)
                  </span>
                )}
                {mode === 'MANUAL' && telemetry?.hazard && (
                  <span className="inline-flex items-center gap-1 rounded bg-red-100 border border-red-300 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                    <AlertTriangle className="w-3 h-3" /> Cảm biến vượt ngưỡng
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 break-words">{reasonText}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {mode === 'SOS' ? (
              <button
                type="button"
                disabled={!brokerReady}
                onClick={() => onSendCommand({ mode: 'AUTO' })}
                className="min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-40 cursor-pointer transition"
              >
                Hủy SOS (Về Auto)
              </button>
            ) : (
              <div
                role="group"
                aria-label="Chế độ vận hành"
                className="inline-flex rounded-lg bg-slate-200/80 p-1 border border-slate-200"
              >
                <button
                  type="button"
                  disabled={!brokerReady || !telemetry || mode === 'AUTO'}
                  onClick={() => onSendCommand({ mode: 'AUTO' })}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs sm:text-sm font-semibold transition cursor-pointer disabled:cursor-default ${
                    mode === 'AUTO'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tự động (AUTO)
                </button>
                <button
                  type="button"
                  disabled={!brokerReady || !telemetry || mode === 'MANUAL'}
                  onClick={() => onSendCommand({ mode: 'MANUAL' })}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs sm:text-sm font-semibold transition cursor-pointer disabled:cursor-default ${
                    mode === 'MANUAL'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Thủ công (MANUAL)
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!brokerReady || !canMute}
              onClick={() => onSendCommand({ mute: true })}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition ${
                brokerReady && canMute
                  ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              }`}
            >
              <BellOff className="w-4 h-4" />
              Tắt còi (Mute)
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
