export const MQTT_BROKER_URL = 'wss://broker.hivemq.com:8884/mqtt';

// Phải khớp với #define MQTT_GROUP_ID trong include/secrets.h
export const MQTT_GROUP_ID = 'tlu_nhom_baochay_a48491';

export const TOPICS = {
  telemetry: `iot_baochay/${MQTT_GROUP_ID}/telemetry`,
  cmd: `iot_baochay/${MQTT_GROUP_ID}/cmd`,
  status: `iot_baochay/${MQTT_GROUP_ID}/status`,
};

export const THRESHOLDS = {
  gasWarn: 1000,
  gasAlarm: 1800,
  tempAlarm: 45,
};
