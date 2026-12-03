#include <Arduino.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <PubSubClient.h>
#include <WiFi.h>

#include "config.h"
#include "fire_logic.h"

// ============================================================================
// ĐỐI TƯỢNG HỆ THỐNG
// ============================================================================
DHT dht(DHT_PIN, DHT_TYPE);
WiFiClient espClient;
PubSubClient mqttClient(espClient);

MovingAverage mq2Filter;
FireController controller(GAS_WARN_THRESHOLD, GAS_ALARM_THRESHOLD, TEMP_THRESHOLD);

// Dữ liệu cảm biến gần nhất
SystemInput currentInput = {0, 0.0f, 0.0f, false, false};

// Danh sách mạng Wi-Fi 2.4GHz dự phòng (kết nối không chặn)
struct WifiCred {
  const char* ssid;
  const char* pass;
};
const WifiCred WIFI_LIST[] = {
  {WIFI_NET_1_SSID, WIFI_NET_1_PASS},
  {WIFI_NET_2_SSID, WIFI_NET_2_PASS},
};
const size_t WIFI_COUNT = sizeof(WIFI_LIST) / sizeof(WIFI_LIST[0]);
size_t currentWifiIndex = 0;
unsigned long lastWifiAttemptMs = 0;
constexpr unsigned long WIFI_SWITCH_INTERVAL_MS = 12000UL;

// Bộ đếm thời gian non-blocking
unsigned long lastMq2SampleMs = 0;
unsigned long lastSensorEvalMs = 0;
unsigned long lastTelemetryMs = 0;
unsigned long lastMqttAttemptMs = 0;
unsigned long lastFastBlinkMs = 0;
unsigned long lastSlowBlinkMs = 0;
bool fastBlinkPhase = false;
bool slowBlinkPhase = false;

// Trạng thái trước đó để phát hiện thay đổi tức thì
ControlMode prevMode = MODE_AUTO;
AutoLevel prevLevel = LEVEL_SAFE;
bool prevMuted = false;
bool prevFan = false;
bool prevBuzzer = false;
const char* prevReason = "NONE";

// ============================================================================
// BỘ THEO DÕI 3 NÚT NHẤN (Chống rung Debounce + Nhấn giữ 2s)
// ============================================================================
struct ButtonTracker {
  uint8_t pin;
  bool supportsLongPress;
  bool lastRaw;
  bool stableState;
  unsigned long lastBounceMs;
  unsigned long pressStartMs;
  bool longHandled;
};

ButtonTracker btnRed   = {BTN_RED_SOS_PIN,    false, HIGH, HIGH, 0, 0, false};
ButtonTracker btnWhite = {BTN_WHITE_MUTE_PIN, false, HIGH, HIGH, 0, 0, false};
ButtonTracker btnGreen = {BTN_GREEN_FAN_PIN,  true,  HIGH, HIGH, 0, 0, false};

enum ButtonEvent {
  BTN_NONE = 0,
  BTN_SHORT_PRESS,
  BTN_LONG_PRESS
};

ButtonEvent pollButton(ButtonTracker& btn, unsigned long now) {
  bool raw = digitalRead(btn.pin);
  if (raw != btn.lastRaw) {
    btn.lastBounceMs = now;
    btn.lastRaw = raw;
  }

  if ((now - btn.lastBounceMs) >= BTN_DEBOUNCE_MS && raw != btn.stableState) {
    btn.stableState = raw;
    if (btn.stableState == LOW) {
      btn.pressStartMs = now;
      btn.longHandled = false;
    } else {
      if (!btn.longHandled) {
        return BTN_SHORT_PRESS;
      }
    }
  }

  if (btn.supportsLongPress && btn.stableState == LOW && !btn.longHandled) {
    if ((now - btn.pressStartMs) >= BTN_LONG_PRESS_MS) {
      btn.longHandled = true;
      return BTN_LONG_PRESS;
    }
  }

  return BTN_NONE;
}

// ============================================================================
// ĐỌC CẢM BIẾN & ĐÁNH GIÁ TRẠNG THÁI
// ============================================================================
void readAndEvaluateSensors() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  bool dhtOk = !(isnan(t) || isnan(h));

  currentInput.mq2Smooth = mq2Filter.average();
  currentInput.tempC = dhtOk ? t : 0.0f;
  currentInput.humPct = dhtOk ? h : 0.0f;
  currentInput.dhtOk = dhtOk;
  currentInput.flameDetected = (digitalRead(FLAME_DO_PIN) == FLAME_ACTIVE);

  controller.evaluateSensors(currentInput);
}

bool syncStateSnapshot() {
  const SystemState& st = controller.state();
  bool changed = (st.mode != prevMode) ||
                 (st.autoLevel != prevLevel) ||
                 (st.muted != prevMuted) ||
                 (st.fanOn != prevFan) ||
                 (st.buzzerOn != prevBuzzer) ||
                 (strcmp(st.reason, prevReason) != 0);
  prevMode = st.mode;
  prevLevel = st.autoLevel;
  prevMuted = st.muted;
  prevFan = st.fanOn;
  prevBuzzer = st.buzzerOn;
  prevReason = st.reason;
  return changed;
}

// ============================================================================
// ĐIỀU KHIỂN PHẦN CỨNG ĐẦU RA (RELAY, CÒI, 3 LED)
// ============================================================================
void applyActuatorsAndLeds(unsigned long now) {
  const SystemState& st = controller.state();

  digitalWrite(RELAY_FAN_PIN, st.fanOn ? RELAY_ON : RELAY_OFF);
  digitalWrite(BUZZER_PIN, st.buzzerOn ? BUZZER_ON : BUZZER_OFF);

  if ((now - lastFastBlinkMs) >= 150UL) {
    lastFastBlinkMs = now;
    fastBlinkPhase = !fastBlinkPhase;
  }
  if ((now - lastSlowBlinkMs) >= 500UL) {
    lastSlowBlinkMs = now;
    slowBlinkPhase = !slowBlinkPhase;
  }

  digitalWrite(LED_GREEN_PIN, st.ledGreen ? HIGH : LOW);

  if (st.ledYellowSolid) {
    digitalWrite(LED_YELLOW_PIN, HIGH);
  } else if (st.ledYellowSlowBlink) {
    digitalWrite(LED_YELLOW_PIN, slowBlinkPhase ? HIGH : LOW);
  } else {
    digitalWrite(LED_YELLOW_PIN, LOW);
  }

  if (st.ledRedFastBlink) {
    digitalWrite(LED_RED_PIN, fastBlinkPhase ? HIGH : LOW);
    digitalWrite(LED_ONBOARD_PIN, fastBlinkPhase ? HIGH : LOW);
  } else {
    digitalWrite(LED_RED_PIN, LOW);
    digitalWrite(LED_ONBOARD_PIN, mqttClient.connected() ? HIGH : LOW);
  }
}

// ============================================================================
// GỬI TELEMETRY QUA MQTT
// ============================================================================
void publishTelemetry() {
  syncStateSnapshot();
  if (!mqttClient.connected()) {
    return;
  }

  const SystemState& st = controller.state();
  JsonDocument doc;

  doc["mq2"] = currentInput.mq2Smooth;
  if (currentInput.dhtOk) {
    doc["temp"] = roundf(currentInput.tempC * 10.0f) / 10.0f;
    doc["hum"] = roundf(currentInput.humPct * 10.0f) / 10.0f;
  } else {
    doc["temp"] = nullptr;
    doc["hum"] = nullptr;
  }
  doc["dhtOk"] = currentInput.dhtOk;
  doc["flame"] = currentInput.flameDetected;

  doc["mode"] = FireController::modeToString(st.mode);
  doc["level"] = FireController::levelToString(st.autoLevel);
  doc["muted"] = st.muted;
  doc["fan"] = st.fanOn;
  doc["buzzer"] = st.buzzerOn;
  doc["hazard"] = st.hazardPresent;
  doc["reason"] = st.reason;

  char payload[384];
  size_t len = serializeJson(doc, payload, sizeof(payload));
  if (len > 0) {
    mqttClient.publish(TOPIC_TELEMETRY, payload);
  }
}

// ============================================================================
// NHẬN LỆNH TỪ WEB DASHBOARD (MQTT CALLBACK)
// ============================================================================
void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  if (strcmp(topic, TOPIC_CMD) != 0) {
    return;
  }

  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[MQTT] Lỗi parse lệnh JSON: %s\n", err.c_str());
    return;
  }

  if (doc["mode"].is<const char*>()) {
    const char* m = doc["mode"];
    if (strcmp(m, "AUTO") == 0) {
      controller.setModeFromWeb(MODE_AUTO);
    } else if (strcmp(m, "MANUAL") == 0) {
      controller.setModeFromWeb(MODE_MANUAL);
    } else if (strcmp(m, "SOS") == 0) {
      controller.setModeFromWeb(MODE_SOS);
    }
  }

  if (doc["mute"].is<bool>() && doc["mute"].as<bool>()) {
    controller.onWhiteMutePressed();
  }

  if (doc["fan"].is<bool>()) {
    controller.setManualFan(doc["fan"].as<bool>());
  }

  if (doc["buzzer"].is<bool>()) {
    controller.setManualBuzzer(doc["buzzer"].as<bool>());
  }

  applyActuatorsAndLeds(millis());
  publishTelemetry();
}

// ============================================================================
// KẾT NỐI WI-FI & MQTT NON-BLOCKING
// ============================================================================
void startWifiAttempt(size_t index, unsigned long now) {
  if (WIFI_COUNT == 0) {
    return;
  }
  const WifiCred& net = WIFI_LIST[index % WIFI_COUNT];
  if (strlen(net.ssid) > 0) {
    Serial.printf("[WIFI] Đang thử kết nối tới '%s'...\n", net.ssid);
    WiFi.begin(net.ssid, net.pass);
  }
  lastWifiAttemptMs = now;
}

void ensureWifiConnected(unsigned long now) {
  if (WiFi.status() == WL_CONNECTED) {
    return;
  }
  if ((now - lastWifiAttemptMs) < WIFI_SWITCH_INTERVAL_MS) {
    return;
  }
  currentWifiIndex = (currentWifiIndex + 1) % WIFI_COUNT;
  startWifiAttempt(currentWifiIndex, now);
}

void ensureMqttConnected(unsigned long now) {
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }
  if (mqttClient.connected()) {
    return;
  }
  if ((now - lastMqttAttemptMs) < MQTT_RECONNECT_MS) {
    return;
  }
  lastMqttAttemptMs = now;

  String clientId = "ESP32-BaoChay-" + String((uint32_t)ESP.getEfuseMac(), HEX);
  Serial.printf("[MQTT] Kết nối tới %s:%d...\n", MQTT_BROKER, MQTT_PORT);

  // LWT: Nếu ESP32 mất điện/mất mạng đột ngột, Broker tự phát "offline"
  if (mqttClient.connect(clientId.c_str(), TOPIC_STATUS, 0, true, "offline")) {
    Serial.println("[MQTT] Đã kết nối!");
    mqttClient.publish(TOPIC_STATUS, "online", true);
    mqttClient.subscribe(TOPIC_CMD);
    publishTelemetry();
  } else {
    Serial.printf("[MQTT] Kết nối thất bại (rc=%d), sẽ thử lại sau 5s\n", mqttClient.state());
  }
}

// ============================================================================
// SETUP & LOOP
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println("\n=======================================================");
  Serial.println("  HỆ THỐNG BÁO CHÁY THÔNG MINH IOT - ESP32");
  Serial.println("=======================================================");

  // Cấu hình chân Output mặc định an toàn
  pinMode(RELAY_FAN_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_YELLOW_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  pinMode(LED_ONBOARD_PIN, OUTPUT);

  digitalWrite(RELAY_FAN_PIN, RELAY_OFF);
  digitalWrite(BUZZER_PIN, BUZZER_OFF);
  digitalWrite(LED_GREEN_PIN, LOW);
  digitalWrite(LED_YELLOW_PIN, LOW);
  digitalWrite(LED_RED_PIN, LOW);
  digitalWrite(LED_ONBOARD_PIN, LOW);

  // Cấu hình chân Input
  pinMode(FLAME_DO_PIN, INPUT);
  pinMode(BTN_RED_SOS_PIN, INPUT_PULLUP);
  pinMode(BTN_WHITE_MUTE_PIN, INPUT_PULLUP);
  pinMode(BTN_GREEN_FAN_PIN, INPUT_PULLUP);

  analogReadResolution(12);
  dht.begin();

  // Bắt đầu kết nối Wi-Fi bất đồng bộ song song với thời gian sấy cảm biến
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  startWifiAttempt(0, millis());

  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setBufferSize(512);
  mqttClient.setCallback(onMqttMessage);

  // Sấy cảm biến MQ-2 (10 giây)
  Serial.print("[KHỞI ĐỘNG] Đang sấy MQ-2 & dò Wi-Fi (10s): ");
  for (int i = 10; i > 0; i--) {
    Serial.printf("%d... ", i);
    digitalWrite(LED_YELLOW_PIN, !digitalRead(LED_YELLOW_PIN));
    mq2Filter.add(analogRead(MQ2_PIN));
    delay(1000);
  }
  digitalWrite(LED_YELLOW_PIN, LOW);

  // Đọc toàn bộ cảm biến lần đầu trước khi vào loop() và kết nối MQTT
  readAndEvaluateSensors();
  syncStateSnapshot();
  applyActuatorsAndLeds(millis());

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WIFI] Đã kết nối '%s' | IP: %s\n",
                  WiFi.SSID().c_str(), WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n[WIFI] Chưa có mạng, vẫn giám sát cục bộ & tự chuyển mạng ngầm...");
  }
  Serial.printf("[MQTT] Topic Telemetry: %s\n", TOPIC_TELEMETRY);
  Serial.printf("[MQTT] Topic Command:   %s\n", TOPIC_CMD);
  Serial.println("[SẴN SÀNG] Bắt đầu giám sát thời gian thực!\n");
}

void loop() {
  unsigned long now = millis();

  // 1. Duy trì mạng Wi-Fi & MQTT hoàn toàn không chặn
  ensureWifiConnected(now);
  ensureMqttConnected(now);
  mqttClient.loop();

  // 2. Xử lý 3 nút nhấn vật lý
  bool immediatePublish = false;

  if (pollButton(btnRed, now) == BTN_SHORT_PRESS) {
    Serial.println("[NÚT ĐỎ] Nhấn SOS khẩn cấp!");
    controller.onRedSosPressed();
    immediatePublish = true;
  }

  if (pollButton(btnWhite, now) == BTN_SHORT_PRESS) {
    Serial.println("[NÚT TRẮNG] Nhấn Mute tắt còi!");
    controller.onWhiteMutePressed();
    immediatePublish = true;
  }

  ButtonEvent greenEvt = pollButton(btnGreen, now);
  if (greenEvt == BTN_SHORT_PRESS) {
    Serial.println("[NÚT XANH] Nhấn ngắn: Bật/Tắt Quạt thủ công!");
    controller.onGreenFanShortPress();
    immediatePublish = true;
  } else if (greenEvt == BTN_LONG_PRESS) {
    if (controller.state().mode == MODE_MANUAL) {
      Serial.println("[NÚT XANH] Giữ 2s: Quay về chế độ AUTO!");
      controller.onGreenFanLongPress();
      immediatePublish = true;
    }
  }

  // 3. Lấy mẫu MQ-2 nhanh (mỗi 300ms) đưa vào bộ lọc trung bình trượt
  if ((now - lastMq2SampleMs) >= MQ2_SAMPLE_INTERVAL_MS) {
    lastMq2SampleMs = now;
    mq2Filter.add(analogRead(MQ2_PIN));
  }

  // 4. Đọc DHT11, Flame Sensor và đánh giá trạng thái mỗi 1s
  if ((now - lastSensorEvalMs) >= SENSOR_EVAL_INTERVAL_MS) {
    lastSensorEvalMs = now;
    readAndEvaluateSensors();
    if (syncStateSnapshot()) {
      immediatePublish = true;
    }
  }

  // 5. Cập nhật Relay, Còi, 3 LED
  applyActuatorsAndLeds(now);

  // 6. Gửi MQTT ngay khi trạng thái thay đổi hoặc định kỳ mỗi 2s
  if (immediatePublish || (now - lastTelemetryMs) >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryMs = now;
    const SystemState& st = controller.state();
    Serial.printf("[TRẠNG THÁI] Mode:%s | Level:%s | MQ2:%d | Temp:%s | Flame:%d | Fan:%d | Buzzer:%d | Mute:%d\n",
                  FireController::modeToString(st.mode),
                  FireController::levelToString(st.autoLevel),
                  currentInput.mq2Smooth,
                  currentInput.dhtOk ? String(currentInput.tempC, 1).c_str() : "NaN",
                  currentInput.flameDetected ? 1 : 0,
                  st.fanOn ? 1 : 0,
                  st.buzzerOn ? 1 : 0,
                  st.muted ? 1 : 0);
    publishTelemetry();
  }
}
