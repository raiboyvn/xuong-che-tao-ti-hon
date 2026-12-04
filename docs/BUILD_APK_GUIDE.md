# Hướng Dẫn Đóng Gói File `.apk` & `.aab` Android (EAS Build)

Dự án đã được cấu hình sẵn `frontend/eas.json` với 2 chế độ:
- **`preview`:** Xuất file **`.apk`** để gửi cài trực tiếp lên điện thoại Android test thử (miễn phí trên gói Free của Expo).
- **`production`:** Xuất file **`.aab` (Android App Bundle)** để tải lên **Google Play Console**.

## 3 Bước Build File `.apk` Trên Cloud (Không Cần Máy Cấu Hình Khủng)

1. **Cài EAS CLI & đăng nhập tài khoản Expo (miễn phí tại https://expo.dev):**
   ```powershell
   npm install -g eas-cli
   eas login
   ```
2. **Di chuyển vào thư mục `frontend` và bấm lệnh build `.apk`:**
   ```powershell
   cd C:\Users\Hi\.gemini\antigravity\scratch\xuong-che-tao-ti-hon\frontend
   eas build -p android --profile preview
   ```
   *(Lần đầu Expo sẽ hỏi tạo Android Keystore tự động → chọn **Yes** để Expo quản lý an toàn cho bạn).*
3. **Tải file `.apk` cài lên điện thoại:**
   - Sau khoảng 5–10 phút build trên server, terminal sẽ hiện **đường link tải `.apk`** và **mã QR**.
   - Dùng điện thoại Android quét mã QR (hoặc gửi file `.apk` qua Zalo/Drive) → mở cài đặt là chơi được hoàn toàn Offline với đầy đủ âm thanh `.wav` và rung Haptics!

## Xuất File `.aab` Đưa Lên Google Play
```powershell
cd C:\Users\Hi\.gemini\antigravity\scratch\xuong-che-tao-ti-hon\frontend
eas build -p android --profile production
```
