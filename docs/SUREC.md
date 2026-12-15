# Kararlar

Bu belge, Cepte'nin neden böyle yapıldığını anlatır. Kod değişince bu belge de değişir.

## 1. Kullanıcı kendini anlatır, uygulama ona göre konuşur

Hazır tasarım ve hazır cümle herkese uyar, bu yüzden kimseye ait olmaz. Kurulumdaki "Hakkımda" ekranı bunun için var: ad, doğum günü, ne yaptığı, nasıl konuşulmasını istediği ve rengi. Selamlar, örnek cümleler ve kartların rengi buradan gelir. Doğum gününde uygulama önce kutlar.

## 2. Söz kodla tutulur

| Söz | Nasıl tutuluyor |
|---|---|
| Platform şifresi uygulamaya gelmez | Giriş, platformun kendi sayfasında OAuth ile olur. Uygulama yalnız tek kullanımlık kodu görür. |
| Erişim anahtarı saklanmaz | Platformun cevabından yalnız görünen ad alınır. Depoya yazan işlev başka alanları kabul etmez (`__tests__/kasa.test.ts`). |
| Uygulama kendiliğinden veri göndermez | Dışarı giden tek istek, kullanıcı "bağlan" dediğinde platformun anahtar adresine ya da takas aracına gider. Web sürümünde Content-Security-Policy başka adrese bağlanmayı tarayıcı düzeyinde engeller. |
| Her şeyi sil, her şeyi siler | Web'de önekli bütün kayıtlar silinir. Telefonun şifreli deposu kayıtları listeleyemediği için uygulama yazdığı her kaydın adını ayrı bir listede tutar. Silme yarım kalırsa kullanıcıya söylenir (`__tests__/kasa.test.ts`). |
| Karta özel bilgi basılmaz | İmzaya yalnız kullanıcının kendi yazdığı kullanıcı adı ve WhatsApp numarası girer, e-posta hiçbir zaman girmez (`__tests__/imza.test.ts`). |

## 3. Bozuk veri, veri kaybından iyidir

Okunamayan kayıt "yok" sayılmaz. Şifre kaydı ya da kayıt listesi bozuksa uygulama kurulum ekranına düşüp eski bilgilerin üstüne yazmaz, "Bilgilerine ulaşamadım" der. Kullanıcı isterse kendisi silip baştan kurar.

## 4. Gizli anahtar uygulamaya girmez

Instagram, TikTok ve web'deki Google, kodu anahtara çevirirken gizli anahtar ister. Gizli anahtar uygulama paketine konursa herkes okur. Bu yüzden küçük bir takas aracı var (`takas/takas.js`):

- Yayınlayan kişi aracı kendi hesabında kurar.
- Araç kodu platforma iletir, cevabı geri verir, hiçbir şey saklamaz.
- Tanımadığı platformu, izin listesinde olmayan dönüş adresini ve 4096 bayttan büyük isteği reddeder (`__tests__/takas.test.ts`).
- Aracı işleten kişi geçişte anahtarı görebilir. Bu sınır [SECURITY.md](../SECURITY.md) dosyasında ve uygulamanın ekranında yazılıdır.

## 5. Sınırlar saklanmaz

- **Web'de depo düz:** Bilgiler şifrelenmeden durur, uygulama şifresi yalnız ekranı kapatır.
- **Saat oynatma:** Telefon saati ileri alınırsa yanlış deneme beklemesi atlatılır. Geri alınırsa bekleme bir saati geçmez.
- **WhatsApp:** Kişisel hesaplar için giriş sistemi yok. Yalnız numara saklanır.
- **Expo Go:** Hesap bağlamayı test edemez, development build gerekir ([TELEFON.md](TELEFON.md)).
- **Gerçek cihaz:** Google'ın telefondaki dönüşü, paylaşma ve Anahtar Zinciri davranışı ancak gerçek cihazda kesinleşir.

## 6. Deneme modu

Kurulumdaki "Şimdilik geç" uygulamayı kayıt tutmadan açar. Profil yalnız bellekte durur. Hesap bağlama ve geri bildirim deneme modunda kapalıdır, uygulama kapanınca hiçbir iz kalmaz.

## 7. Yapay zekâ cihazda kalır

Kişiye özel üslup için bir dil modeli gerekiyordu. Bulut modelinin ücretsiz katmanları gönderilen içeriği ürün geliştirmek için kullanabiliyor ve kişisel bilgi gönderilmemesini istiyor; bu, "bilgin cebinde kalır" sözüyle bağdaşmaz. Bu yüzden yalnız cihazın kendi modeli kullanılır (`src/zeka.ts`). Modele ad ve doğum günü verilmez, çıktısı uzunluk ve biçim olarak budanır, cümlede olmayan sayı ve vaatler bir kelime listesiyle yakalanır (her uydurmayı değil), model yoksa ya da hata verirse uygulama kurallarla devam eder (`__tests__/zeka.test.ts`).
