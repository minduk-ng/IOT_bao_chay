# Hệ thống Báo cháy Thông minh IoT — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete ESP32 smart fire-alarm firmware (3 sensors, 2-level Auto, SOS, Mute, Manual, 3 buttons, Relay Fan, Buzzer, 3 LEDs, WiFiMulti, MQTT), a responsive ReactJS Command Center web dashboard (Phương án A), and push the repository cleanly to `https://github.com/minduk-ng/IOT_bao_chay.git`.

**Architecture:** The ESP32 firmware separates deterministic state-machine/filtering logic (`fire_logic.h/.cpp`) from hardware/network I/O (`main.cpp`), publishing JSON telemetry and LWT online status over MQTT (`broker.hivemq.com:1883`) while subscribing to JSON control commands. The ReactJS + Vite + TailwindCSS web app (`web/`) connects directly to `wss://broker.hivemq.com:8884/mqtt` via `mqtt.js`, rendering real-time cards, a Recharts trend chart, device controls, and `localStorage` alert history in a responsive single-screen layout for laptop and mobile.

**Tech Stack:** PlatformIO (Arduino ESP32, `DHT sensor library`, `ArduinoJson@^7.2.1`, `PubSubClient@^2.8`), Node v24 + Vite + React + TailwindCSS + `mqtt` + `recharts` + `lucide-react`, Git/GitHub.

**Spec:** `d:\Projects\iot\esp32_blink\docs\superpowers\specs\2026-12-04-he-thong-bao-chay-iot-design.md`

---

## Global Constraints

- Hardware: ESP32 DevKit V1 (30-pin); MQ-2 (`ADC1`), DHT11, Flame Sensor KY-026 (`DO` primary, `AO` optional), Active-HIGH Buzzer, 5V Active-LOW 2-Channel Relay controlling 2-pin mini fan (`COM-NO`), 3 LEDs (Green, Yellow, Red), 3 tactile 4-pin buttons (`INPUT_PULLUP`: Red=`SOS`, White=`MUTE`, Green=`FAN/2s-AUTO`).
- Do NOT wire the 2-pin fan directly to ESP32 GPIO; do NOT include FC-51 Flying-Fish obstacle sensor; do NOT add Telegram Bot or backend database.
- Non-blocking `loop()`: no long `delay()` after boot pre-heat; Wi-Fi uses `WiFiMulti` (2.4 GHz networks in gitignored `include/secrets.h`); MQTT uses auto `reconnect()`.
- Web Dashboard: ReactJS single-screen Command Center (Phương án A), responsive for both laptop projection and mobile portrait, persisting alert history in `localStorage`.
- GitHub Security: Repo `https://github.com/minduk-ng/IOT_bao_chay.git`; never commit real Wi-Fi passwords (`include/secrets.h`, `.pio/`, `.superpowers/`, `node_modules/` must be in `.gitignore`).

## Review Focus

- **DHT11 returning `NaN` on loose wire:** `fire_logic` must ignore `NaN` for temperature alarm evaluation (`dhtOk = false`) and JSON serialization must omit/null invalid temperature instead of emitting `NaN` (which breaks `JSON.parse` on Web).
- **MQ-2 transient spike:** Moving-average window smooths raw ADC reads before threshold comparison so single-sample electrical noise does not trigger `ALARM`.
- **Mute persistence while gas/smoke lingers:** Pressing `MUTE` silences the buzzer while keeping Fan ON and Red LED blinking across repeated 2s cycles until `AUTO` returns to `SAFE`, user toggles `SOS` off, or switches to `MANUAL`.
- **Green button long-press vs short-press:** Holding Green button `>= 2000ms` triggers `RETURN_AUTO` once and suppresses the release short-press `TOGGLE_FAN`.
- **Malformed/duplicate MQTT telemetry on public broker:** React parser validates incoming MQTT JSON before updating state and deduplicates consecutive identical alarm events when logging to `localStorage`.

---

## File Structure

- Modify: `.gitignore` — ignore `.pio`, `include/secrets.h`, `.superpowers`, `web/node_modules`, `web/dist`, `.vscode/*`
- Modify: `platformio.ini` — keep `DHT sensor library`, `Adafruit Unified Sensor`, `ArduinoJson@^7.2.1`, `PubSubClient@^2.8` (remove unused `UniversalTelegramBot`); keep `upload_speed = 115200`
- Create: `include/secrets.example.h` — template Wi-Fi credentials & group topic prefix
- Create: `include/secrets.h` — local Wi-Fi credentials (gitignored)
- Create: `include/config.h` — GPIO pin constants, thresholds, MQTT topics, timings
- Create: `include/fire_logic.h` & `src/fire_logic.cpp` — moving average, 2-level Auto (`SAFE`/`WARNING`/`ALARM`), `SOS`, `MUTE`, `MANUAL` state machine, button edge/hold decoder
- Create: `src/main.cpp` — ESP32 setup/loop integrating sensors, actuators, buttons, `WiFiMulti`, and `PubSubClient` MQTT
- Backup: rename `src/lab_tuan7_sensor_to_cloud.cpp` -> `src/lab_tuan7_sensor_to_cloud.cpp.bak` (so PlatformIO compiles only the project firmware)
- Create: `web/` — Vite + React + TailwindCSS app (`mqttConfig.js`, `fireDashboardState.js`, `fireDashboardState.test.js`, `useMqttFireSystem.js`, `StatusBanner.jsx`, `SensorCards.jsx`, `RealtimeChart.jsx`, `ControlAndLogPanel.jsx`, `App.jsx`)
- Create: `docs/WIRING_GUIDE.md` & `README.md` — full pinout table, breadboard wiring instructions, setup & Vercel/GitHub deploy guide

---

### Task 1: Initialize Git, Security Config, and PlatformIO Dependencies

**Files:**
- Modify: `d:\Projects\iot\esp32_blink\.gitignore`
- Modify: `d:\Projects\iot\esp32_blink\platformio.ini`
- Create: `d:\Projects\iot\esp32_blink\include\secrets.example.h`
- Create: `d:\Projects\iot\esp32_blink\include\secrets.h`
- Backup: `d:\Projects\iot\esp32_blink\src\lab_tuan7_sensor_to_cloud.cpp` -> `.bak`

**Interfaces:**
- Produces `include/secrets.h` exporting:
  - `WIFI_NET_1_SSID`, `WIFI_NET_1_PASS`
  - `WIFI_NET_2_SSID`, `WIFI_NET_2_PASS`
  - `MQTT_GROUP_ID` (e.g., `"nhom_baochay_tlu"`)

- [ ] **Step 1: Initialize Git repository and connect remote**

Run:
```powershell
cd d:\Projects\iot\esp32_blink
git init -b main
git remote add origin https://github.com/minduk-ng/IOT_bao_chay.git
```
Expected: `.git` created on branch `main`, `git remote -v` shows `origin https://github.com/minduk-ng/IOT_bao_chay.git`.

- [ ] **Step 2: Update `.gitignore` to protect secrets and build artifacts**

Add `.superpowers/`, `include/secrets.h`, `web/node_modules/`, `web/dist/`, `.env*` to `.gitignore`.

- [ ] **Step 3: Create `include/secrets.example.h` and `include/secrets.h`**

Include 2 Wi-Fi network slots (`WIFI_NET_1_*` for home/main, `WIFI_NET_2_*` for mobile 4G hotspot fallback) and `MQTT_GROUP_ID`. Populate `include/secrets.h` with the user's known working hotspot/Wi-Fi values or safe placeholders ready to edit.

- [ ] **Step 4: Clean `platformio.ini` and archive Week 7 lab file**

Remove `witnessmenow/UniversalTelegramBot@^1.3.0` from `platformio.ini`, keep `upload_speed = 115200`, and rename `src/lab_tuan7_sensor_to_cloud.cpp` to `src/lab_tuan7_sensor_to_cloud.cpp.bak`.

- [ ] **Step 5: Verify `git status` does not track `include/secrets.h`**

Run: `git status`
Expected: `include/secrets.h` does NOT appear under untracked files.

---

### Task 2: ESP32 Hardware Config & Pure State Machine (`config.h`, `fire_logic.h/.cpp`)

**Files:**
- Create: `d:\Projects\iot\esp32_blink\include\config.h`
- Create: `d:\Projects\iot\esp32_blink\include\fire_logic.h`
- Create: `d:\Projects\iot\esp32_blink\src\fire_logic.cpp`

**Interfaces:**
- Produces in `config.h`:
  - Pins: `MQ2_PIN = 34`, `DHT_PIN = 4`, `FLAME_DO_PIN = 35`, `RELAY_FAN_PIN = 26` (`RELAY_ON = LOW`, `RELAY_OFF = HIGH`), `BUZZER_PIN = 27`, `LED_GREEN_PIN = 16`, `LED_YELLOW_PIN = 17`, `LED_RED_PIN = 25`, `LED_ONBOARD_PIN = 2`, `BTN_RED_SOS_PIN = 18`, `BTN_WHITE_MUTE_PIN = 19`, `BTN_GREEN_FAN_PIN = 21`
  - Thresholds: `GAS_WARN_THRESHOLD = 1000`, `GAS_ALARM_THRESHOLD = 1800`, `TEMP_THRESHOLD = 45.0f`
  - Topics built from `MQTT_GROUP_ID`: `TOPIC_TELEMETRY`, `TOPIC_CMD`, `TOPIC_STATUS`
- Produces in `fire_logic.h`:
  - `enum ControlMode { MODE_AUTO = 0, MODE_MANUAL = 1, MODE_SOS = 2 };`
  - `enum AutoLevel { LEVEL_SAFE = 0, LEVEL_WARNING = 1, LEVEL_ALARM = 2 };`
  - `struct SystemInput { int mq2Smooth; float tempC; float humPct; bool dhtOk; bool flameDetected; };`
  - `struct SystemState { ControlMode mode; AutoLevel autoLevel; bool muted; bool fanOn; bool buzzerOn; bool ledGreen; bool ledYellowSlowBlink; bool ledYellowSolid; bool ledRedFastBlink; bool hazardPresent; const char* reason; };`
  - `class MovingAverage { void add(int value); int average() const; };`
  - `class FireController { void evaluateSensors(const SystemInput& in); void onRedSosPressed(); void onWhiteMutePressed(); void onGreenFanShortPress(); void onGreenFanLongPress(); void setModeFromWeb(ControlMode m); void setManualFan(bool on); void setManualBuzzer(bool on); const SystemState& state() const; };`

- [ ] **Step 1: Write `include/config.h`**

Define exact non-conflicting ESP32 30-pin GPIOs, thresholds (`1000`, `1800`, `45.0f`), active levels (`RELAY_ON = LOW`, `FLAME_ACTIVE = LOW`, `BUZZER_ON = HIGH`), and MQTT topic strings (`"iot_baochay/" MQTT_GROUP_ID "/telemetry"`, `"/cmd"`, `"/status"`).

- [ ] **Step 2: Write `include/fire_logic.h` and `src/fire_logic.cpp`**

Implement:
1. `MovingAverage` with 6-sample circular buffer.
2. `FireController::evaluateSensors(in)`:
   - Computes individual flags: `gasWarn = (in.mq2Smooth >= GAS_WARN_THRESHOLD)`, `gasHigh = (in.mq2Smooth >= GAS_ALARM_THRESHOLD)`, `tempHigh = (in.dhtOk && in.tempC >= TEMP_THRESHOLD)`, `flame = in.flameDetected`.
   - Computes `AutoLevel`:
     - `LEVEL_ALARM` if `flame || gasHigh || ((gasWarn ? 1 : 0) + (tempHigh ? 1 : 0) + (flame ? 1 : 0) >= 2)`
     - else `LEVEL_WARNING` if `gasWarn || tempHigh`
     - else `LEVEL_SAFE`
   - Applies output rules per mode:
     - `MODE_AUTO`: clears `muted` when `LEVEL_SAFE`; `LEVEL_SAFE` -> Green solid, Fan/Buzzer OFF; `LEVEL_WARNING` -> Yellow slow blink, Fan ON, Buzzer OFF; `LEVEL_ALARM` -> Red fast blink, Fan ON, Buzzer `!muted`.
     - `MODE_SOS`: Red fast blink, Fan ON, Buzzer `!muted`, `reason = "SOS_BUTTON"`.
     - `MODE_MANUAL`: Yellow solid (`ledRedFastBlink = hazardPresent` so visual hazard remains visible), Fan = `manualFan`, Buzzer = `manualBuzzer`.
3. Button & Web handlers:
   - `onRedSosPressed()`: toggles `MODE_SOS` (if `MODE_SOS` -> returns to `MODE_AUTO`, clears `muted`; otherwise enters `MODE_SOS`, clears `muted`).
   - `onWhiteMutePressed()`: if `MODE_AUTO && LEVEL_ALARM` or `MODE_SOS` -> `muted = true`; if `MODE_MANUAL` -> `manualBuzzer = false`; recompute outputs.
   - `onGreenFanShortPress()`: if `MODE_AUTO` -> enters `MODE_MANUAL` with `manualFan = !fanOn` (keeping `manualBuzzer = false`); if `MODE_MANUAL` -> toggles `manualFan`; ignored if `MODE_SOS` (safety priority).
   - `onGreenFanLongPress()`: if `MODE_MANUAL` -> switches to `MODE_AUTO` and clears `muted`.

- [ ] **Step 3: Compile-check `fire_logic` with PlatformIO**

Run: `C:\Users\Admin\.platformio\penv\Scripts\platformio.exe run` (once `main.cpp` stub or Task 3 is added, or verify header syntax).

---

### Task 3: ESP32 Main Firmware (`src/main.cpp`)

**Files:**
- Create: `d:\Projects\iot\esp32_blink\src\main.cpp`

**Interfaces:**
- Consumes `config.h`, `secrets.h`, `fire_logic.h`
- Publishes JSON to `TOPIC_TELEMETRY`:
  ```json
  {"mq2":420,"temp":29.5,"hum":68.0,"dhtOk":true,"flame":false,"mode":"AUTO","level":"SAFE","muted":false,"fan":false,"buzzer":false,"hazard":false,"reason":"NONE"}
  ```
- Subscribes JSON commands on `TOPIC_CMD`:
  - `{"mode":"AUTO"|"MANUAL"|"SOS"}`
  - `{"mute":true}`
  - `{"fan":true|false}`
  - `{"buzzer":true|false}`
- Publishes retained `"online"` on `TOPIC_STATUS` with LWT `"offline"`.

- [ ] **Step 1: Implement non-blocking button debouncer & hold detector in `src/main.cpp`**

Track `lastStableState`, `lastDebounceTime`, `pressStartMs`, and `longPressFired` for Red (`SOS`), White (`MUTE`), and Green (`FAN` short press on release if not `longPressFired`, `RETURN_AUTO` once at `2000ms` hold).

- [ ] **Step 2: Implement sensor polling, WiFiMulti, and MQTT PubSubClient**

- Sample MQ-2 every `300ms` into `MovingAverage`.
- Read DHT11 + Flame `DO` every `1000ms`, evaluate `FireController`, immediately publish MQTT telemetry whenever `mode`, `autoLevel`, `muted`, `fanOn`, or `buzzerOn` changes, and periodically every `2000ms`.
- Handle `NaN` from DHT11 (`dhtOk = false`, send `0.0` or `null` safely — never `NaN`!).
- Implement non-blocking `reconnectMqtt()` retry interval (`5000ms`) so local buttons and alarms keep working even if Wi-Fi/MQTT drops!
- Drive LEDs non-blocking (150ms fast blink for Red, 500ms slow blink for Yellow, solid states).

- [ ] **Step 3: Build firmware and verify zero errors/warnings**

Run: `cd d:\Projects\iot\esp32_blink; & "$env:USERPROFILE\.platformio\penv\Scripts\platformio.exe" run`
Expected: `[SUCCESS]` with exit code 0.

---

### Task 4: ReactJS Web Dashboard — Core State, MQTT Parser & Unit Tests

**Files:**
- Create: `d:\Projects\iot\esp32_blink\web\package.json` (via Vite + dependencies)
- Create: `d:\Projects\iot\esp32_blink\web\src\config\mqttConfig.js`
- Create: `d:\Projects\iot\esp32_blink\web\src\utils\fireDashboardState.js`
- Create: `d:\Projects\iot\esp32_blink\web\src\utils\fireDashboardState.test.js`

**Interfaces:**
- Produces in `mqttConfig.js`:
  - `MQTT_BROKER_URL = "wss://broker.hivemq.com:8884/mqtt"`
  - `MQTT_GROUP_ID`, `TOPICS = { telemetry, cmd, status }`
  - `THRESHOLDS = { gasWarn: 1000, gasAlarm: 1800, tempAlarm: 45 }`
- Produces in `fireDashboardState.js`:
  - `parseTelemetryPayload(rawString)` -> `{ ok, data }` (validates JSON, rejects `NaN`/corrupt payloads)
  - `appendChartPoint(history, telemetry, maxPoints = 40)` -> array of `{ time, mq2, temp }`
  - `shouldLogAlert(prevState, nextTelemetry)` -> boolean (logs only on transitions to `WARNING`, `ALARM`, `SOS`, or `SAFE` recovery — never duplicates every 2s)
  - `loadAlertHistory(storage)` / `saveAlertHistory(storage, items)` (caps at 50 entries in `localStorage`)
  - `buildCommandPayload(action)` -> JSON string for `TOPIC_CMD`

- [ ] **Step 1: Scaffold Vite + React app and install dependencies**

Run in `d:\Projects\iot\esp32_blink`:
```powershell
npm create vite@latest web -- --template react
cd web
npm install mqtt recharts lucide-react
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 2: Write failing unit tests in `web/src/utils/fireDashboardState.test.js`**

Test using Node's built-in `node:test` and `node:assert`:
1. `parseTelemetryPayload` accepts valid telemetry JSON and rejects malformed JSON or missing fields.
2. `appendChartPoint` keeps at most `maxPoints` entries.
3. `shouldLogAlert` logs when transitioning `SAFE -> ALARM` or `AUTO -> SOS`, and returns `false` on repeated `ALARM -> ALARM` updates.
4. `buildCommandPayload` formats `mode`, `mute`, `fan`, and `buzzer` commands accurately.

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test web/src/utils/fireDashboardState.test.js`
Expected: FAIL (module not implemented yet).

- [ ] **Step 4: Implement `mqttConfig.js` and `fireDashboardState.js`**

Write clean, pure helper functions matching the exact JSON schema from Task 3.

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test web/src/utils/fireDashboardState.test.js`
Expected: PASS (all tests green).

---

### Task 5: ReactJS Web Dashboard — Responsive UI Components (Phương án A)

**Files:**
- Modify: `d:\Projects\iot\esp32_blink\web\index.html` & `web\src\index.css`
- Create: `d:\Projects\iot\esp32_blink\web\src\hooks\useMqttFireSystem.js`
- Create: `d:\Projects\iot\esp32_blink\web\src\components\StatusBanner.jsx`
- Create: `d:\Projects\iot\esp32_blink\web\src\components\SensorCards.jsx`
- Create: `d:\Projects\iot\esp32_blink\web\src\components\RealtimeChart.jsx`
- Create: `d:\Projects\iot\esp32_blink\web\src\components\ControlAndLogPanel.jsx`
- Modify: `d:\Projects\iot\esp32_blink\web\src\App.jsx`

**Interfaces:**
- Consumes `mqttConfig.js`, `fireDashboardState.js`
- `useMqttFireSystem()` returns `{ connectionStatus, deviceOnline, telemetry, chartData, alertHistory, soundEnabled, setSoundEnabled, sendCommand, clearHistory }`

- [ ] **Step 1: Implement `useMqttFireSystem.js` hook**

Connect to HiveMQ WSS, subscribe to `TOPICS.telemetry` and `TOPICS.status`, handle reconnect state, record chart points & deduplicated `localStorage` alert history, and play a Web Audio API beep when entering `ALARM`/`SOS` (if `soundEnabled` is toggled on by user).

- [ ] **Step 2: Implement responsive UI components (Laptop Command Center + Mobile Portrait)**

- `StatusBanner.jsx`: Flex wrap layout (`flex-col md:flex-row`), clear color states (`AN TOÀN` emerald, `NGHI NGỜ` amber, `BÁO CHÁY` / `SOS` red pulsing, `THỦ CÔNG` sky/amber), Online/Offline badge, `Auto/Manual` switch, `Mute` button, `Hủy SOS` button, Sound toggle.
- `SensorCards.jsx`: `grid-cols-1 md:grid-cols-3 gap-4` — Gas/Smoke card with dual-threshold bar (1000 / 1800), Temp & Humidity card (handles `dhtOk: false` gracefully), Flame card.
- `RealtimeChart.jsx`: `ResponsiveContainer` with dual-line Recharts graph (Gas 0–4095 left axis, Temp °C right axis).
- `ControlAndLogPanel.jsx`: Fan & Buzzer switches (interactive in `MANUAL`, locked indicator in `AUTO`), scrollable Alert History log with clear button.

- [ ] **Step 3: Assemble `App.jsx` and configure page title/Tailwind**

Keep desktop fit within a single viewport (`max-w-7xl mx-auto p-3 sm:p-5`) with zero horizontal overflow on 360px mobile screens.

- [ ] **Step 4: Run `npm run build` and unit tests**

Run:
```powershell
cd d:\Projects\iot\esp32_blink\web
node --test src/utils/fireDashboardState.test.js
npm run build
```
Expected: Tests PASS and `vite build` succeeds with 0 errors.

---

### Task 6: Wiring Guide, README & Push to GitHub (`minduk-ng/IOT_bao_chay`)

**Files:**
- Create: `d:\Projects\iot\esp32_blink\docs\WIRING_GUIDE.md`
- Create: `d:\Projects\iot\esp32_blink\README.md`

- [ ] **Step 1: Write `docs/WIRING_GUIDE.md` and `README.md`**

Document exact 30-pin ESP32 DevKit V1 wiring table (matching `include/config.h`), Relay `COM-NO` fan wiring + 5V power note, 3 colored tactile button diagonal GND connections, Flame Sensor `DO` sensitivity tuning tip, and instructions for `secrets.h` + running PlatformIO & Web Dashboard (plus Vercel deploy guide).

- [ ] **Step 2: Re-verify ESP32 build, Web unit tests, and Web production build**

Run both verification commands cleanly after final edits.

- [ ] **Step 3: Commit cleanly and push to `https://github.com/minduk-ng/IOT_bao_chay.git`**

Run:
```powershell
cd d:\Projects\iot\esp32_blink
git status
git add .
git commit -m "feat: implement ESP32 smart fire alarm system and ReactJS MQTT dashboard"
git push -u origin main
```
Expected: Push succeeds to `origin/main` without `include/secrets.h` or `.pio/`.

---

## Self-Review Checklist (Passed)

1. **Spec coverage:** 3 sensors (MQ-2, DHT11, Flame KY-026), 2-level Auto (`WARNING`/`ALARM`), `SOS` Red button, `MUTE` White button keeping fan/LEDs active, `MANUAL` Green button (short press fan + 2s hold back to Auto), Relay Active-LOW for 2-pin fan, Active-HIGH buzzer, 3 LEDs, `WiFiMulti`, MQTT (`broker.hivemq.com`), ReactJS Phương án A responsive dashboard with real-time chart + `localStorage` alert log, GitHub integration with `secrets.h` excluded — all covered across Tasks 1–6.
2. **Consistency:** Topic names, JSON payload keys (`mq2`, `temp`, `hum`, `dhtOk`, `flame`, `mode`, `level`, `muted`, `fan`, `buzzer`, `hazard`, `reason`), and thresholds (`1000`, `1800`, `45.0`) match between Task 2/3 (`config.h` / `main.cpp`) and Task 4/5 (`mqttConfig.js` / `fireDashboardState.js`).
3. **Review Focus coverage:** All 5 failure modes (`NaN` DHT11, MQ-2 smoothing, Mute persistence, Green long-press release suppression, MQTT JSON validation/alert deduplication) have explicit tasks/tests.
