#pragma once

// Copy file này thành include/secrets.h rồi điền Wi-Fi 2.4GHz của nhóm bạn.
// LƯU Ý: File include/secrets.h đã được thêm vào .gitignore để không bị lộ lên GitHub.

#define WIFI_NET_1_SSID "Ten_WiFi_Chinh_2.4GHz"
#define WIFI_NET_1_PASS "Mat_Khau_WiFi_1"

// Wi-Fi dự phòng (VD: Điểm phát sóng 4G từ điện thoại lúc lên bục bảo vệ)
#define WIFI_NET_2_SSID "Hotspot_4G_Nhom"
#define WIFI_NET_2_PASS "Mat_Khau_Hotspot"

// Định danh duy nhất của nhóm dùng trong MQTT Topic (trùng khớp với web/src/config/mqttConfig.js)
#define MQTT_GROUP_ID   "tlu_nhom_baochay_a48491"
