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
