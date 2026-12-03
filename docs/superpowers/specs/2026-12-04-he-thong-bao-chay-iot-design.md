# Thiết kế Hệ thống Báo cháy Thông minh IoT (ESP32 + ReactJS + MQTT)

**Ngày thiết kế:** 2026-12-04  
**Mục đích:** Đồ án cuối kỳ môn Internet of Things (Nhóm 03 sinh viên — ĐH Thăng Long)  
**Tài liệu đối chiếu:** `d:\ThangLongU\IOT\YEU_CAU_KIEM_TRA_CUOI_KY_IOT.docx`, `d:\ThangLongU\IOT\MY_COMPONENTS.md`, `d:\Projects\iot\esp32_blink\src\bao_chay.cpp.bak`

---

## 1. Mục đích và Bối cảnh (Intent & Why)

Nhóm cần hoàn thiện một sản phẩm báo cháy và cảnh báo rò rỉ khí gas thông minh từ mã nguồn thử nghiệm ban đầu (`bao_chay.cpp.bak`), đáp ứng đầy đủ các tiêu chí kỹ thuật và trình diễn của đồ án cuối kỳ môn IoT trước hạn nộp rất gấp (06/12/2026 – 08/12/2026).

Hệ thống giải quyết bài toán phát hiện cháy nổ sớm theo 3 yếu tố (**Khói/Khí gas – Nhiệt độ – Ngọn lửa trực tiếp**) với **2 cấp độ cảnh báo tự động** (Nghi ngờ vs Cháy thực sự), tự động kích hoạt quạt hút khói và còi hú, đồng thời cho phép người dùng giám sát biểu đồ thời gian thực và nhận cảnh báo trực quan qua Web Dashboard (responsive trên cả laptop lẫn điện thoại), và can thiệp thủ công linh hoạt bằng cả Web lẫn 3 nút nhấn vật lý.

---

## 2. Mục tiêu, Ngoài phạm vi và Điều cần tránh

### 2.1. Mục tiêu (Goals)
1. **Phát hiện cháy 3 lớp & phân tầng 2 mức:** Kết hợp MQ-2 (gas/khói), DHT11 (nhiệt độ/độ ẩm) và module Flame Sensor KY-026 (ngọn lửa trực tiếp), có lọc nhiễu trung bình để hạn chế báo động giả.
2. **Phản ứng tại chỗ theo mức độ & an toàn điện:**
   - **Mức 1 (Nghi ngờ):** Bật quạt hút thông gió sớm + LED Vàng cảnh báo.
   - **Mức 2 (Cháy thực sự):** Kích hoạt còi hú + LED Đỏ nhấp nháy + Quạt hút khói qua Relay 5V.
3. **Nút Mute & Chế độ Auto / Manual rõ ràng:**
   - **Mute (Nút Trắng / Web):** Tắt còi ngay lập tức để giảm tiếng ồn khi đang xử lý hoặc tránh báo trễ, **nhưng giữ nguyên Quạt và Đèn hoạt động** cho đến khi môi trường về an toàn.
   - **Auto / Manual (Nút Đỏ / Web):** Cho phép người dùng chủ động chuyển sang chế độ thủ công để tự tay bật/tắt Quạt và Còi (khi báo giả hoặc cần thông gió chủ động) bất kể cảm biến đo được gì.
4. **Kết nối Cloud & Giao diện Responsive:**
   - ESP32 kết nối Wi-Fi đa mạng dự phòng (`WiFiMulti`) + MQTT tự `reconnect()`, không dùng `delay()` chặn vòng lặp.
   - Web Dashboard bằng **ReactJS** (Phương án A — 1 màn hình Command Center), hiển thị **responsive** tốt trên cả màn hình điện thoại và laptop trình chiếu, đóng vai trò trung tâm hiển thị trực quan cả biểu đồ thời gian thực, cảnh báo nổi bật (kèm tùy chọn âm thanh cảnh báo trên trình duyệt) và nhật ký sự cố.
5. **Sẵn sàng bảo vệ & nộp hồ sơ:** Dễ cấu hình để demo trực tiếp 5–7 phút (test xịt gas nhẹ -> Mức 1/Mức 2, bật lửa -> Flame Sensor) và đầy đủ cấu phần code/sơ đồ phục vụ viết quyển báo cáo 20–30 trang.

### 2.2. Ngoài phạm vi (Non-goals)
- Không phát triển ứng dụng di động native bằng Android Studio.
- Không tự dựng backend server hay cơ sở dữ liệu (Database) riêng; nhật ký cảnh báo lưu cục bộ trên trình duyệt (`localStorage`).
- Không đưa cảm biến vật cản hồng ngoại `MH-Sensor-Series Flying-Fish (FC-51)` vào chuỗi phát hiện cháy (tránh kích nhầm do vật cản/tay người).
- Không triển khai cảnh báo qua Telegram Bot (bỏ để tiết kiệm thời gian setup, tránh tin nhắn text rời rạc rối mắt, đồng thời giúp firmware ESP32 nhẹ hơn, không bị trễ do kết nối HTTPS/TLS; có thể ghi vào phần Hướng phát triển tương lai trong báo cáo).

### 2.3. Điều cần tránh (Anti-goals)
- **Không** cắm trực tiếp quạt gió mini 2 pin vào chân GPIO của ESP32 (gây sụt áp, cháy chân vi điều khiển).
- **Không** dùng `delay()` dài trong `loop()` làm đơ nút bấm hoặc rớt kết nối MQTT.
- **Không** thiết kế giao diện nhiều tab rườm rà khiến khó quan sát cùng lúc trên màn hình trình chiếu 5–7 phút hoặc khó bấm trên điện thoại.

---

## 3. Ràng buộc (Constraints)

- **Thời gian:** Thời hạn nộp bản điện tử rất gấp (06/12 – 08/12/2026).
- **Phần cứng sẵn có & Bổ sung:**
  - Sẵn có: ESP32 DevKit V1 (30 chân), Breadboard MB-102, MQ-2, DHT11, Buzzer, Module Relay 2 kênh 5V, 3 LED 5mm (Xanh, Vàng, Đỏ) + điện trở, **3 nút nhấn nhả 4 chân có nắp chụp (Xanh, Đỏ, Trắng)**, dây cắm jumper, Quạt gió mini 2 pin (đang đặt về).
  - Bổ sung duy nhất: **1x Module Cảm biến lửa hồng ngoại (Flame Sensor KY-026, 3 hoặc 4 chân)**.
  - Lưu ý nguồn: Nếu cổng USB laptop không đủ tải khi ESP32 bật Wi-Fi + cuộn sấy MQ-2 + Relay + Quạt chạy cùng lúc, cần cấp nguồn 5V ổn định (sạc dự phòng/adapter 5V) cho nhánh tải công suất.
- **Mạng & Bộ nhớ Flash:** ESP32 chỉ kết nối Wi-Fi **2.4 GHz**. Vì bỏ Telegram TLS, bộ nhớ Flash và RAM trống rất dồi dào, ưu tiên giải pháp `WiFiMulti` gọn nhẹ để lên bục bảo vệ tự bắt sóng ngay.

---

## 4. Kiến trúc & Các quyết định thiết kế đã chốt

### 4.1. Kiến trúc tổng thể (Sensor to Cloud)
```text
[Cảm biến: MQ-2, DHT11, Flame] + [3 Nút nhấn: Xanh, Đỏ, Trắng]
               │
               ▼
       [ESP32 DevKit V1] ──► [Cơ cấu chấp hành: Còi, Relay Quạt 5V, 3 LED]
          │
          ▼ (Wi-Fi 2.4GHz + MQTT TCP 1883)
  [MQTT Broker: broker.hivemq.com]
          ▲
          │ (MQTT over WebSocket WSS 8884)
          ▼
[ReactJS Web Dashboard (Responsive: Mobile & Laptop)]
```

### 4.2. Máy trạng thái & Logic vận hành (State Machine)

#### A. Chế độ `AUTO` (Mặc định) — Phân tầng 2 mức cảnh báo
*(Ngưỡng MQ-2 mức 1/2 được thiết kế để đảm bảo kịch bản demo xịt gas bật lửa vẫn kích hoạt được Mức 2, đồng thời hỗ trợ kết hợp đa cảm biến)*:
- **Mức 0 — `AN TOÀN` (`SAFE`):**
  - Điều kiện: Gas/Khói dưới ngưỡng thấp, Nhiệt độ dưới ngưỡng, không có Lửa.
  - Hành động: **LED Xanh sáng**, LED Vàng/Đỏ tắt, **Còi tắt**, **Quạt tắt**. Tự động xóa trạng thái `MUTED` nếu trước đó từng Mute.
- **Mức 1 — `NGHI NGỜ` (`WARNING`):**
  - Điều kiện: MQ-2 ở ngưỡng rò rỉ nhẹ (mặc định đề xuất `1000 – 1799`) **HOẶC** chỉ có Nhiệt độ vượt ngưỡng (`>= 45°C`) mà chưa có lửa/gas nặng.
  - Hành động: **LED Vàng sáng/nháy chậm**, **Bật Quạt hút** để tản khí gas/làm mát sớm, **Còi tắt** (chỉ báo sớm không gây ồn). Web hiện Banner Vàng `"NGHI NGỜ: Phát hiện khí gas nhẹ / nhiệt độ tăng"` và ghi nhật ký.
- **Mức 2 — `BÁO CHÁY` (`ALARM`):**
  - Điều kiện: **Phát hiện Ngọn Lửa** (Flame Sensor) **HOẶC** **MQ-2 vượt ngưỡng cao** (`>= 1800` — khi xịt gas mạnh hoặc khói dày) **HOẶC** **từ 2 cảm biến cùng vượt ngưỡng** (ví dụ Gas nhẹ + Nhiệt độ cao).
  - Hành động: **LED Đỏ nháy nhanh**, **Còi hú**, **Quạt bật**. Web hiện Banner Đỏ `"CẢNH BÁO CHÁY!"` kèm nguyên nhân cụ thể, thông báo nổi bật và ghi nhận sự kiện vào nhật ký.
- **Trạng thái phụ `MUTED` (trong `AUTO` hoặc `SOS`):**
  - Khi đang ở Mức 2 (`ALARM`) hoặc đang kích hoạt `SOS` mà bấm **Nút Trắng (`MUTE`)** hoặc nút **Mute trên Web**: **Tắt Còi ngay lập tức**, nhưng **vẫn giữ Quạt chạy và LED Đỏ tiếp tục nháy** (cộng thêm hiển thị trạng thái đã Mute trên Web) cho đến khi môi trường giảm về Mức 0 (`AN TOÀN`) hoặc người dùng hủy `SOS`. Nếu trong lúc Mute mà chuyển sang `MANUAL` thì thoát trạng thái Auto-Mute sang điều khiển tay.

#### B. Trạng thái `SOS` (Báo cháy khẩn cấp tại chỗ)
- **Cách kích hoạt:** Bấm **Nút Đỏ (`SOS`)** trên hộp mạch (hoạt động ngay lập tức ở cả `AUTO` lẫn `MANUAL`). Dùng khi phát hiện cháy trực tiếp bằng mắt trước khi khói/nhiệt kịp lan tới cảm biến, hoặc dùng để test báo cháy khẩn cấp khi bảo vệ.
- **Hành vi khi ở `SOS`:** Kích hoạt đồng loạt **Còi hú + LED Đỏ nháy nhanh + Quạt hút bật** + Web hiện Banner Đỏ `"BÁO CHÁY KHẨN CẤP (SOS)"` + ghi nhật ký khẩn cấp.
- **Cách tắt `SOS`:** Bấm **Nút Trắng (`MUTE`)** để ngắt còi tạm thời (quạt vẫn quay); bấm **Nút Đỏ (`SOS`)** thêm một lần nữa (hoặc bấm nút **Hủy SOS / Về Auto** trên Web) để kết thúc báo khẩn cấp và quay về `AUTO`.

#### C. Chế độ `MANUAL` (Điều khiển thủ công)
- **Cách kích hoạt:** Bấm nút gạt **Auto / Manual** trên Web Dashboard, **hoặc** bấm ngắn **Nút Xanh (`FAN`)** trên mạch (bấm nút Xanh khi đang ở `AUTO` sẽ tự động chuyển sang `MANUAL` và bật/tắt quạt luôn để thao tác 1 bước).
- **Hành vi khi ở `MANUAL`:**
  - Hệ thống **ngừng tự động kích Còi và ngừng tự đóng/ngắt Quạt theo cảm biến** (trừ trường hợp người dùng tự bấm Nút Đỏ `SOS`).
  - **LED Vàng sáng đều** báo hiệu đang ở chế độ Thủ công (nếu cảm biến thực tế vẫn đang phát hiện nguy hiểm, **LED Đỏ nháy kèm hoặc Web hiện badge cảnh báo phụ** nhưng còi và quạt vẫn hoàn toàn tuân theo lệnh người dùng).
  - Người dùng toàn quyền **Bật/Tắt Quạt** (Nút Xanh trên mạch hoặc công tắc trên Web) và **Bật/Tắt Còi** (nút trên Web, hoặc bấm Nút Trắng để tắt nhanh còi).
  - **Cách quay về `AUTO`:** Gạt về **Auto** trên Web Dashboard, **hoặc** **bấm giữ Nút Xanh 2 giây** ngay trên hộp mạch; hệ thống lập tức áp dụng lại logic tự động theo chỉ số cảm biến hiện tại.

### 4.3. Phân công 3 Nút nhấn nhả 4 chân (Đỏ – Trắng – Xanh)
Tất cả dùng chế độ `INPUT_PULLUP` nội bộ trên chân GPIO thường của ESP32 (cắm 2 chân chéo góc giữa GPIO và `GND`, có lọc chống rung debounce phần mềm):
1. **Nút Đỏ (`SOS` — Báo cháy khẩn cấp):** Bấm để bật/tắt trạng thái Báo cháy khẩn cấp `SOS` (luôn ưu tiên cao nhất ở mọi chế độ).
2. **Nút Trắng (`MUTE` — Tắt còi khẩn cấp):** Tắt Còi ngay lập tức (khi đang báo cháy hoặc `SOS` thì vẫn giữ Quạt & Đèn Đỏ chạy; khi đang ở `MANUAL` thì tắt Còi nếu Còi đang bật).
3. **Nút Xanh (`FAN` — Quạt & Quay về Auto):** Bấm ngắn để đảo trạng thái Bật/Tắt Quạt thủ công (nếu đang ở `AUTO` sẽ tự chuyển sang `MANUAL` luôn); **bấm giữ 2 giây** để thoát `MANUAL` quay về chế độ `AUTO` ngay tại chỗ.

### 4.4. Giao diện Web Dashboard ReactJS (Phương án A — Responsive)
Thiết kế dạng **1 màn hình Command Center** sử dụng ReactJS, tự động co giãn mượt mà trên cả **Laptop trình chiếu** (grid ngang) và **Điện thoại** (xếp dọc thân thiện ngón tay bấm):
1. **Thanh trạng thái trên cùng (Header Banner):**
   - Hiển thị trạng thái hiện tại (`AN TOÀN` / `NGHI NGỜ` / `BÁO CHÁY` / `KHẨN CẤP SOS` / `THỦ CÔNG (MANUAL)`) + trạng thái kết nối ESP32 (`Online` / `Offline` qua MQTT).
   - Nút gạt **Auto / Manual** (hoặc nút **Hủy SOS** khi đang `SOS`) và nút **Tắt còi khẩn cấp (Mute)**.
2. **Lưới 3 thẻ chỉ số thời gian thực (3 cột trên Laptop / 1 cột trên Điện thoại):**
   - **Khí Gas / Khói (MQ-2):** Giá trị analog hiện tại (0–4095) kèm mốc ngưỡng Mức 1 & Mức 2.
   - **Nhiệt độ & Độ ẩm (DHT11):** Giá trị °C và %.
   - **Cảm biến Lửa (Flame):** `Không có lửa` / `PHÁT HIỆN LỬA`.
3. **Khu vực Biểu đồ & Điều khiển (2 cột trên Laptop / xếp dọc trên Điện thoại):**
   - **Biểu đồ thời gian thực:** Đường biến thiên Khí Gas và Nhiệt độ theo thời gian (~30–60 điểm gần nhất).
   - **Cụm điều khiển Thiết bị & Nhật ký cảnh báo:**
     - Công tắc **Quạt hút khói** và **Còi báo động** (được mở khóa để bấm khi ở `MANUAL`, hiển thị trạng thái tự động khi ở `AUTO`).
     - Danh sách **Nhật ký cảnh báo gần nhất** (thời gian, mức độ, nguyên nhân), lưu bền vững trong `localStorage`.

### 4.5. Các quyết định kỹ thuật mặc định của người thiết kế (Designer / Builder Calls)
*Những chi tiết dưới đây đã được chốt dựa trên phần cứng và mã nguồn hiện có của nhóm để bạn kiểm tra nhanh:*
1. **Còi Buzzer:** Dùng loại **Active Buzzer kích mức CAO (`HIGH`)**, khớp với `bao_chay.cpp.bak` đã chạy thử trước đó.
2. **Module Relay 2 kênh 5V & Quạt 2 pin:** Dùng cấu hình Relay **kích mức THẤP (`LOW = BẬT`, `HIGH = TẮT`)**, đóng/ngắt nguồn 5V cho quạt 2 pin qua cặp tiếp điểm `COM – NO` (kèm khuyến nghị tách nguồn 5V ngoài nếu USB laptop sụt áp khi quạt chạy).
3. **Cảm biến lửa KY-026 (sẽ mua thêm):** Đọc chân tín hiệu số **`DO`** làm kích hoạt chính (tương thích 100% cả module 3 chân lẫn 4 chân, chỉnh độ nhạy trực tiếp bằng biến trở xanh trên mạch), có thể nối thêm `AO` vào chân ADC1 nếu mua bản 4 chân.
4. **Chuyển mạng Wi-Fi khi bảo vệ:** Dùng **`WiFiMulti`** (lưu sẵn 2–3 mạng 2.4 GHz gồm Wi-Fi nhà + Hotspot 4G điện thoại nhóm) thay cho Captive Portal (`WiFiManager`) để cấu trúc firmware tối giản và tự bắt sóng ngay khi lên bục bảo vệ.

---

## 5. Những phần để cho người lập kế hoạch / xây dựng quyết định (What's Left to the Builder)

- Phân bổ chi tiết các chân GPIO cụ thể trên ESP32 DevKit V1 (đảm bảo MQ-2 nằm trên ADC1, tránh các chân strapping khi boot).
- Thông số lọc nhiễu moving average cho MQ-2, chống rung debounce cho 3 nút bấm và xử lý `isnan()` Fail-safe cho DHT11.
- Quy ước chính xác tên MQTT Topic & JSON payload đồng bộ giữa ESP32 và ReactJS (kèm cơ chế LWT hoặc heartbeat để Web biết ESP32 đang Online/Offline).
- Khởi tạo dự án ReactJS (Vite + TailwindCSS + Recharts/Chart.js + `mqtt`), thiết kế breakpoint responsive chi tiết cho mobile & desktop.
- Lộ trình chia bước triển khai và kiểm thử kịp tiến độ nộp bài.
