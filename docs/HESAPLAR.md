# Hesap bağlamayı kurmak

Her platformda **kendi geliştirici uygulamanı** açarsın ve kimliğini `.env` dosyasına yazarsın. Kimlikler (client id) gizli değildir. Gizli anahtarlar (client secret) **yalnız** takas aracına girer.

Dönüş adresleri:

- **iPhone / Android:** `cepte://baglandi` (Facebook, Instagram, TikTok, Snapchat, Discord).
- **LinkedIn, iPhone / Android:** `<TAKAS ADRESİ>/donus` (LinkedIn yalnız https dönüş kabul eder; köprü uygulamaya aktarır).
- **Google, iPhone:** `com.googleusercontent.apps.<KİMLİK>:/oauthredirect`. `<KİMLİK>`, iOS istemci kimliğinin `.apps.googleusercontent.com` öncesi.
- **Google, Android:** `<PAKET ADI>:/oauthredirect`, ör. `dev.ornek.cepte:/oauthredirect`. Paket adı `.env` içindeki `CEPTE_KIMLIK` ve `EXPO_PUBLIC_UYGULAMA_KIMLIGI` değeridir; ikisi aynı olmalı. (Gerçek cihazda doğrulanmadı. Google, yeni Android istemcilerinde bu tür özel şemayı kapalı başlatabilir; istemcinin "Advanced settings" bölümünde "Custom URI scheme" seçeneğini açman gerekebilir.)
- **Web:** uygulamanın tam adresi, örneğin `https://cepte.ornek.dev/`. Sondaki `/` işareti de dahil, platform adresi birebir karşılaştırır. Paylaşılan bir alan adı yerine **kendi alt alan adını** kullan ([SECURITY.md](../SECURITY.md)).

`app.config.js`, bu şemaları uygulamaya kendisi ekler: `cepte`, paket adı ve (iOS kimliği varsa) Google'ın ters şeması.

## Google (Gmail, YouTube)

1. Google Cloud Console'da yeni proje aç. "OAuth consent screen" bölümünü doldur.
2. "Credentials" bölümünde üç istemci aç: iOS, Android ve Web application.
3. iOS ve Android kimliklerini `.env` dosyasında `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` ve `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` değerlerine yaz. Bu ikisi gizli anahtarsız çalışır.
4. Web kimliğini `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` değerine yaz. Web gizli anahtarı takas aracına `GOOGLE_CLIENT_ID` ve `GOOGLE_CLIENT_SECRET` olarak gir.
5. Gmail ve YouTube kartları yalnız `openid profile` ister. E-posta okuma ya da YouTube izni istenmez; YouTube kartı kanal adını okumaz, yalnız "bağlı" bilgisini tutar.
6. Web'de Google girişi takas aracından geçer; bu yüzden web sürümünde Google'ın anahtar adresine doğrudan bağlanılmaz.

## Facebook

1. developers.facebook.com'da uygulama aç, "Facebook Login" ekle.
2. Dönüş adreslerini "Valid OAuth Redirect URIs" listesine yaz.
3. Uygulama kimliğini `EXPO_PUBLIC_FACEBOOK_APP_ID` değerine yaz.
4. Akış OIDC + PKCE ile gizli anahtarsız çalışır. Meta bu akışı hâlâ "deneme" diye işaretliyor, bu yüzden canlıya çıkmadan dene.
5. `src/saglayicilar.ts` içindeki `GRAPH` sürümünü güncel tut.

## Instagram

1. Meta uygulamana "Instagram API with Instagram Login" ekle.
2. Yalnız **işletme ya da içerik üreticisi** hesapları bağlanabilir. Bu Instagram'ın kuralı.
3. `EXPO_PUBLIC_INSTAGRAM_APP_ID` değerini ve takas aracının adresini (`EXPO_PUBLIC_TAKAS_URL`) yaz.
4. Takas aracına `INSTAGRAM_APP_ID` ve `INSTAGRAM_APP_SECRET` gir.

## TikTok

1. developers.tiktok.com'da uygulama aç, "Login Kit" ekle, dönüş adreslerini yaz.
2. `EXPO_PUBLIC_TIKTOK_CLIENT_KEY` değerini yaz.
3. Takas aracına `TIKTOK_CLIENT_KEY` ve `TIKTOK_CLIENT_SECRET` gir.
4. TikTok, PKCE kodunu platforma göre farklı biçimde istiyor (masaüstünde hex). Canlıya çıkmadan dene.

## LinkedIn

1. linkedin.com/developers'ta uygulama aç (bir LinkedIn şirket sayfası ister). "Products" bölümünde **Sign In with LinkedIn using OpenID Connect** ekle.
2. "Auth" bölümünde dönüş adreslerini yaz: web adresin ve takas aracının `/donus` adresi. (`UYGULAMA_DONUS` değeri de `IZINLI_DONUS` listesinde olmalı; yoksa köprü çalışmaz.)
3. Client ID'yi `EXPO_PUBLIC_LINKEDIN_CLIENT_ID` değerine yaz. Client secret'ı yalnız takas aracına `LINKEDIN_CLIENT_ID` ve `LINKEDIN_CLIENT_SECRET` olarak gir.
4. Takas aracına `UYGULAMA_DONUS=cepte://baglandi` yaz ve `/donus` adresini `IZINLI_DONUS` listesine ekle.

## Snapchat

1. developers.snap.com'da (Snap Kit) uygulama aç, **Login Kit** ekle, yalnız "Display Name" iznini seç.
2. **Public OAuth 2.0 Client ID**'yi `EXPO_PUBLIC_SNAPCHAT_CLIENT_ID` değerine yaz. Gizli anahtar gerekmez (PKCE).
3. Dönüş adreslerine `cepte://baglandi` ve web adresini ekle. Herkese açmadan önce Snap uygulamayı inceler; o zamana kadar yalnız eklediğin deneme hesapları girebilir.

## Discord

1. discord.com/developers'ta uygulama aç. "OAuth2" bölümünde dönüş adreslerine `cepte://baglandi` ve web adresini ekle.
2. Client ID'yi `EXPO_PUBLIC_DISCORD_CLIENT_ID` değerine yaz. Discord, PKCE doğrulayıcısı olan kod değişimini gizli anahtarsız kabul eder; "Public Client" ayarını açmak bağlantı yenileme için gerekir, bu uygulama yenileme yapmaz.
3. Yalnız `identify` istenir: sunuculara girilmez, mesaj gönderilmez.

## Telegram

Giriş yok. Kullanıcı Telegram kullanıcı adını yazar (5-32 karakter, harf, rakam, alt çizgi). Uygulama Telegram'dan mesaj göndermez.

## WhatsApp

Kişisel WhatsApp hesapları için resmi bir giriş sistemi yok. Kullanıcı numarasını yazar, numara cihazda durur ve kartın altına basılır.

WhatsApp Business Platform ayrı bir iştir ve işletme doğrulaması ister. Bu tabanda yoktur.

## Takas aracını kurmak (Cloudflare Workers)

Önce bil: kod ve platformun verdiği anahtar bu araçtan geçer. Aracı işleten (yani sen) bunları görebilecek konumdasın. Kullanıcılarına bunu dürüstçe söyle; uygulama da Hesaplar ekranında söylüyor ([SECURITY.md](../SECURITY.md)).

```bash
npm create cloudflare@latest cepte-takas   # "Hello World" Worker seç
# src/index.js yerine takas/takas.js içeriğini koy
npx wrangler secret put IZINLI_KOKEN           # ör. https://cepte.ornek.dev
npx wrangler secret put IZINLI_DONUS           # ör. https://cepte.ornek.dev/,cepte://baglandi
npx wrangler secret put INSTAGRAM_APP_ID
npx wrangler secret put INSTAGRAM_APP_SECRET
npx wrangler secret put TIKTOK_CLIENT_KEY
npx wrangler secret put TIKTOK_CLIENT_SECRET
npx wrangler secret put GOOGLE_CLIENT_ID       # Google web istemcisi
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put LINKEDIN_CLIENT_ID
npx wrangler secret put LINKEDIN_CLIENT_SECRET
npx wrangler secret put UYGULAMA_DONUS         # LinkedIn köprüsü için: cepte://baglandi
npx wrangler deploy
```

Yalnız kullandığın platformların değerlerini gir; girilmeyen platform "kurulmadı" cevabı verir.

- `IZINLI_KOKEN`: web sürümünün adresi (sonunda `/` olmadan). Tarayıcıdan gelen istek yalnız buradan kabul edilir. Telefondaki uygulama bu başlığı göndermez, o yine kabul edilir.
- `IZINLI_DONUS`: platformlara kaydettiğin dönüş adresleri, virgülle. Listede olmayan adresle gelen istek platforma hiç gönderilmez. Boş bırakırsan hiçbir istek geçmez. LinkedIn kullanıyorsan aracın kendi `/donus` adresini de ekle.
- `UYGULAMA_DONUS`: köprünün telefona döneceği uygulama adresi (`cepte://baglandi`). Web adresi yazılırsa köprü çalışmaz.

Çıkan adresi `.env` dosyasında `EXPO_PUBLIC_TAKAS_URL` değerine yaz. Web sürümünü `npm run web` ile derle: bu komut adresi sayfanın güvenlik kuralına (`connect-src`) kendisi ekler. Elle eklersen yalnız tam adresi yaz, joker (`*.workers.dev` gibi) kullanma.

Web sürümünü Cloudflare Pages ya da Netlify'da yayınlarsan `public/_headers` dosyası sayfanın başka sitelerin içine gömülmesini engeller. GitHub Pages bu dosyayı okumaz; orada uygulama kendisi de gömüldüğünü fark edip çalışmayı durdurur. Platformların anahtar adreslerini (Instagram, TikTok, Google) bu listeye eklemen **gerekmez**: o istekler tarayıcıdan değil, araçtan gider.

### İstek sınırı (gerekli)

Araç herkese açık bir adres. Her istek senin gizli anahtarınla platforma gider; sınır koymazsan biri binlerce sahte kod göndererek platformda uygulamanı kısıtlatabilir. İki katman kur.

**1. Aracın kendi sınırı.** `wrangler.toml` dosyasına Cloudflare'ın istek sınırı bağlantısını ekle; araç onu `SINIR` adıyla bulur ve aynı IP'den gelen fazla isteği platforma göndermeden reddeder:

```toml
[[ratelimits]]
name = "SINIR"
namespace_id = "1001"
simple = { limit = 10, period = 60 }
```

**2. Cloudflare panelinde kural:**

- **Security → WAF → Rate limiting rules:** yolu `/takas` ya da `/donus` olan isteklere, aynı IP'den dakikada örneğin 10 istek sınırı; aşan "Block" ile 1 dakika bekletilsin.
- **Security → WAF → Custom rules:** yalnız şu istekler geçsin, gerisi engellensin: `/takas` yoluna `POST` ve `OPTIONS`; `/donus` yoluna `GET` (LinkedIn dönüşü). `/donus`'u engellersen LinkedIn bağlantısı sessizce kırılır.

Bu kurallar Cloudflare hesabının planına göre değişebilir; panelde gördüğün adlarla eşleştir.

Aracın kodu günlük tutmaz. Ama LinkedIn köprüsünde giriş kodu adresin içinde gelir; Cloudflare'ın istek günlüğü (Observability) açıksa bu adres orada görünür. Kod tek kullanımlıktır (platform PKCE'yi zorluyorsa doğrulayıcı olmadan da işe yaramaz); yine de Worker ayarlarında **Observability**'yi kapatmanı öneririz.
