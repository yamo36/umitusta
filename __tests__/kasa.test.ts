// Kabul testi: cihazdaki depo. Gerçek Anahtar Zinciri yerine bellekte bir sözlük kullanılır.
const mockDepo = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'x',
  getItemAsync: async (k: string) => mockDepo.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => { mockDepo.set(k, v); },
  deleteItemAsync: async (k: string) => { mockDepo.delete(k); },
}));
jest.mock('expo-crypto', () => {
  const c = jest.requireActual('crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA256' },
    digestStringAsync: async (_: string, s: string) => c.createHash('sha256').update(s).digest('hex'),
    randomUUID: () => c.randomUUID(),
  };
});

import * as kasa from '../src/kasa';

beforeEach(() => mockDepo.clear());

test('bozuk şifre kaydı "kurulu değil" sayılmaz, okunamadı hatası verir', async () => {
  mockDepo.set('cepte.sifre', '{bozuk');
  await expect(kasa.kurulduMu()).rejects.toThrow();
});

test('kayıt hiç yoksa kurulu değil', async () => {
  await expect(kasa.kurulduMu()).resolves.toBe(false);
});

test('"Her şeyi sil" depoda tek bir kayıt bırakmaz, yorum dizini bozuk olsa bile', async () => {
  await kasa.profilYaz({ ...kasa.BOS_PROFIL, ad: 'Deniz' });
  await kasa.sifreKoy('2580');
  await kasa.baglantiYaz('whatsapp', { kim: '+905321112233', numara: '+905321112233', zaman: 1 });
  await kasa.yorumEkle('birinci');
  await kasa.yorumEkle('ikinci');
  await kasa.zekaProfiliYaz({ ozet: 'x', sozluk: [], kacin: [], tema: 'sade', ornekler: [] });
  mockDepo.set('cepte.yorumlar', 'bozuk-dizin');
  await kasa.herSeyiSil();
  expect([...mockDepo.keys()]).toEqual([]);
});

test('platformun verdiği erişim anahtarı cihazda saklanmaz', async () => {
  await kasa.baglantiYaz('google', { kim: 'Deniz', zaman: 1, erisim: 'GIZLI-ERISIM', yenile: 'GIZLI-YENILE' } as never);
  expect([...mockDepo.values()].join(' ')).not.toMatch(/GIZLI/);
});

describe('saat oynatılınca', () => {
  afterEach(() => jest.restoreAllMocks()); // ortamı değiştiren test, bitince geri koyar

  test('bekleme hiçbir zaman bir saati geçmez', async () => {
    await kasa.sifreKoy('2580');
    const simdi = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(simdi + 10 * 365 * 24 * 3600 * 1000);
    for (let i = 0; i < 9; i++) await kasa.sifreDogruMu('0000');
    jest.spyOn(Date, 'now').mockReturnValue(simdi);
    expect(await kasa.beklemeSuresi()).toBeLessThanOrEqual(3600);
  });

  test('aynı anda girilen beş yanlış şifrenin hepsi sayılır', async () => {
    await kasa.sifreKoy('2580');
    await Promise.all(Array.from({ length: 5 }, () => kasa.sifreDogruMu('0000')));
    expect(await kasa.beklemeSuresi()).toBeGreaterThan(0);
  });

  test('saat ileri alınmadan beş yanlıştan sonra bekletir', async () => {
    await kasa.sifreKoy('2580');
    for (let i = 0; i < 5; i++) await kasa.sifreDogruMu('0000');
    expect(await kasa.beklemeSuresi()).toBeGreaterThan(0);
    expect(await kasa.sifreDogruMu('2580')).toBe(false);
  });
});

test('profil çıkarılırken "Her şeyi sil" denirse geç gelen profil geri yazılmaz', async () => {
  const nesil = kasa.profilNesli();
  await kasa.herSeyiSil();
  await kasa.zekaProfiliYazEger(nesil, { ozet: 'x', sozluk: [], kacin: [], tema: 'sade', ornekler: [] });
  expect(await kasa.zekaProfiliOku()).toBeNull();
});
