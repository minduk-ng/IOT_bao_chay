import {
  AlertTriangle,
  BellOff,
  CheckCircle2,
  Flame,
  Sliders,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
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
  const reasonText = telemetry ? REASON_LABELS[telemetry.reason] || telemetry.reason : 'Đang chờ kết nối ESP32...';

  let bannerStyle = 'border-emerald-500/40 bg-emerald-950/40 text-emerald-100';
  let title = 'HỆ THỐNG AN TOÀN';
  let Icon = CheckCircle2;
  let iconColor = 'text-emerald-400';

  if (!telemetry) {
    bannerStyle = 'border-slate-700 bg-slate-900/80 text-slate-200';
    title = 'ĐANG CHỜ DỮ LIỆU TỪ ESP32';
    Icon = Wifi;
    iconColor = 'text-slate-400';
  } else if (mode === 'SOS') {
    bannerStyle = 'border-red-500 bg-red-950/70 text-red-50 animate-pulse';
    title = 'BÁO CHÁY KHẨN CẤP (SOS)';
    Icon = Flame;
    iconColor = 'text-red-400';
  } else if (mode === 'MANUAL') {
    bannerStyle = 'border-sky-500/60 bg-sky-950/40 text-sky-50';
    title = 'CHẾ ĐỘ THỦ CÔNG (MANUAL)';
    Icon = Sliders;
    iconColor = 'text-sky-400';
  } else if (level === 'ALARM') {
    bannerStyle = 'border-red-500 bg-red-950/70 text-red-50';
    title = 'CẢNH BÁO CHÁY!';
    Icon = Flame;
    iconColor = 'text-red-400';
  } else if (level === 'WARNING') {
    bannerStyle = 'border-amber-500/70 bg-amber-950/50 text-amber-50';
    title = 'NGHI NGỜ RÒ RỈ / NHIỆT CAO';
    Icon = AlertTriangle;
    iconColor = 'text-amber-400';
  }

  const brokerReady = connectionStatus === 'connected';
  const canMute = canMuteAlarm(telemetry);

  return (
    <header className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${bannerStyle}`}>
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Trạng thái chính */}
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl bg-slate-900/60 shrink-0 ${iconColor}`}>
            <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-xl font-bold tracking-tight truncate">{title}</h1>
              {muted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-xs font-medium text-amber-200">
                  <BellOff className="w-3 h-3" /> Đã tắt còi (Mute)
                </span>
              )}
              {mode === 'MANUAL' && telemetry?.hazard && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/25 border border-red-400/50 px-2 py-0.5 text-xs font-semibold text-red-200">
                  <AlertTriangle className="w-3 h-3" /> Cảm biến vẫn vượt ngưỡng!
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm opacity-85 mt-0.5 break-words">{reasonText}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px] sm:text-xs opacity-75">
              <span className="inline-flex items-center gap-1">
                {brokerReady ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                )}
                MQTT: {brokerReady ? 'Đã kết nối' : 'Đang kết nối lại...'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    deviceOnline ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-rose-500'
                  }`}
                />
                ESP32: {deviceOnline ? 'Online' : 'Offline'}
              </span>
              {lastUpdated && <span>Cập nhật: {lastUpdated.toLocaleTimeString('vi-VN')}</span>}
            </div>
          </div>
        </div>

        {/* Nút thao tác nhanh - thiết kế lớn dễ bấm trên cả điện thoại */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mode === 'SOS' ? (
            <button
              type="button"
              disabled={!brokerReady}
              onClick={() => onSendCommand({ mode: 'AUTO' })}
              className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white text-red-700 hover:bg-red-50 disabled:opacity-40 cursor-pointer transition"
            >
              Hủy SOS (Về Auto)
            </button>
          ) : (
            <button
              type="button"
              disabled={!brokerReady || !telemetry}
              onClick={() => onSendCommand({ mode: mode === 'AUTO' ? 'MANUAL' : 'AUTO' })}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer disabled:opacity-40 ${
                mode === 'MANUAL'
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400'
                  : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 border-sky-400/50'
              }`}
            >
              {mode === 'AUTO' ? 'Chuyển sang Manual' : 'Quay về Auto'}
            </button>
          )}

          <button
            type="button"
            disabled={!brokerReady || !canMute}
            onClick={() => onSendCommand({ mute: true })}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition"
          >
            <BellOff className="w-4 h-4" />
            Tắt còi (Mute)
          </button>

          <button
            type="button"
            onClick={() => onToggleSound(!soundEnabled)}
            title="Bật/tắt tiếng bíp cảnh báo trên trình duyệt"
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900/70 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer transition"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Chuông Web: Bật' : 'Chuông Web: Tắt'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
