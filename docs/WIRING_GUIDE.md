# Hướng dẫn Đấu nối Phần cứng (ESP32 DevKit V1 — 30 chân)

Tài liệu này khớp 100% với cấu hình chân trong [`include/config.h`](../include/config.h), đã tinh gọn còn **1 nút nhấn Đỏ (`SOS`)**, **cảm biến lửa KY-026 bản 4 chân**, và **Module Relay 2 kênh** (mô phỏng đóng/ngắt quạt/bơm khi chưa gắn quạt thật).

---

## 1. Bảng Pinout tổng hợp

*(Vị trí tham chiếu trên ESP32 DevKit V1 30 chân khi nhìn thẳng với cổng Micro-USB hướng xuống dưới)*:

| Nhóm | Linh kiện | Chân trên linh kiện | Chân trên ESP32 | Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- | :--- |
| **Cảm biến** | **MQ-2** (Gas/Khói) | `VCC` | **`VIN (5V)`** | Bắt buộc 5V để nung cuộn sấy |
| | | `GND` | **`GND`** | Chung mass hệ thống |
| | | `AO` | **`GPIO 34 (D34)`** | Chân ADC1 (hàng trái, thứ 4 từ trên xuống) |
| | | `DO` | *Bỏ trống* | Đọc giá trị mức gas liên tục qua `AO` |
| | **DHT11** (Nhiệt/Ẩm) | `VCC` / `+` | **`3.3V`** | Hàng phải, chân thứ 2 từ dưới lên |
| | | `GND` / `-` | **`GND`** | Chung mass |
| | | `DATA` / `OUT` | **`GPIO 4 (D4)`** | Hàng phải, chân thứ 4 từ dưới lên |
| | **KY-026** (Ngọn lửa 4 chân) | `VCC` / `+` | **`3.3V`** | Cấp nguồn 3.3V |
| | | `GND` / `G` | **`GND`** | Chung mass |
| | | `DO` | **`GPIO 35 (D35)`** | Xuất `LOW` khi có lửa (hàng trái, thứ 5 từ trên xuống) |
| | | `AO` | *Bỏ trống* | Không cần dùng vì `DO` đã chỉnh ngưỡng bằng biến trở |
| **Chấp hành** | **Còi Buzzer** (Active) | `+` (Chân dài) | **`GPIO 27 (D27)`** | Kích mức `HIGH` (hàng trái, thứ 10 từ trên xuống) |
| | | `-` (Chân ngắn) | **`GND`** | Chung mass |
| | **Module Relay 2 kênh** | `VCC` | **`VIN (5V)`** | Nguồn nuôi cuộn hút Relay 5V |
| | *(Dùng kênh IN1)* | `GND` | **`GND`** | Chung mass |
| | | `IN1` | **`GPIO 26 (D26)`** | Kích `LOW` = Đóng Relay (hàng trái, thứ 9 từ trên xuống) |
| **Đèn LED** | **LED Xanh** (An toàn) | Anode (+) qua trở `220–330Ω` | **`GPIO 16 (RX2)`** | Cathode (-) nối `GND` (hàng phải, thứ 6 từ dưới lên) |
| | **LED Vàng** (Nghi ngờ / Manual) | Anode (+) qua trở `220–330Ω` | **`GPIO 17 (TX2)`** | Cathode (-) nối `GND` (hàng phải, thứ 7 từ dưới lên) |
| | **LED Đỏ** (Báo cháy / SOS) | Anode (+) qua trở `220–330Ω` | **`GPIO 25 (D25)`** | Cathode (-) nối `GND` (hàng trái, thứ 8 từ trên xuống) |
| **Nút nhấn** | **Nút Đỏ** (`SOS`) | 1 chân bất kỳ | **`GPIO 18 (D18)`** | Hàng phải, chân thứ 7 từ trên xuống (`INPUT_PULLUP`) |
| | *(Nút nhả 4 chân)* | Chân chéo góc còn lại | **`GND`** | Chung mass |

---

## 2. Hướng dẫn Cắm dây từng bước lên Breadboard MB-102

1. **Chia 2 đường nguồn trên Breadboard:**
   - Cắm ESP32 bắc ngang rãnh giữa của Breadboard MB-102.
   - Nối **`VIN`** của ESP32 ra dải nguồn **đỏ (+)** bên trái breadboard (đường **5V** cho MQ-2 và Relay).
   - Nối **`3.3V`** của ESP32 ra dải nguồn **đỏ (+)** bên phải breadboard (đường **3.3V** cho DHT11 và KY-026).
   - Nối **`GND`** của ESP32 ra dải **xanh (-)** ở cả hai bên (nếu dùng 2 bên thì nối 1 sợi dây đen nối thông dải `(-)` trái và `(-)` phải với nhau!).
2. **Cắm 3 Cảm biến:**
   - **MQ-2:** `VCC` $\rightarrow$ dải `+5V`, `GND` $\rightarrow$ dải `-`, `AO` $\rightarrow$ `D34` (`DO` để trống).
   - **DHT11 (3 chân):** `+` $\rightarrow$ dải `+3.3V`, `-` $\rightarrow$ dải `-`, `OUT` $\rightarrow$ `D4`.
   - **Cảm biến lửa 4 chân (KY-026):** `VCC` $\rightarrow$ dải `+3.3V`, `GND` $\rightarrow$ dải `-`, `DO` $\rightarrow$ `D35`, chân `AO` để trống.
3. **Cắm Còi & Relay:**
   - **Còi (Active Buzzer):** chân `+` (dài) $\rightarrow$ `D27`, chân `-` (ngắn) $\rightarrow$ dải `-`.
   - **Module Relay 2 kênh:** `VCC` $\rightarrow$ dải `+5V`, `GND` $\rightarrow$ dải `-`, `IN1` $\rightarrow$ `D26`. *(Khi chưa có quạt mini, cứ để trống 3 cổng vít `NO/COM/NC`; lúc báo cháy/bật tay, Relay vẫn đóng tiếng "tách" và sáng đèn báo kênh 1 rất trực quan).*
4. **Cắm 3 Đèn LED (5mm):**
   - Với mỗi đèn (Xanh, Vàng, Đỏ): chân ngắn (âm `-`) cắm vào dải `-`; chân dài (dương `+`) nối qua **1 điện trở 220Ω–330Ω** rồi nối vào `RX2` (Xanh), `TX2` (Vàng), `D25` (Đỏ).
5. **Cắm Nút nhấn Đỏ (`SOS`):**
   - Cắm nút 4 chân bắc qua rãnh giữa breadboard (hoặc chọn **2 chân chéo góc nhau**).
   - Một chân nối vào `D18`, chân chéo góc còn lại nối vào dải `-` (`GND`). Không cần điện trở ngoài.

---

## 3. Chỉnh độ nhạy Cảm biến lửa KY-026 trước khi Demo

1. Cấp điện cho ESP32 qua cáp USB.
2. Dưới ánh sáng phòng bình thường, dùng tua-vít nhỏ vặn **biến trở màu xanh** trên module KY-026 cho đến khi đèn LED tín hiệu `DO` **vừa tắt**.
3. Bật hộp quẹt lửa cách mắt thu đen khoảng **20–40 cm**: đèn `DO` trên module phải sáng lên ngay lập tức (GPIO 35 đọc được mức `LOW`).
