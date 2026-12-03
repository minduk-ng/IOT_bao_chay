# Hệ thống Báo cháy & Cảnh báo Rò rỉ Khí gas Thông minh (IoT — ESP32 + ReactJS)

Đồ án cuối kỳ môn **Internet of Things (IoT)** — Đại học Thăng Long.  
Hệ thống giám sát cháy nổ đa cảm biến (**Khói/Gas – Nhiệt độ – Ngọn lửa**) theo kiến trúc **Sensor to Cloud**, kết hợp điều khiển tại chỗ bằng **3 nút bấm vật lý** và **Web Dashboard ReactJS** theo thời gian thực qua giao thức **MQTT**.

---

## 1. Tính năng nổi bật

* **Phát hiện cháy 3 lớp & Lọc nhiễu thông minh:**
  * **MQ-2 (Analog):** Phát hiện khí gas và khói, làm mượt bằng bộ lọc trung bình trượt (`MovingAverage` 6 mẫu).
  * **DHT11 (Digital):** Đo nhiệt độ & độ ẩm môi trường, có cơ chế Fail-safe khi cảm biến trả về `NaN`.
  * **KY-026 (Flame Sensor):** Phát hiện tia lửa hồng ngoại trực tiếp (760–1100 nm) ngay cả khi không có khí gas.
* **Chế độ `AUTO` phân tầng 2 mức độ:**
  * **Mức 1 (`NGHI NGỜ`):** Khí gas nhẹ hoặc chỉ nhiệt độ tăng $\rightarrow$ Tự động bật **Quạt hút thông gió** sớm + **LED Vàng** nháy chậm + cảnh báo trên Web.
  * **Mức 2 (`BÁO CHÁY`):** Phát hiện ngọn lửa, hoặc nồng độ gas/khói vượt ngưỡng cao, hoặc từ 2 cảm biến cùng vượt ngưỡng $\rightarrow$ **Còi hú + LED Đỏ nháy nhanh + Quạt chạy** + cảnh báo nổi bật trên Web.
* **3 Nút nhấn vật lý tại chỗ (không cần mở điện thoại khi khẩn cấp):**
  * **Nút Đỏ (`SOS`):** Bật/tắt chế độ **Báo cháy khẩn cấp** ngay lập tức dù ở bất kỳ trạng thái nào.
  * **Nút Trắng (`MUTE`):** Tắt Còi ngay để giảm tiếng ồn trong khi xử lý, **vẫn giữ Quạt và Đèn Đỏ hoạt động** đến khi hết nguy hiểm.
  * **Nút Xanh (`FAN`):** Bấm ngắn để bật/tắt Quạt thủ công (tự động chuyển sang `MANUAL`); **bấm giữ 2 giây** để quay lại `AUTO`.
* **Web Dashboard ReactJS (Responsive: Laptop & Điện thoại):**
  * Giao diện 1 màn hình Command Center tối ưu cho cả màn chiếu bảo vệ và điện thoại.
  * Biểu đồ thời gian thực (Gas & Nhiệt độ), chuyển đổi `Auto ↔ Manual`, điều khiển Quạt/Còi từ xa, nút `Mute`, âm thanh cảnh báo trình duyệt (Web Audio) và lưu nhật ký sự cố trong `localStorage`.
* **Vận hành bền bỉ:** Đa mạng Wi-Fi dự phòng (`WiFiMulti`), tự động `reconnect()` MQTT, phát hiện thiết bị `Online / Offline` qua MQTT LWT, vòng lặp `millis()` không dùng `delay()` chặn.

---

## 2. Kiến trúc hệ thống

```text
[MQ-2 + DHT11 + KY-026] + [3 Nút: Đỏ SOS / Trắng MUTE / Xanh FAN]
               │
               ▼
       [ESP32 DevKit V1] ──► [Còi Buzzer, Quạt 5V qua Relay, 3 LED]
               │
               ▼ (Wi-Fi 2.4GHz + MQTT TCP :1883)
  [MQTT Broker: broker.hivemq.com]
               ▲
               │ (MQTT over WebSocket WSS :8884)
               ▼
[ReactJS Web Dashboard (Responsive: Mobile & Laptop)]
```

---

## 3. Sơ đồ đấu nối nhanh

Xem hướng dẫn chi tiết từng chân và lưu ý an toàn điện tại **[docs/WIRING_GUIDE.md](docs/WIRING_GUIDE.md)**.

| Thành phần | Chân ESP32 | Thành phần | Chân ESP32 |
| :--- | :--- | :--- | :--- |
| MQ-2 (`AO`) | `GPIO 34` | LED Xanh (`AUTO/SAFE`) | `GPIO 16` |
| DHT11 (`DATA`) | `GPIO 4` | LED Vàng (`WARN/MANUAL`) | `GPIO 17` |
| Flame KY-026 (`DO`) | `GPIO 35` | LED Đỏ (`ALARM/SOS`) | `GPIO 25` |
| Relay Quạt (`IN1`, Active-LOW) | `GPIO 26` | Nút Đỏ (`SOS`) | `GPIO 18` |
| Active Buzzer (`+`, Active-HIGH) | `GPIO 27` | Nút Trắng (`MUTE`) | `GPIO 19` |
| | | Nút Xanh (`FAN / giữ 2s AUTO`) | `GPIO 21` |

---

## 4. Hướng dẫn Cài đặt & Chạy dự án

### A. Firmware ESP32 (PlatformIO)
1. Sao chép file mẫu `include/secrets.example.h` thành `include/secrets.h`:
   ```bash
   cp include/secrets.example.h include/secrets.h
   ```
2. Mở `include/secrets.h`, điền tên/mật khẩu Wi-Fi **2.4 GHz** (nên điền cả Wi-Fi nhà và Hotspot 4G điện thoại làm dự phòng) và giữ nguyên hoặc đổi `MQTT_GROUP_ID` theo nhóm của bạn.
3. Biên dịch và nạp code xuống ESP32 (tốc độ nạp đã cố định `115200` trong `platformio.ini` để chống nhiễu Serial):
   ```bash
   pio run --target upload
   pio device monitor -b 115200
   ```

### B. Web Dashboard (ReactJS + Vite)
1. Đảm bảo `MQTT_GROUP_ID` trong `web/src/config/mqttConfig.js` trùng khớp với `include/secrets.h`.
2. Cài đặt và chạy môi trường phát triển:
   ```bash
   cd web
   npm install
   npm run dev
   ```
3. Chạy kiểm thử tự động & build bản production:
   ```bash
   node --test src/utils/fireDashboardState.test.js
   npm run lint
   npm run build
   ```
4. **Deploy lên Vercel (Khuyên dùng khi bảo vệ):** Import repo GitHub này vào Vercel, chọn **Root Directory** là `web`, Build Command `npm run build`, Output Directory `dist` để có link HTTPS mở trực tiếp trên điện thoại và laptop.

---

## 5. Quy ước Giao thức MQTT

- **Telemetry (`iot_baochay/<GROUP_ID>/telemetry`):**
  ```json
  {
    "mq2": 420,
    "temp": 29.5,
    "hum": 68.0,
    "dhtOk": true,
    "flame": false,
    "mode": "AUTO",
    "level": "SAFE",
    "muted": false,
    "fan": false,
    "buzzer": false,
    "hazard": false,
    "reason": "NONE"
  }
  ```
- **Command (`iot_baochay/<GROUP_ID>/cmd`):** `{"mode":"AUTO"|"MANUAL"|"SOS"}`, `{"mute":true}`, `{"fan":true|false}`, `{"buzzer":true|false}`
- **Status LWT (`iot_baochay/<GROUP_ID>/status`):** `"online"` / `"offline"`

---

## 6. Cấu trúc thư mục dự án

```text
├── docs/
│   ├── WIRING_GUIDE.md                   # Hướng dẫn đấu nối phần cứng chi tiết
│   └── superpowers/                      # Tài liệu thiết kế & kế hoạch triển khai
├── include/
│   ├── config.h                          # Pinout, ngưỡng cảnh báo, cấu hình MQTT
│   ├── fire_logic.h                      # Giao diện máy trạng thái & bộ lọc nhiễu
│   ├── secrets.example.h                 # Mẫu cấu hình Wi-Fi (được commit)
│   └── secrets.h                         # Mật khẩu Wi-Fi thật (nằm trong .gitignore)
├── src/
│   ├── fire_logic.cpp                    # Xử lý logic 2 mức Auto, SOS, Mute, Manual
│   └── main.cpp                          # Vòng lặp non-blocking, WiFiMulti, MQTT
├── web/                                  # Ứng dụng ReactJS + Tailwind + Recharts
│   └── src/
│       ├── components/                   # StatusBanner, SensorCards, RealtimeChart...
│       ├── hooks/useMqttFireSystem.js    # Kết nối MQTT WSS & quản lý trạng thái
│       └── utils/fireDashboardState.js   # Parser JSON, nhật ký & unit test
├── platformio.ini                        # Cấu hình thư viện & nạp ESP32
└── README.md
```
