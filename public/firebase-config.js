// ============================================================
//  FIREBASE AYARLARI — bu dosyayı akşam birlikte dolduracağız.
// ============================================================
//
// Firebase Console > Proje ayarları > "Uygulamalarınız" > Web uygulaması
// bölümündeki "firebaseConfig" değerlerini aşağıya yapıştır.
//
// Not: Bu değerler şifre DEĞİLDİR; her web sitesinde zaten görünürler.
// Verini koruyan şey "firestore.rules" dosyasındaki güvenlik kurallarıdır
// ve aşağıdaki IZINLI_EPOSTA kontrolüdür.
//
// Bu dosya boş (BURAYA_...) kaldığı sürece uygulama "Deneme modu"nda
// çalışır: veriler sadece bu tarayıcıda (localStorage) saklanır.

window.FIREBASE_CONFIG = {
  apiKey: "BURAYA_API_KEY",
  authDomain: "BURAYA_PROJE_ID.firebaseapp.com",
  projectId: "BURAYA_PROJE_ID",
  storageBucket: "BURAYA_PROJE_ID.appspot.com",
  messagingSenderId: "BURAYA_SENDER_ID",
  appId: "BURAYA_APP_ID",
};

// Uygulamaya girebilecek TEK Google hesabı (senin e-postan).
// firestore.rules içindeki e-posta ile aynı olmalı.
window.IZINLI_EPOSTA = "BURAYA_EPOSTAN@gmail.com";
