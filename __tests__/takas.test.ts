/** @jest-environment node */
// Kabul testi: isteğe bağlı takas aracı. Platforma gerçekten gidilmez; fetch sahte.
import takas from '../takas/takas';

const ENV = {
  IZINLI_KOKEN: 'https://cepte.ornek.dev',
  IZINLI_DONUS: 'https://cepte.ornek.dev/,cepte://baglandi',
  INSTAGRAM_APP_ID: 'IG-ID',
  INSTAGRAM_APP_SECRET: 'IG-GIZLI',
};
const govde = (g: Record<string, unknown>) => JSON.stringify({ saglayici: 'instagram', code: 'KOD', code_verifier: 'DOGRULAYICI', redirect_uri: 'cepte://baglandi', ...g });
const istek = (body: BodyInit, basliklar: Record<string, string> = {}) =>
  new Request('https://takas.ornek.dev/takas', { method: 'POST', headers: { 'Content-Type': 'application/json', ...basliklar }, body, duplex: 'half' } as RequestInit);

const gercekFetch = global.fetch;
let giden: { url: string; body: string } | null;
beforeEach(() => {
  giden = null;
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    giden = { url: String(url), body: String(init?.body) };
    return new Response(JSON.stringify({ access_token: 'TOKEN', user_id: 42 }), { status: 200 });
  }) as typeof fetch;
});
afterAll(() => { global.fetch = gercekFetch; });

test('doğru istekte platforma gizli anahtarla gider ama erişim anahtarını uygulamaya geri VERMEZ', async () => {
  const r = await takas.fetch(istek(govde({})), ENV);
  expect(r.status).toBe(200);
  const c = await r.json();
  expect(c.ok).toBe(true);
  expect(c.user_id).toBe(42);
  expect(JSON.stringify(c)).not.toMatch(/TOKEN|access_token|refresh_token/);
  expect(giden?.url).toBe('https://api.instagram.com/oauth/access_token');
  expect(giden?.body).toContain('client_secret=IG-GIZLI');
});

test('Instagram\'ın dizi içinde dönen cevabını da okur', async () => {
  global.fetch = jest.fn(async () => new Response(JSON.stringify({ data: [{ access_token: 'TOKEN', user_id: 7 }] }), { status: 200 })) as typeof fetch;
  const c = await (await takas.fetch(istek(govde({})), ENV)).json();
  expect(c).toMatchObject({ ok: true, user_id: 7 });
});

test.each(['__proto__', 'toString', 'constructor', 'yok'])('tanımadığı platformu (%s) reddeder, platforma gitmez', async (s) => {
  const r = await takas.fetch(istek(govde({ saglayici: s })), ENV);
  expect(r.status).toBeGreaterThanOrEqual(400);
  expect(giden).toBeNull();
});

test('izin listesinde olmayan dönüş adresini reddeder', async () => {
  const r = await takas.fetch(istek(govde({ redirect_uri: 'https://kotu.ornek/' })), ENV);
  expect(r.status).toBeGreaterThanOrEqual(400);
  expect(giden).toBeNull();
});

test('izinsiz web adresinden geleni reddeder', async () => {
  const r = await takas.fetch(istek(govde({}), { Origin: 'https://kotu.ornek' }), ENV);
  expect(r.status).toBe(403);
  expect(giden).toBeNull();
});

test('boyu başlıkta yazmayan büyük gövdeyi okumadan keser', async () => {
  const parca = new TextEncoder().encode('x'.repeat(1024));
  let gonderilen = 0;
  const akis = new ReadableStream({
    pull(c) { if (gonderilen >= 1024 * 1024) { c.close(); return; } gonderilen += parca.length; c.enqueue(parca); },
  });
  const r = await takas.fetch(istek(akis as unknown as BodyInit), ENV);
  expect(r.status).toBe(413);
  expect(gonderilen).toBeLessThan(64 * 1024);
  expect(giden).toBeNull();
});

// ---- LinkedIn ve telefona geri dönüş köprüsü ----
const ENV_LI = { ...ENV, IZINLI_DONUS: 'https://cepte.ornek.dev/,cepte://baglandi,https://takas.ornek.dev/donus', LINKEDIN_CLIENT_ID: 'LI-ID', LINKEDIN_CLIENT_SECRET: 'LI-GIZLI', UYGULAMA_DONUS: 'cepte://baglandi' };

test('LinkedIn kodu gizli anahtarla çevrilir, anahtar geri verilmez', async () => {
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    giden = { url: String(url), body: String(init?.body) };
    return new Response(JSON.stringify({ access_token: 'TOKEN', id_token: 'a.b.c' }), { status: 200 });
  }) as typeof fetch;
  const r = await takas.fetch(istek(govde({ saglayici: 'linkedin', redirect_uri: 'https://takas.ornek.dev/donus' })), ENV_LI);
  const c = await r.json();
  expect(c).toMatchObject({ ok: true, id_token: 'a.b.c' });
  expect(JSON.stringify(c)).not.toMatch(/TOKEN/);
  expect(giden?.url).toBe('https://www.linkedin.com/oauth/v2/accessToken');
  expect(giden?.body).toContain('client_secret=LI-GIZLI');
});

const donus = (q: string) => new Request(`https://takas.ornek.dev/donus${q}`, { method: 'GET' });

test('köprü yalnız kod, durum ve hatayı uygulamaya geri yollar', async () => {
  const r = await takas.fetch(donus('?code=KOD&state=DURUM&gizli=x&redirect=https://kotu.ornek'), ENV_LI);
  expect(r.status).toBe(302);
  const yer = r.headers.get('Location') ?? '';
  expect(yer.startsWith('cepte://baglandi?')).toBe(true);
  const q = new URLSearchParams(yer.split('?')[1]);
  expect(Object.fromEntries(q)).toEqual({ code: 'KOD', state: 'DURUM' });
  expect(global.fetch).not.toHaveBeenCalled();
});

test('köprü ayarlanmadıysa hiçbir yere yönlendirmez', async () => {
  const { UYGULAMA_DONUS, ...eksik } = ENV_LI;
  const r = await takas.fetch(donus('?code=KOD&state=D'), eksik);
  expect(r.status).toBe(501);
  expect(r.headers.get('Location')).toBeNull();
});

test('köprü uygulama adresi yerine web adresine yönlendirilecek gibi ayarlanırsa çalışmaz', async () => {
  const r = await takas.fetch(donus('?code=KOD&state=D'), { ...ENV_LI, UYGULAMA_DONUS: 'https://kotu.ornek/x' });
  expect(r.status).toBe(501);
});

test('köprü platformun hatasını da iletir, aşırı uzun değeri düşürür', async () => {
  const r = await takas.fetch(donus(`?error=access_denied&state=D&error_description=${'x'.repeat(3000)}`), ENV_LI);
  const q = new URLSearchParams((r.headers.get('Location') ?? '').split('?')[1]);
  expect(Object.fromEntries(q)).toEqual({ error: 'access_denied', state: 'D' });
});

test('köprü kod ya da hata yoksa yönlendirmez', async () => {
  const r = await takas.fetch(donus(''), ENV_LI);
  expect(r.status).toBe(400);
  expect(r.headers.get('Location')).toBeNull();
});

test.each(['intent://x#Intent;end', 'javascript:alert(1)', 'HTTPS://kotu.ornek'])('köprü hedefi %s olamaz', async (h) => {
  const r = await takas.fetch(donus('?code=K&state=D'), { ...ENV_LI, UYGULAMA_DONUS: h });
  expect(r.status).toBe(501);
});

test('köprü hedefi izinli dönüş listesinde değilse çalışmaz', async () => {
  const r = await takas.fetch(donus('?code=K&state=D'), { ...ENV_LI, UYGULAMA_DONUS: 'x-safari-https://kotu.ornek/x' });
  expect(r.status).toBe(501);
});

test('istek sınırı bağlıysa aşan istek platforma gitmeden reddedilir', async () => {
  const SINIR = { limit: jest.fn(async () => ({ success: false })) };
  const r = await takas.fetch(istek(govde({}), { 'CF-Connecting-IP': '203.0.113.9' }), { ...ENV, SINIR });
  expect(r.status).toBe(429);
  expect(SINIR.limit).toHaveBeenCalledWith({ key: '203.0.113.9' });
  expect(global.fetch).not.toHaveBeenCalled();
});
