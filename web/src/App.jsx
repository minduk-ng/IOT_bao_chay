import { useEffect, useState } from 'react';
import { ControlAndLogPanel } from './components/ControlAndLogPanel';
import { RealtimeChart } from './components/RealtimeChart';
import { SensorCards } from './components/SensorCards';
import { StatusBanner } from './components/StatusBanner';
import { TOPICS } from './config/mqttConfig';
import { useMqttFireSystem } from './hooks/useMqttFireSystem';

const THEME_STORAGE_KEY = 'iot_baochay_theme_v1';

function App() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    }
  }, [darkMode]);

  const {
    connectionStatus,
    deviceOnline,
    lastUpdated,
    telemetry,
    chartData,
    alertHistory,
    soundEnabled,
    setSoundEnabled,
    sendCommand,
    clearHistory,
  } = useMqttFireSystem();

  const brokerReady = connectionStatus === 'connected';

  return (
    <div className="min-h-screen bg-[#f3f4f6] dark:bg-[#0b0d10] text-slate-900 dark:text-slate-100 transition-colors">
      <main className="max-w-7xl mx-auto p-3 sm:p-5 space-y-3 sm:space-y-4">
        <StatusBanner
          connectionStatus={connectionStatus}
          deviceOnline={deviceOnline}
          lastUpdated={lastUpdated}
          telemetry={telemetry}
          soundEnabled={soundEnabled}
          darkMode={darkMode}
          onToggleSound={setSoundEnabled}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onSendCommand={sendCommand}
        />

        <SensorCards telemetry={telemetry} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
          <div className="lg:col-span-7">
            <RealtimeChart chartData={chartData} darkMode={darkMode} />
          </div>
          <div className="lg:col-span-5">
            <ControlAndLogPanel
              brokerReady={brokerReady}
              telemetry={telemetry}
              alertHistory={alertHistory}
              onSendCommand={sendCommand}
              onClearHistory={clearHistory}
            />
          </div>
        </div>

        <footer className="text-center font-mono-num text-[11px] text-slate-500 dark:text-slate-400 pt-1 break-all">
          Topic: {TOPICS.telemetry} • ĐH Thăng Long — Đồ án IoT
        </footer>
      </main>
    </div>
  );
}

export default App;
