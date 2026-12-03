#pragma once

#include "secrets.h"

// ============================================================================
// CẤU HÌNH PHẦN CỨNG - ESP32 DevKit V1 (30 chân)
// ============================================================================

// Cảm biến
#define MQ2_PIN         34    // Analog AO của MQ-2 (ADC1_CH6 - không xung đột Wi-Fi)
#define DHT_PIN         4     // DATA của DHT11
#define DHT_TYPE        11    // DHT11
#define FLAME_DO_PIN    35    // Chân số DO của cảm biến lửa KY-026 (LOW = có lửa)
#define FLAME_ACTIVE    LOW

// Cơ cấu chấp hành
#define RELAY_FAN_PIN   26    // Kênh Relay điều khiển Quạt mini 5V (Active-LOW)
#define RELAY_ON        LOW
#define RELAY_OFF       HIGH

#define BUZZER_PIN      27    // Active Buzzer (Active-HIGH)
#define BUZZER_ON       HIGH
#define BUZZER_OFF      LOW

// 3 Đèn LED hiển thị trạng thái (mắc qua điện trở 220-330 Ohm về GND)
#define LED_GREEN_PIN   16    // Xanh: An toàn (AUTO)
#define LED_YELLOW_PIN  17    // Vàng: Nghi ngờ (nháy chậm) hoặc Thủ công (sáng đều)
#define LED_RED_PIN     25    // Đỏ: Báo cháy / SOS (nháy nhanh)
#define LED_ONBOARD_PIN 2     // LED xanh có sẵn trên bo ESP32 (phản chiếu trạng thái Wi-Fi/Alarm)

// 3 Nút nhấn nhả 4 chân (dùng INPUT_PULLUP nội bộ, nối 2 chân chéo góc về GND)
#define BTN_RED_SOS_PIN     18  // Nút Đỏ: Bật/tắt Báo cháy khẩn cấp (SOS)
#define BTN_WHITE_MUTE_PIN  19  // Nút Trắng: Tắt còi khẩn cấp (MUTE)
#define BTN_GREEN_FAN_PIN   21  // Nút Xanh: Bấm ngắn bật/tắt quạt (Manual); giữ 2s về Auto

// ============================================================================
// NGƯỠNG CẢNH BÁO & THỜI GIAN (Non-blocking millis)
// ============================================================================
#define GAS_WARN_THRESHOLD      1000   // Mức 1 (Nghi ngờ): Gas/khói nhẹ
#define GAS_ALARM_THRESHOLD     1800   // Mức 2 (Báo cháy): Gas/khói dày
#define TEMP_THRESHOLD          45.0f  // Ngưỡng nhiệt độ cao (°C)

#define MQ2_SAMPLE_INTERVAL_MS  300UL  // Lấy mẫu ADC MQ-2 mỗi 300ms
#define SENSOR_EVAL_INTERVAL_MS 1000UL // Đọc DHT11 + Flame + đánh giá mỗi 1s
#define TELEMETRY_INTERVAL_MS   2000UL // Gửi dữ liệu MQTT định kỳ mỗi 2s
#define BTN_DEBOUNCE_MS         50UL   // Chống rung nút nhấn
#define BTN_LONG_PRESS_MS       2000UL // Giữ nút Xanh 2 giây để quay về AUTO
#define MQTT_RECONNECT_MS       5000UL // Chu kỳ thử kết nối lại MQTT khi mất mạng

// ============================================================================
// CẤU HÌNH MQTT BROKER
// ============================================================================
#define MQTT_BROKER     "broker.hivemq.com"
#define MQTT_PORT       1883

#define TOPIC_TELEMETRY "iot_baochay/" MQTT_GROUP_ID "/telemetry"
#define TOPIC_CMD       "iot_baochay/" MQTT_GROUP_ID "/cmd"
#define TOPIC_STATUS    "iot_baochay/" MQTT_GROUP_ID "/status"
