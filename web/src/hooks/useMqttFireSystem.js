import { useCallback, useEffect, useRef, useState } from 'react';
import mqtt from 'mqtt';
import { MQTT_BROKER_URL, TOPICS } from '../config/mqttConfig';
import {
  appendChartPoint,
  buildCommandPayload,
  createAlertEntry,
  loadAlertHistory,
  parseTelemetryPayload,
  saveAlertHistory,
  shouldLogAlert,
} from '../utils/fireDashboardState';

function playAlertBeep(audioCtxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore autoplay restriction errors
  }
}

export function useMqttFireSystem() {
  const clientRef = useRef(null);
  const prevTelemetryRef = useRef(null);
  const soundEnabledRef = useRef(false);
  const audioCtxRef = useRef(null);

  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [deviceOnline, setDeviceOnline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [alertHistory, setAlertHistory] = useState(() =>
    typeof window !== 'undefined' ? loadAlertHistory(window.localStorage) : []
  );
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    const client = mqtt.connect(MQTT_BROKER_URL, {
      clean: true,
      connectTimeout: 8000,
      reconnectPeriod: 3000,
      clientId: `WebDashboard-${Math.random().toString(16).slice(2, 8)}`,
    });
    clientRef.current = client;

    client.on('connect', () => {
      setConnectionStatus('connected');
      client.subscribe([TOPICS.telemetry, TOPICS.status]);
    });

    client.on('reconnect', () => {
      setConnectionStatus('reconnecting');
    });

    client.on('offline', () => {
      setConnectionStatus('reconnecting');
    });

    client.on('error', () => {
      setConnectionStatus('error');
    });

    client.on('message', (topic, message) => {
      const payloadStr = message.toString();

      if (topic === TOPICS.status) {
        setDeviceOnline(payloadStr.trim() === 'online');
        return;
      }

      if (topic === TOPICS.telemetry) {
        const parsed = parseTelemetryPayload(payloadStr);
        if (!parsed.ok) return;

        const nextData = parsed.data;
        const prevData = prevTelemetryRef.current;

        setDeviceOnline(true);
        setTelemetry(nextData);
        setLastUpdated(new Date());
        setChartData((curr) => appendChartPoint(curr, nextData, 40));

        if (shouldLogAlert(prevData, nextData)) {
          const entry = createAlertEntry(nextData);
          setAlertHistory((curr) => {
            const updated = [entry, ...curr].slice(0, 50);
            if (typeof window !== 'undefined') {
              saveAlertHistory(window.localStorage, updated);
            }
            return updated;
          });

          const enteredCritical =
            (nextData.mode === 'SOS' || (nextData.mode === 'AUTO' && nextData.level === 'ALARM')) &&
            soundEnabledRef.current;
          if (enteredCritical) {
            playAlertBeep(audioCtxRef);
          }
        }

        prevTelemetryRef.current = nextData;
      }
    });

    return () => {
      client.end(true);
      clientRef.current = null;
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const sendCommand = useCallback((action) => {
    const client = clientRef.current;
    if (!client || !client.connected) return false;
    client.publish(TOPICS.cmd, buildCommandPayload(action));
    return true;
  }, []);

  const clearHistory = useCallback(() => {
    setAlertHistory([]);
    if (typeof window !== 'undefined') {
      saveAlertHistory(window.localStorage, []);
    }
  }, []);

  return {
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
  };
}
