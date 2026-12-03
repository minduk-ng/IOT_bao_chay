import { ControlAndLogPanel } from './components/ControlAndLogPanel';
import { RealtimeChart } from './components/RealtimeChart';
import { SensorCards } from './components/SensorCards';
import { StatusBanner } from './components/StatusBanner';
import { TOPICS } from './config/mqttConfig';
import { useMqttFireSystem } from './hooks/useMqttFireSystem';

function App() {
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
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <main className="max-w-7xl mx-auto p-3 sm:p-5 space-y-3 sm:space-y-4">
        <StatusBanner
          connectionStatus={connectionStatus}
          deviceOnline={deviceOnline}
          lastUpdated={lastUpdated}
          telemetry={telemetry}
          soundEnabled={soundEnabled}
          onToggleSound={setSoundEnabled}
          onSendCommand={sendCommand}
        />

        <SensorCards telemetry={telemetry} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
          <div className="lg:col-span-7">
            <RealtimeChart chartData={chartData} />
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

        <footer className="text-center text-[11px] text-slate-500 pt-1">
          MQTT Topic: <code className="text-slate-400">{TOPICS.telemetry}</code> • ĐH Thăng Long — Đồ án IoT
        </footer>
      </main>
    </div>
  );
}

export default App;
