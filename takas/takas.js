// Cepte takas aracı (isteğe bağlı). Cloudflare Worker olarak çalışır.
//
// Neden var: Instagram ve TikTok (ve web'deki Google), giriş kodunu erişim anahtarına çevirirken
// GİZLİ ANAHTAR (client secret) ister. Gizli anahtar uygulamanın içine konamaz; o yüzden bu küçük
// aracı UYGULAMAYI YAYINLAYAN KİŞİ kendi hesabında kurar.
//
// Ne yapar: Uygulamadan gelen tek kullanımlık kodu, gizli anahtarı ekleyerek platforma iletir ve
// platformun cevabını aynen geri verir. HİÇBİR ŞEY SAKLAMAZ, KAYIT TUTMAZ.
//
// Dürüst not: Kod ve platformun verdiği erişim anahtarı bu araçtan GEÇER. Aracı işleten kişi isterse
// kodu değiştirip bunları görebilir. Bu yüzden kullanıcı yalnız güvendiği yayıncının uygulamasını kullanmalı.
//
// Ortam değişkenleri (Worker ayarlarında "secret" olarak):
//   IZINLI_KOKEN        Uygulamanın web adresi, ör. https://cepte.ornek.dev  (virgülle birden çok)
//   IZINLI_DONUS        İzinli dönüş adresleri, ör. https://cepte.ornek.dev/,cepte://baglandi
//                       Listede olmayan adres platforma hiç gönderilmez. Boşsa hiçbir istek geçmez.
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
//   INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET
//   TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET

const PLATFORMLAR = {
  google: { adres: 'https://oauth2.googleapis.com/token', kimlik: 'GOOGLE_CLIENT_ID', gizli: 'GOOGLE_CLIENT_SECRET', kimlikAdi: 'client_id' },
  youtube: { adres: 'https://oauth2.googleapis.com/token', kimlik: 'GOOGLE_CLIENT_ID', gizli: 'GOOGLE_CLIENT_SECRET', kimlikAdi: 'client_id' },
  instagram: { adres: 'https://api.instagram.com/oauth/access_token', kimlik: 'INSTAGRAM_APP_ID', gizli: 'INSTAGRAM_APP_SECRET', kimlikAdi: 'client_id' },
  tiktok: { adres: 'https://open.tiktokapis.com/v2/oauth/token/', kimlik: 'TIKTOK_CLIENT_KEY', gizli: 'TIKTOK_CLIENT_SECRET', kimlikAdi: 'client_key' },
};

const EN_BUYUK_GOVDE = 4096;

const liste = (metin) => (metin || '').split(',').map((s) => s.trim()).filter(Boolean);

/** Gövdeyi parça parça okur; sınırı geçince okumayı keser. Boyu başlıktan değil, gelen veriden ölçer. */
async function govdeOku(istek) {
  if (!istek.body) return '';
  const okuyucu = istek.body.getReader();
  const parcalar = [];
  let boy = 0;
  for (;;) {
    const { done, value } = await okuyucu.read();
    if (done) break;
    boy += value.byteLength;
    if (boy > EN_BUYUK_GOVDE) {
      await okuyucu.cancel().catch(() => {});
      return null;
    }
    parcalar.push(value);
  }
  const hepsi = new Uint8Array(boy);
  let yer = 0;
  for (const p of parcalar) { hepsi.set(p, yer); yer += p.byteLength; }
  return new TextDecoder().decode(hepsi);
}

function basliklar(istek, env) {
  const koken = istek.headers.get('Origin') || '';
  const izinli = liste(env.IZINLI_KOKEN);
  const b = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  // Yerel uygulamalar Origin göndermez; tarayıcıdan gelen yalnız izinli adresten kabul edilir.
  if (koken && izinli.includes(koken)) Object.assign(b, { 'Access-Control-Allow-Origin': koken, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' });
  return { b, koken, izinli: !koken || izinli.includes(koken) };
}

const cevap = (veri, durum, b) => new Response(JSON.stringify(veri), { status: durum, headers: b });

export default {
  async fetch(istek, env) {
    const { b, izinli } = basliklar(istek, env);
    const yol = new URL(istek.url).pathname;
    if (istek.method === 'OPTIONS') return new Response(null, { status: izinli ? 204 : 403, headers: b });
    if (istek.method !== 'POST' || yol !== '/takas') return cevap({ error: 'bulunamadi' }, 404, b);
    if (!izinli) return cevap({ error: 'izinsiz_koken' }, 403, b);
    if (Number(istek.headers.get('Content-Length') || 0) > EN_BUYUK_GOVDE) return cevap({ error: 'cok_buyuk' }, 413, b);

    let ham;
    try { ham = await govdeOku(istek); } catch { return cevap({ error: 'bozuk_istek' }, 400, b); }
    if (ham === null) return cevap({ error: 'cok_buyuk' }, 413, b);
    let g;
    try { g = JSON.parse(ham); } catch { return cevap({ error: 'bozuk_istek' }, 400, b); }
    if (!g || typeof g !== 'object') return cevap({ error: 'bozuk_istek' }, 400, b);
    // Yalnız listede kendi adıyla duran platform; "__proto__", "toString" gibi miras adlar geçmez.
    const p = typeof g.saglayici === 'string' && Object.hasOwn(PLATFORMLAR, g.saglayici) ? PLATFORMLAR[g.saglayici] : null;
    const metin = (x) => typeof x === 'string' && x.length > 0 && x.length < 2048;
    if (!p || !metin(g.code) || !metin(g.code_verifier) || !metin(g.redirect_uri)) return cevap({ error: 'eksik_alan' }, 400, b);
    // Origin'siz (yerel uygulama) istekte de geçerli: yalnız yayıncının izin verdiği dönüş adresleri.
    if (!liste(env.IZINLI_DONUS).includes(g.redirect_uri)) return cevap({ error: 'izinsiz_donus' }, 400, b);
    if (!env[p.kimlik] || !env[p.gizli]) return cevap({ error: 'platform_kurulmadi' }, 501, b);

    const govde = new URLSearchParams({
      [p.kimlikAdi]: env[p.kimlik],
      client_secret: env[p.gizli],
      grant_type: 'authorization_code',
      code: g.code,
      code_verifier: g.code_verifier,
      redirect_uri: g.redirect_uri,
    });
    // Platform redirect_uri'yi kendi kayıtlı listesine göre doğrular; yanlış adres reddedilir.
    const r = await fetch(p.adres, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: govde });
    const veri = await r.json().catch(() => ({ error: 'platform_cevabi_okunamadi' }));
    // TikTok ve Instagram cevabı farklı yerlerde döner; uygulama tek biçim görsün.
    const d = Array.isArray(veri.data) ? veri.data[0] || {} : veri.data && typeof veri.data === 'object' ? veri.data : veri;
    // ERİŞİM ANAHTARI UYGULAMAYA GERİ VERİLMEZ. Uygulama yalnız "bağlandı" bilgisini ve kimliği kullanır;
    // böylece çalınmış bir kodla bu araçtan anahtar alınamaz.
    const basarili = r.ok && typeof d.access_token === 'string' && d.access_token.length > 0;
    const ozet = basarili
      ? { ok: true, id_token: d.id_token, user_id: d.user_id, open_id: d.open_id }
      : { ok: false, error: d.error || veri.error_message || `platform_${r.status}` };
    return cevap(ozet, basarili ? 200 : 400, b);
  },
};
