# Hướng dẫn Đấu nối Phần cứng (ESP32 DevKit V1 — 30 chân)

Tài liệu này khớp 100% với cấu hình chân trong [`include/config.h`](../include/config.h).

---

## 1. Bảng Pinout tổng hợp

| Nhóm | Linh kiện | Chân trên linh kiện | Chân trên ESP32 | Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- | :--- |
| **Cảm biến** | **MQ-2** (Gas/Khói) | `VCC` | `VIN (5V)` | Bắt buộc 5V để nung cuộn sấy |
| | | `GND` | `GND` | Chung mass hệ thống |
| | | `AO` | **`GPIO 34 (D34)`** | Chân ADC1 (không xung đột Wi-Fi) |
| | **DHT11** (Nhiệt/Ẩm) | `VCC` / `+` | `3.3V` | Khuyên dùng 3.3V cho an toàn mức logic |
| | | `GND` / `-` | `GND` | Chung mass |
| | | `DATA` / `OUT` | **`GPIO 4 (D4)`** | Tín hiệu 1-Wire |
| | **KY-026** (Ngọn lửa) | `VCC` | `3.3V` | Tương thích cả bản 3 chân và 4 chân |
| | | `GND` | `GND` | Chung mass |
| | | `DO` | **`GPIO 35 (D35)`** | Xuất `LOW` khi có lửa (chỉnh biến trở xanh trên mạch) |
| **Chấp hành** | **Còi Buzzer** (Active) | `+` (Chân dài) | **`GPIO 27 (D27)`** | Kích mức `HIGH` |
| | | `-` (Chân ngắn) | `GND` | Chung mass |
| | **Module Relay 2 kênh** | `VCC` | `VIN (5V)` | Nguồn nuôi cuộn hút Relay 5V |
| | *(Dùng kênh IN1)* | `GND` | `GND` | Chung mass |
| | | `IN1` | **`GPIO 26 (D26)`** | Kích mức `LOW` = Đóng Relay (Bật Quạt) |
| **Đèn LED** | **LED Xanh** (An toàn) | Anode (+) qua trở `220–330Ω` | **`GPIO 16 (RX2)`** | Cathode (-) nối `GND` |
| | **LED Vàng** (Nghi ngờ / Manual) | Anode (+) qua trở `220–330Ω` | **`GPIO 17 (TX2)`** | Cathode (-) nối `GND` |
| | **LED Đỏ** (Báo cháy / SOS) | Anode (+) qua trở `220–330Ω` | **`GPIO 25 (D25)`** | Cathode (-) nối `GND` |
| **Nút nhấn** | **Nút Đỏ** (`SOS`) | 1 chân bất kỳ | **`GPIO 18 (D18)`** | Chân chéo góc còn lại nối **`GND`** (`INPUT_PULLUP`) |
| | **Nút Trắng** (`MUTE`) | 1 chân bất kỳ | **`GPIO 19 (D19)`** | Chân chéo góc còn lại nối **`GND`** (`INPUT_PULLUP`) |
| | **Nút Xanh** (`FAN / 2s AUTO`) | 1 chân bất kỳ | **`GPIO 21 (D21)`** | Chân chéo góc còn lại nối **`GND`** (`INPUT_PULLUP`) |

---

## 2. Lưu ý Đấu nối Quan trọng (Tránh lỗi khi Demo)

### A. Cách đấu Quạt gió mini 2 pin qua Module Relay 5V
> **TUYỆT ĐỐI KHÔNG** cắm thẳng dây quạt 2 pin vào chân GPIO của ESP32!

Đấu nối tiếp theo kiểu công tắc qua cổng đầu ra của Kênh 1 Relay:
1. Dây **âm (-)** của Quạt (thường là dây đen) $\rightarrow$ Nối vào **`GND`** của nguồn 5V.
2. Dây **dương (+)** của Quạt (thường là dây đỏ) $\rightarrow$ Bắt vít vào cổng **`NO`** (Normally Open) trên Relay.
3. Cổng **`COM`** trên Relay $\rightarrow$ Nối vào đường **dương (+5V)** (từ chân `VIN` hoặc sạc dự phòng 5V riêng).

> **Mẹo nguồn ổn định:** Khi chạy cùng lúc Wi-Fi + cuộn sấy MQ-2 (~150mA) + Relay + Quạt mini, một số cổng USB laptop cũ có thể bị sụt áp khiến ESP32 tự reset. Nếu gặp hiện tượng này, hãy cấp nguồn 5V ngoài (sạc dự phòng / adapter 5V) cho nhánh nguồn quạt & Relay (nhớ nối chung `GND` với ESP32!).

### B. Cách cắm Nút nhấn nhả 4 chân (Tactile Switch)
- Cắm nút bắc ngang qua rãnh giữa của Breadboard MB-102 (hoặc chọn **2 chân chéo góc nhau**).
- Một chân nối thẳng về thanh **`GND`**, chân đối diện cắm vào `D18` (Đỏ), `D19` (Trắng) hoặc `D21` (Xanh).
- Không cần điện trở ngoài vì firmware đã bật điện trở kéo lên nội bộ `INPUT_PULLUP`.

### C. Chỉnh độ nhạy Cảm biến lửa KY-026
1. Cấp điện cho mạch và quan sát đèn LED báo tín hiệu `DO` trên module KY-026.
2. Trong ánh sáng phòng bình thường, vặn biến trở màu xanh trên module sao cho đèn `DO` **vừa tắt**.
3. Bật hộp quẹt lửa cách cảm biến khoảng **20–40 cm**: đèn `DO` trên KY-026 phải sáng lên ngay lập tức (GPIO 35 đọc được mức `LOW`).
