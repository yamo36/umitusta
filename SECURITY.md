# Güvenlik

## Neyi koruyoruz

| Veri | Nerede durur | Kim okuyabilir |
|---|---|---|
| Hakkımda bilgileri, uygulama şifresinin özeti | iPhone'da Anahtar Zinciri, Android'de Keystore ile şifreli depo, web'de tarayıcı deposu (localStorage) | Cihazın sahibi |
| Bağlı hesaplar | Aynı yerde. Yalnız "bağlı" bilgisi, görünen ad ve (WhatsApp için) numara. | Cihazın sahibi |
| Platformların verdiği erişim anahtarları | **Saklanmaz.** Cevaptan görünen ad çıkarılır, anahtar atılır. | Kimse (geçerken takas aracı, aşağıya bak) |
| Geri bildirim yorumları | Cihazdaki depo | Cihazın sahibi. Kendisi paylaşırsa alıcısı da okur. |
| Platform şifreleri | **Hiçbir yerde.** Giriş platformun kendi sayfasında olur. | Yalnız platform |
| Gizli anahtarlar (client secret) | Yalnız takas aracının ortam değişkenleri | Takas aracını kuran kişi |

Deneme modunda ("Şimdilik geç") hiçbir şey depoya yazılmaz; uygulama kapanınca her şey gider.

Android'de uygulama yedeği kapalıdır (`allowBackup: false`), bilgiler Google yedeğine gitmez. iPhone'da kayıtlar `WHEN_UNLOCKED_THIS_DEVICE_ONLY` ile yazılır: başka bir cihaza taşınmaz.

## Yapay zekâ

Üslup profili ve kart sözleri cihazın kendi modeliyle (Apple Intelligence, Gemini Nano ya da tarayıcının modeli) üretilir. Kullanıcının yazdıkları cihazdan çıkmaz, bulut modeli yoktur; Android'de ve tarayıcıda yalnız modelin kendisi ilk seferde indirilir. Model çıktısı bir kelime listesiyle denetlenir (`src/suzgec.ts`); bu her uydurmayı yakalayamaz, kart paylaşılmadan önce okunmalıdır. Modele ad, doğum günü ve hesap bilgisi verilmez. Çıkan profil yalnız cihazdaki depoda durur ve "Her şeyi sil" ile silinir. Model çıktısı yalnız kartta metin olarak gösterilir; çalıştırılmaz ve hiçbir karar için kullanılmaz.

## Takas aracı: kime güveniyorsun

Instagram, TikTok, LinkedIn ve web'deki Google girişi, yayınlayanın kurduğu takas aracından ([`takas/takas.js`](takas/takas.js)) geçer. Aracın kodu hiçbir şey saklamaz. Ama:

- **Aracı işleten kişi, geçişte giriş kodunu ve platformun verdiği erişim anahtarını görebilir.** Kodu değiştirip kaydetmesine hiçbir şey engel olmaz; sen bunu dışarıdan anlayamazsın.
- Bu yüzden **yalnız güvendiğin yayıncının uygulamasını kullan.** Hesaplar ekranı, takastan geçen her platformda "Bu bağlantı, uygulamayı yayınlayanın takas aracından geçer" diye yazar.
- Araç yalnız `IZINLI_DONUS` listesindeki dönüş adreslerini kabul eder, 4096 bayttan büyük isteği okumadan keser ve tanımadığı platform adını reddeder.
- Aracı kuruyorsan Cloudflare'da bir istek sınırı (Rate Limiting) kuralı ekle; ayrıntı [docs/HESAPLAR.md](docs/HESAPLAR.md).
- LinkedIn telefona doğrudan dönmez; dönüş aracın `/donus` köprüsünden geçer. Köprü yalnız kodu, durumu ve hatayı, yalnız yayıncının ayarladığı uygulama adresine (`UYGULAMA_DONUS`, ör. `cepte://baglandi`) iletir. Web adresine yönlendirecek şekilde ayarlanırsa çalışmaz, böylece açık bir yönlendiriciye dönüşmez. Kod tek kullanımlıktır; platform PKCE'yi zorluyorsa telefondaki doğrulayıcı olmadan da işe yaramaz. Kod adresin içinde geldiği için Cloudflare'ın istek günlüğü açıksa orada görünür; kurulum belgesi bu günlüğün (Observability) kapatılmasını önerir.

## Bilinen sınırlar

- **Web'de depo düz:** Bilgiler web sürümünde şifrelenmeden durur, uygulama şifresi yalnız ekranı kapatır. Uygulamayı paylaşılan bir alan adında (ör. ortak bir `github.io` adresi) yayınlarsan aynı alan adındaki başka sayfalar bu depoyu okuyabilir. **Kendi alt alan adını kullan** (ör. `https://cepte.ornek.dev/`).
- **iPhone'da uygulamayı silmek yetmez:** Anahtar Zinciri kayıtları uygulama silinip yeniden kurulunca geri gelebilir. Bilgileri kaldırmak için uygulamanın içindeki "Her şeyi sil" kullanılır.
- **Geçici dosyalar ve pano:** Paylaşılan ya da yazdırılan kartın geçici kopyası ve seçilen fotoğrafın önbellek kopyası kart kapanınca silinir (Android'de alan uygulama dosyayı geç okuyabildiği için hemen değil). Panoya kopyalanan yazı iki dakika sonra silinir. "Her şeyi sil" ve deneme modundan çıkış önbelleği ve panoyu tümden boşaltır; bu, panodaki senin başka bir yazını da siler.
- **Takas aracı anahtar geri vermez:** Araç platformun verdiği erişim anahtarını uygulamaya iletmez, yalnız "bağlandı" bilgisini ve kimliği döndürür. Çalınmış bir giriş koduyla bu araçtan anahtar alınamaz.
- **Şifre kısa:** Uygulama şifresi 4 rakam ve tuzlu SHA-256 ile özetleniyor. Cihaz dışına çıkan bir kopya saniyeler içinde kırılır. Koruma cihazın kendi kilidine dayanır.
- **Saat atlatması:** Telefon saati ileri alınırsa yanlış deneme beklemesi atlatılır.
- **Bağlantıyı silmek:** "Bağlantıyı sil" yalnız cihazdaki kaydı siler. Platformun verdiği izni kaldırmak için kartta gösterilen bağlantı ya da ayar yolu kullanılır (LinkedIn, Snapchat ve Discord'da adres yerine ayar menüsünün yolu yazar).
- **Uygulama adresinin kapılması (Android):** `cepte://` gibi özel adresleri Android'de başka bir uygulama da kaydedebilir ve giriş dönüşünü yakalayabilir. Platform PKCE'yi zorluyorsa yakalanan kod işe yaramaz; zorlamıyorsa o kodla takas aracından ad ve kimlik numarası alınabilir (erişim anahtarı alınamaz). Mağazaya çıkacak sürümde Android uygulama bağlantıları (App Links, doğrulanmış https adresi) kullanmak bu riski kapatır.
- **Ad bilgisi doğrulanmıyor:** `id_token` içindeki ad yalnız Hesaplar ekranında göstermek için okunur, imzası doğrulanmaz. Bu ad bir yetki kararında kullanılmamalı ve karta basılmaz.
- **Her şeyi sil:** Telefonun şifreli deposu "hepsini listele" bilmez. Uygulama yazdığı her kaydın adını ayrı bir listede tutar ve silerken o listeye, bilinen adlara ve yorum dizinine birlikte bakar. Bir kayıt silinemezse uygulama "Silemedim, bir daha dene" der ve devam etmez.

## Açık bildirmek

Bir açık bulursan herkese açık issue açma. Depo sahibine GitHub'ın "Report a vulnerability" düğmesiyle özel olarak yaz.
