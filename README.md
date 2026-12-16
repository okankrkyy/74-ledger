# 74 Ledger

<img src="public/icons/icon.svg" width="72" alt="74. logo">

Sadece senin girebildiğin, kişisel gelir-gider defteri. SevenFour ailesinin ilk iç aracı. Logo: "defter sayfası" üstünde SevenFour'un "74." işareti (ikonlar `public/icons/` içinde; telefona "Ana ekrana ekle" yapınca bu ikon görünür).

**Neler var?**
- **İşlemler:** gelir, gider ve hesaplar arası transfer. Her kayıtta tutar, para birimi (TL / $), tarih, kategori, proje (ör. "Bilge Mobil") ve açıklama.
- **Hesaplar:** banka, nakit, kredi kartı… Her birinin bugünkü bakiyesi otomatik hesaplanır.
- **Kategoriler:** ilk açılışta hazır gelir: Lisans geliri, Firebase / sunucu, Mağaza ücreti (Google Play / App Store), Alan adı (domain) vb. İstediğini ekleyip silebilirsin.
- **Özet:** seçtiğin ayın geliri, gideri, neti; projelere ve kategorilere göre döküm; hesap bakiyeleri.
- **CSV indir:** Excel'de açılır, muhasebeciye verilebilir.

---

## Önce küçük bir ders: bu uygulama nasıl çalışıyor? 🧠

Üç parça var:

| Parça | Ne işe yarar | Nerede |
|---|---|---|
| **Ön yüz** | Gördüğün ekranlar (HTML + CSS + JavaScript) | `public/` klasörü |
| **Firebase Auth** | "Kapıdaki görevli": Google hesabınla kim olduğunu doğrular | Firebase Console |
| **Firestore** | "Kasa": verilerin durduğu veritabanı | Firebase Console |

Kasanın kilidi **`firestore.rules`** dosyası. Kural şu: *"Sadece şu e-postayla giriş yapmış, e-postası doğrulanmış kişi, sadece kendi klasörünü (`kullanicilar/{kendi-uid}/...`) okuyup yazabilir. Geri kalan her şey herkese kapalı."* Bu kural Google'ın sunucusunda çalıştığı için, biri sitenin kodunu kurcalasa bile verine ulaşamaz.

`public/firebase-config.js` içindeki değerler (apiKey vs.) **şifre değildir**; her Firebase sitesinde tarayıcıda açıkça görünür. Asıl güvenlik kurallardadır. Gerçek sır olan tek şey "servis hesabı anahtarı" (JSON dosyası) ve o **asla repoya girmez**, sadece GitHub Secrets'a konur.

**Deneme modu:** `firebase-config.js` boşken uygulama verileri sadece o tarayıcıda (localStorage) tutar. Ekranın üstünde sarı bir bant görürsün. Firebase'i bağlayınca bant kaybolur.

---

## Akşam yapacaklarımız (hepsi tarayıcıdan, terminal yok) 🌙

Firebase'in ücretsiz planı (Spark) bu iş için fazlasıyla yeter, kart bilgisi istemez.

### 1. Firebase projesini aç
1. https://console.firebase.google.com → **Proje ekle**
2. Ad: `74-ledger` (ya da Firebase'in önerdiği benzeri). Google Analytics'e gerek yok, kapatabilirsin.
3. Projenin kimliğini (Project ID) bir kenara not et.

### 2. Girişi (Auth) aç
1. Sol menü → **Authentication** → **Başlayın**
2. **Sign-in method** → **Google** → Etkinleştir → kendi e-postanı destek e-postası seç → Kaydet.

### 3. Veritabanını (Firestore) aç
1. Sol menü → **Firestore Database** → **Veritabanı oluştur**
2. Konum: `eur3 (europe)` ya da `europe-west3 (Frankfurt)`. *(Sonradan değişmez, Avrupa sana en yakını.)*
3. **Üretim modunda başlat** (production) seç. Bu, varsayılan olarak her şeyi kilitler. Güzel.

### 4. Güvenlik kurallarını yapıştır
1. Bu repoda `firestore.rules` dosyasını aç, `BURAYA_EPOSTAN@gmail.com` yerine kendi Google e-postanı yaz (GitHub'da dosyayı açıp ✏️ kalem simgesiyle düzenleyebilirsin) → Commit.
2. Firebase Console → Firestore → **Kurallar** sekmesi → içini sil, dosyanın tamamını yapıştır → **Yayınla**.

### 5. Web uygulamasını kaydet ve ayarları yapıştır
1. Firebase Console → ⚙️ **Proje ayarları** → aşağıda **Uygulamalarınız** → **</>** (Web) simgesi → takma ad: `74 Ledger` → Kaydet.
2. Çıkan `firebaseConfig = { ... }` değerlerini kopyala.
3. GitHub'da `public/firebase-config.js` dosyasını ✏️ ile düzenle: `BURAYA_...` yazan yerlere değerleri yapıştır, `IZINLI_EPOSTA` satırına aynı e-postayı yaz → Commit.

### 6. Siteyi yayına al (Firebase Hosting)
Bilge Mobil'deki gibi GitHub Actions ile otomatik yayın:
1. Firebase Console → **Hosting** → **Başlayın** (adımları "İleri" ile geçmen yeterli, komutları çalıştırmana gerek yok).
2. Bir **servis hesabı anahtarı** gerekiyor. Bunu birlikte yapacağız (Bilge Mobil'de hangi yolu kullandıysak aynısı). Anahtar bir JSON dosyası; **bilgisayarında tutma, repoya koyma**.
3. GitHub → bu repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - `FIREBASE_SERVICE_ACCOUNT` → JSON dosyasının tüm içeriği
   - `FIREBASE_PROJECT_ID` → 1. adımdaki proje kimliği
4. **Actions** sekmesi → "Firebase'e yükle" → **Run workflow**. Bittiğinde site `https://PROJE-ID.web.app` adresinde açılır.

Secret'lar eklenmeden bu iş hiçbir şey yapmadan geçer, kırmızı hata vermez.

### 7. İlk giriş
Siteyi aç → **Google ile giriş yap** → kendi hesabını seç. İlk girişte kategoriler ve bir "Nakit" hesabı otomatik oluşur. Hesaplar sekmesinden bankalarını, kartlarını ekle, sonra ilk gideri gir (ör. Google Play 25 $). 🎉

---

## Küçük notlar
- **Transfer** aynı para birimindeki iki hesap arasında olur (TL → TL, $ → $).
- Özet, TL ve doları **ayrı** toplar; kur çevirmesi yapmaz.
- Kredi kartı hesabında harcamalar bakiyeyi eksiye düşürür; karta ödeme yaptığında bankadan karta **transfer** olarak gir.
- `public/` klasörü dışındaki dosyalar (`firestore.rules`, `firebase.json`, `.github/`) siteye yüklenmez.

## Dosyalar
```
public/index.html          ekranların iskeleti
public/style.css           görünüm
public/app.js              ekran mantığı ve hesaplamalar
public/store.js            veri katmanı (Firestore ya da deneme modu)
public/firebase-config.js  Firebase ayarları (akşam doldurulacak)
firestore.rules            veritabanı kilidi
firebase.json, .firebaserc Firebase Hosting ayarları
.github/workflows/         main'e push olunca otomatik yayın
```
