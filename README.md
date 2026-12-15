# Cepte

**Bilgin cebinde kalır.** Kendini bir kez anlatırsın, uygulama seninle senin üslubunla konuşur. Bir cümle yazarsın, paylaşılacak bir kart çıkar. Hesaplarını platformların kendi giriş sayfasından bağlarsın. Şifren hiçbir zaman bu uygulamaya ya da bize gelmez.

![Cepte ekranları: kurulum, ana ekran, hesaplar, kilit, kart](docs/ekran/ekranlar.jpg)

Expo ile yazıldı. Aynı kod iPhone, Android ve web'de çalışır. Sunucu yoktur.

> English: *Cepte* ("in your pocket") is an Expo starter for a personal sharing-card app that keeps everything on the device. It has an "about me" onboarding, a PIN lock, an accounts panel using each platform's official OAuth with PKCE, a card maker and an on-device feedback box. No backend. Platforms that require a client secret go through an optional stateless exchange worker you deploy yourself.

**Android'e kur:** [Son sürümü indir (APK)](https://github.com/yamo36/umitusta/releases/latest). iPhone sürümü hazırlanıyor.

## İçinde ne var

| Ekran | Ne yapar |
|---|---|
| **Hoş geldin** | Adın, doğum günün, ne yaptığın, seninle nasıl konuşulacağı (samimi, resmi, esprili, kısa), uygulamadan ne istediğin ve rengin. Doğum gününde seni kutlar. |
| **Kilit** | Dört rakamlı şifre. Beş yanlıştan sonra bekletir. Uygulama beş dakikadan uzun arkada kalırsa yeniden sorar. |
| **Kart yap** | Yazdığın cümleden kart çıkarır. Fiyat ya da indirimi köşe etiketine alır. Tasarımlar: Fotoğraf, Renk, Defter. Biçimler: Hikâye, Gönderi, A4. Paylaşırken altına yazılacak yazıyı panoya kopyalar. |
| **Hesaplarım** | Gmail, YouTube, Facebook, Instagram, TikTok ve WhatsApp. Her giriş platformun kendi onaylı sayfasında olur. Cihazda yalnız "bağlı" bilgisi ve görünen ad kalır. |
| **Senin üslubun** | Telefonun kendi yapay zekâsı (iPhone'da Apple Intelligence, Android'de Gemini Nano, masaüstü Chrome'da tarayıcının modeli) anlattıklarından bir üslup ve tema profili çıkarır, kartların sözlerini senin tarzında yazar. **Yazdıkların internete gitmez.** (Android'de ve tarayıcıda modelin kendisi ilk seferde bir kez indirilir.) Model olmayan cihazda tema anlattığın işe göre kurallarla seçilir. |
| **Deneme modu** | Kurulumda "Şimdilik geç" denirse uygulama "Misafir" adıyla açılır. Hiçbir şey kaydedilmez, şifre sorulmaz. |
| **Geri bildirim bürosu** | Kullanıcı yorumunu yazar, yorum cihazda durur. Ancak kendisi gönderirse çıkar. |

## Yapay zekâ: yalnız cihazda

Cepte bulut modeli kullanmaz. `expo-ai` paketiyle cihazın kendi modeline bağlanır:

- **Model ne görür:** Yalnız "ne yapıyorsun", "ne istiyorsun", konuşma tarzın ve kart için yazdığın cümle. Ad, doğum günü ve bağlı hesap alanları modele verilmez; o serbest alanlara adını yazarsan model onu da görür (yine cihazda kalır).
- **Model ne yapmaz:** Kişilik, sağlık, din, siyaset gibi konularda tahmin yürütmesi talimatla yasaklanmıştır. Uygulama modelin yazdığını bir korkulukla denetler: cümlende olmayan bir sayı, sayı sözü ("yarı", "elli"), yüzde ya da "bedava", "indirim", "yarın" gibi bir vaat görürse modelin yazdığını kullanmaz, kartı kurallarla yazar (`src/suzgec.ts`, `__tests__/zeka.test.ts`). Bu bir kelime listesidir, her uydurmayı yakalayamaz: kartı paylaşmadan önce oku. Model takılırsa birkaç saniye içinde kurallara dönülür.
- **Profil nerede durur:** Çıkan profil yalnız cihazdaki depoda durur, "Profilimi sil" ve "Her şeyi sil" onu da siler.
- **Hangi cihazlar:** iPhone 15 Pro ve sonrası (Apple Intelligence açık), Gemini Nano destekleyen Android telefonlar ve masaüstü Chrome'un yeni sürümleri. Diğerlerinde uygulama kurallarla çalışır.

## Söz verdiklerimiz ve sınırları

- **Uygulama kendiliğinden hiçbir yere veri göndermez.** Web sürümünde bunu tarayıcı da zorlar (`public/index.html` içindeki Content-Security-Policy). İzin verilen dış adres yalnız Facebook'un anahtar adresidir; takas aracını kurarsan onun adresini de sen eklersin.
- **Şifreni görmeyiz.** Giriş platformun sayfasında olur.
- **Erişim anahtarı saklanmaz.** Platformun verdiği anahtardan yalnız görünen ad çıkarılır, anahtar atılır. Cihazda "bağlı" bilgisi, görünen ad ve (WhatsApp için) numara kalır.
- **Kartın altına yalnız herkese açık bilgi yazılır:** Hesaplar ekranında kendi yazdığın kullanıcı adı ve WhatsApp numaran. E-posta, gerçek ad ya da platformun iç numarası basılmaz.
- **Her şey cihazda durur.** iPhone'da Anahtar Zinciri'ne (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`, başka cihaza geçmez), Android'de Keystore ile şifreli depoya yazılır. Android'de uygulama yedeği kapalıdır (`allowBackup: false`).
- **Web'de sınır var:** bilgiler tarayıcının deposunda şifrelenmeden durur. Buradaki şifre yalnız ekranı kapatır. Gerçek koruma cihazın kendi kilididir.
- **Kilit sayacı saati oynatarak atlatılabilir.** Telefon saati ileri alınırsa bekleme sıfırlanır. Bunu kapatmanın sunucusuz yolu yok.

Ayrıntı için [SECURITY.md](SECURITY.md).

## Hesap bağlama: hangi platform nasıl

| Platform | Yol | Sunucu gerekir mi |
|---|---|---|
| Gmail, YouTube (Google) | OAuth + PKCE, yalnız `openid profile` | iPhone ve Android'de hayır. Web'de evet, çünkü Google'ın web istemcisi gizli anahtar ister. YouTube kartı kanal adını okumaz, yalnız "bağlı" bilgisini tutar. |
| Facebook | OIDC + PKCE | Hayır. Meta bu akışı hâlâ "deneme" diye işaretliyor. |
| Instagram | Instagram Login | Evet, gizli anahtar ister. Yalnız işletme ya da içerik üreticisi hesapları bağlanabilir. |
| TikTok | Login Kit + PKCE | Evet, gizli anahtar ister. |
| LinkedIn | OIDC, yalnız `openid profile` | Evet, gizli anahtar ister. Telefona doğrudan dönmediği için dönüş de takas aracının köprüsünden geçer. |
| Snapchat | Login Kit + PKCE, yalnız görünen ad | Hayır. Şimdilik yalnız iPhone ve Android'de; web'de kapalı. |
| Discord | OAuth + PKCE, yalnız `identify` | Hayır. Şimdilik yalnız iPhone ve Android'de; web'de kapalı. |
| WhatsApp | Giriş yok | Kişisel WhatsApp hesapları için resmi giriş sistemi yok. Kullanıcı numarasını yazar. |
| Telegram | Giriş yok | Kullanıcı adını yazar. |

**Uygulama hiçbir platformdan senin adına mesaj, gönderi ya da snap göndermez.** Numaran ve kullanıcı adların yalnız kartın altına yazılır. Kartı paylaşırken telefonun paylaş menüsü açılır; WhatsApp'ı, Telegram'ı ya da başka bir uygulamayı sen seçer, kendi hesabından sen gönderirsin.

Gizli anahtar isteyen platformlar için [`takas/takas.js`](takas/takas.js) var. Bu, **uygulamayı yayınlayan kişinin kendi kuracağı** küçük bir Cloudflare Worker. Kodu platforma iletir, cevabı geri verir ve kodunda **hiçbir şey saklamaz**. Yine de kod ve anahtar bu araçtan geçer; aracı işleten isterse görebilir. Bu yüzden yalnız güvendiğin yayıncının uygulamasını kullan; Hesaplar ekranı da bunu söyler. Araç kurulmazsa o platformlar "kurulmadı" görünür, uygulamanın geri kalanı çalışır.

Kurulum adımları: [docs/HESAPLAR.md](docs/HESAPLAR.md).

## Çalıştır

```bash
npm install
npx expo start          # Expo Go ile dene (hesap bağlama hariç, aşağıya bak)
npx expo export -p web  # web sürümü: dist/ klasörü
```

Web sürümünü yayınlarken **kendi alt alan adını** kullan (ör. `https://cepte.ornek.dev/`). Paylaşılan bir alan adında (ör. ortak `github.io` adresi) aynı alan adındaki başka sayfalar web deposunu okuyabilir; ayrıntı [SECURITY.md](SECURITY.md).

Hesap bağlamayı denemek için Expo Go **yetmez**: Expo Go uygulamanın kendi `cepte://` dönüş adresini kullanamaz. Bunun yerine bir development build gerekir: `npx expo run:ios` ya da `eas build --profile development`.

Telefona kurmak (Android'de APK, iPhone'da TestFlight) için adım adım anlatım: [docs/TELEFON.md](docs/TELEFON.md).

Platform kimlikleri `.env` dosyasından okunur. Örnek dosya [`.env.example`](.env.example). Kimlikler gizli değildir. **Gizli anahtarları asla bu depoya ya da `.env`'e koyma**, onlar yalnız takas aracının ayarlarına girer.

## Klasörler

```
App.tsx              ekran akışı: kurulum, deneme modu, kilit, ana ekran, kart
app.config.js        uygulama ayarları (kimlik, şemalar, izin metinleri)
eas.json             EAS derleme profilleri (development, preview, production)
src/kasa.ts          cihazdaki depo (profil, şifre, hesaplar, yorumlar)
src/imza.ts          kartın altına yazılacak hesap satırları
src/saglayicilar.ts  platformların giriş ayarları
src/Hesaplar.tsx     hesap bağlama paneli
src/Kart.tsx         kart tasarımları
src/motor.ts         cümleyi karta çeviren kurallar ve üsluba göre selamlar
src/Oturum.tsx       Hakkımda, kilit ve kurulum ekranları
src/Buro.tsx         geri bildirim bürosu
src/zeka.ts          cihazdaki yapay zekâ: profil çıkarma, kart yazma, kural teması
src/Uslup.tsx        "Senin üslubun" bölümü
src/suzgec.ts        model çıktısındaki uydurma sayı ve vaatleri yakalar
src/gecici.ts        paylaşımdan kalan geçici dosyaları ve panoyu temizler
takas/takas.js       isteğe bağlı, saklamayan anahtar takas aracı
docs/SUREC.md        bu uygulama nasıl düşünüldü ve yapıldı
docs/TELEFON.md      telefona kurma
```

## Kararlar

Neden böyle yapıldığı, verilen sözler ve sınırları: [docs/SUREC.md](docs/SUREC.md).

## Kullanmadan önce

- **Hizmet değil, kod.** Bu depo olduğu gibi verilir (MIT lisansı, garanti yok). Biz sunucu çalıştırmıyoruz, kimsenin verisini tutmuyoruz, senin kurduğun uygulamayı ya da takas aracını işletmiyoruz.
- **Platformlarla bağımız yok.** Meta (Facebook, Instagram, WhatsApp), Google (Gmail, YouTube), TikTok ve Apple adları yalnız neye bağlanıldığını anlatmak için geçer. Bu proje onlarla ortak değildir, onlarca onaylanmamıştır. Depoda onların logosu yoktur; sen de ekleme.
- **Kendi sürümünü yayınlıyorsan her şey senin adına olur.** Kendi uygulama adını, paket kimliğini (`CEPTE_KIMLIK`), Expo projeni, platform uygulama kayıtlarını ve takas aracını kullan. Platformların geliştirici kurallarına, mağaza kurallarına ve gizlilik yasalarına (KVKK, GDPR) uymak, gizlilik metnini yazmak senin sorumluluğundadır.
- **Kartı paylaşmadan önce oku.** Telefondaki yapay zekâ yanılabilir; karta ne yazıldığından paylaşan kişi sorumludur.
- **Güvenlik açığı bulursan** herkese açık yazma, [SECURITY.md](SECURITY.md) yolunu kullan.

> *Before you use it:* This is code, not a service. It comes as is (MIT, no warranty); we run no servers and hold no data. It is not affiliated with or endorsed by Meta, Google, TikTok or Apple. If you publish your own build, use your own app name, package id, Expo project, platform app registrations and exchange worker; complying with platform policies, store rules and privacy law is your responsibility.

## Lisans

MIT. Yazı tipleri (Kaushan Script, Sansita) SIL Open Font License ile gelir.

Bu depo ISAAC ve ISAAC JR ile yazıldı.
