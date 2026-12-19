ĐÓNG GÓI CLOCKMIND (APK + EXE)
www/index.html (trang chào) + www/app.html (ứng dụng). Icon: build/icon.png (exe) và assets/icon-only.png (apk).

Cách 1 - Không cần cài gì: tải cả thư mục lên repo GitHub (giữ .github) > tab Actions > "Build APK and EXE" > Run workflow > tải .exe và .apk ở mục Artifacts.
Cách 2 - Build trên máy:
  EXE: Node.js 20, chạy  npm install  rồi  npm run build:exe  -> thư mục dist/
  APK: Node.js 20 + JDK 17 + Android Studio: npm install && npx cap add android && npm run build:android
       -> android/app/build/outputs/apk/debug/app-debug.apk
APK debug cài trực tiếp được; đưa lên CH Play cần ký bản release.
