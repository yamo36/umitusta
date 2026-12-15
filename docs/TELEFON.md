# Cepte'yi telefona kurmak

Bu sayfa kod bilmeyen biri için yazıldı. Komutları bir bilgisayarın "terminal" penceresine olduğu gibi yapıştırman yeter.

## Kısaca hangi yol

| Telefon | Bugün | Sonra |
|---|---|---|
| Android | Ücretsiz APK dosyası kur | Google Play'e çıkmak istersen ayrıca Play geliştirici hesabı |
| iPhone | Web sürümünü kullan (Safari'de aç, "Ana Ekrana Ekle") | Ücretli Apple Developer hesabı açılınca deneme sürümü ya da TestFlight |

## Önce bir kere: Expo hesabı

Telefon sürümünü Expo'nun bulutu derler. Bunun için ücretsiz bir Expo hesabı gerekir.

1. https://expo.dev adresinden hesap aç.
2. Bilgisayarda proje klasöründe şunu yaz ve hesabınla giriş yap:

   ```bash
   npx eas-cli@latest login
   ```

3. Projeyi hesabına bağla:

   ```bash
   npx eas-cli@latest init
   ```

   Ayarlar `app.config.js` dosyasında durduğu için araç, proje numarasını dosyaya kendisi yazamayabilir. Öyle olursa ekranda gösterdiği satırı (`extra: { eas: { projectId: '...' } }`) `app.config.js` içindeki `expo` bölümüne ekle.

### Kimlikleri Expo'ya ver

Bilgisayarındaki `.env` dosyası buluta **gitmez** (depoya girmesin diye gizli tutulur). Bu yüzden derlemenin göreceği değerleri Expo'ya ayrıca söylemen gerekir:

- expo.dev'de projeni aç, **Environment variables** bölümüne gir.
- `.env.example` içindeki adları tek tek ekle: `CEPTE_KIMLIK`, `EXPO_PUBLIC_UYGULAMA_KIMLIGI` (ikisi aynı değer, ör. `dev.ornek.cepte`), platform kimlikleri ve takas aracının adresi.
- Bunlar gizli değildir. **Gizli anahtarları (client secret) buraya da yazma;** onlar yalnız takas aracına girer.

Hesap bağlamayı hiç kurmadıysan bu adımı atlayabilirsin; uygulama açılır, hesap kartları "kurulmadı" der.

## Android: bugün, ücretsiz, APK ile

1. Derlemeyi başlat:

   ```bash
   npx eas-cli@latest build -p android --profile preview
   ```

2. İlk seferde imza anahtarı sorarsa "Generate new keystore" (yeni oluştur) de. Anahtarı Expo saklar.
3. Derleme bulutta 10-20 dakika sürer. Bitince ekranda bir bağlantı ve karekod çıkar.
4. Telefonla karekodu okut ya da bağlantıyı telefonda aç, `.apk` dosyasını indir.
5. Açarken Android "bilinmeyen kaynaktan uygulama" uyarısı verir. Bu dosya için izin ver, kur.

Bu APK mağazadan gelmez; güncellemek için yeni bir APK derleyip yeniden kurarsın. Bilgilerin telefonda kalır, Google yedeğine gitmez.

## iPhone: Apple Developer hesabı açılınca

Apple, mağaza dışından kurulan uygulamalar için **ücretli Apple Developer Program** üyeliği ister (yıllık ücretli). O açılana kadar iPhone'da **web sürümünü** kullan:

- Web sürümünü yayınlayan adresi Safari'de aç, Paylaş düğmesinden "Ana Ekrana Ekle" de. Uygulama gibi açılır.
- Web'de bilgiler tarayıcının deposunda şifrelenmeden durur; telefonunun kendi kilidini açık tut ([SECURITY.md](../SECURITY.md)).

Üyelik açılınca iki yol var:

- **Deneme sürümü (development build):** Kendi iPhone'una doğrudan kurulur. Kurmadan önce bir kez `npx expo install expo-dev-client` gerekir; sonra:

  ```bash
  npx eas-cli@latest device:create          # iPhone'unu kaydet (telefonda açılan sayfayı izle)
  npx eas-cli@latest build -p ios --profile development
  ```

- **TestFlight:** Apple'ın deneme uygulaması üzerinden kendine ve tanıdıklarına dağıtırsın.

  ```bash
  npx eas-cli@latest build -p ios --profile production
  npx eas-cli@latest submit -p ios
  ```

  Sonra App Store Connect'te TestFlight bölümünden kişileri davet edersin.

## Telefondaki yapay zekâ

- **iPhone:** iOS 26 ve Apple Intelligence destekleyen bir iPhone (iPhone 15 Pro ve sonrası) gerekir, Ayarlar'da Apple Intelligence açık olmalı. Derleme Xcode 26.4 ya da sonrasıyla yapılır; EAS bunu kendisi sağlar.
- **Android:** Gemini Nano'yu destekleyen bir telefon gerekir (Android AICore). Model ilk kullanımda uygulama içinden indirilir. Uygulama ayarı en az Android SDK 26 ister, `app.config.js` bunu yapar.
- **Bunlar yoksa:** Uygulama çalışmaya devam eder, tema ve sözler kurallarla seçilir.

## Expo Go neden yetmiyor

Expo Go, uygulamaları hızlıca denemek için hazır bir kabuktur. Ekranları, kart yapmayı ve kilidi Expo Go ile deneyebilirsin. Ama **hesap bağlamayı deneyemezsin**:

- Google, Facebook, Instagram ve TikTok girişten sonra kullanıcıyı uygulamanın **kendi adresine** geri gönderir (`cepte://...` ya da Google'ın özel adresi).
- Bu adresler Cepte'nin kendisine aittir. Expo Go ise başka bir uygulamadır, kendi adresini kullanır; telefon dönüşü Expo Go'ya vermez.
- Bu yüzden hesap bağlamayı denemek için yukarıdaki APK, deneme sürümü ya da TestFlight sürümü gerekir.

## Hiç kurmadan denemek

Kurulum ekranında **"Şimdilik geç"** dersen uygulama "Misafir" adıyla deneme modunda açılır. Bu modda hiçbir şey kaydedilmez, şifre sorulmaz. Üstteki şeritten "Kurulumu yap" diyerek istediğin an gerçek kuruluma geçersin.
