// Kullanıcının her şeyi yalnız bu cihazda durur.
// iPhone: Anahtar Zinciri (yalnız bu cihaz; yedekten başka cihaza geçmez). Android: Keystore ile şifreli,
// uygulama yedeği kapalı (app.config.js: allowBackup false).
// Web: tarayıcının deposunda DÜZ durur; oradaki şifre yalnız ekranı kapatır.
// Bu dosyada internete çıkan hiçbir çağrı yok.
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { sozcukSuz } from './suzgec';

export { sozcukSuz };

export type Uslup = 'samimi' | 'resmi' | 'esprili' | 'kisa';
export type Profil = {
  ad: string;
  /** gg.aa.yyyy ya da gg.aa; boş olabilir. */
  dogum: string;
  /** Ne iş yapıyor, kim olduğunu kendi sözüyle. */
  is: string;
  uslup: Uslup;
  /** Bu uygulamadan ne bekliyor. */
  istek: string;
  /** Kartlarda kullanılacak ana renk. */
  renk: string;
};
type Sifre = { tuz: string; ozet: string };
type Deneme = { yanlis: number; bekle: number };

export const BOS_PROFIL: Profil = { ad: '', dogum: '', is: '', uslup: 'samimi', istek: '', renk: '#D9402B' };

const WEB = Platform.OS === 'web';
const EN_UZUN = 3600;
const ON = 'cepte.';
/** Yazılan her kaydın adı bu listede durur; telefonun kasası "hepsini listele" bilmediği için silerken buna bakarız. */
const KAYITLAR = 'kayitlar';
const AYAR: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const hamOku = async (k: string) => (WEB ? window.localStorage.getItem(ON + k) : SecureStore.getItemAsync(ON + k, AYAR));
const hamYaz = async (k: string, v: string) => (WEB ? window.localStorage.setItem(ON + k, v) : SecureStore.setItemAsync(ON + k, v, AYAR));
const hamSil = async (k: string) => (WEB ? window.localStorage.removeItem(ON + k) : SecureStore.deleteItemAsync(ON + k, AYAR));

// Kayıt listesine dokunan işler sırayla yürür; aynı anda iki yazma listeden bir adı düşürmesin.
let sira: Promise<unknown> = Promise.resolve();
const sirayla = <T,>(is: () => Promise<T>): Promise<T> => {
  const p = sira.then(is);
  sira = p.catch(() => undefined);
  return p;
};

async function kayitlariOku(): Promise<string[] | null> {
  const ham = await hamOku(KAYITLAR);
  if (!ham) return [];
  try {
    const d = JSON.parse(ham) as unknown;
    return Array.isArray(d) ? d.filter((k): k is string => typeof k === 'string') : null;
  } catch { return null; }
}

const oku = hamOku;
// Önce adı listeye yazarız, sonra kaydı: yarıda kalırsa listede adı olmayan kayıt kalmaz.
const yaz = (k: string, v: string) => sirayla(async () => {
  const liste = await kayitlariOku();
  // Liste var ama okunamıyorsa üstüne yazmayız; yoksa eski kayıtların adını kaybederdik.
  if (liste === null && (await hamOku(KAYITLAR)) !== null) throw new Error('kayıt listesi bozuk');
  if (!liste?.includes(k)) await hamYaz(KAYITLAR, JSON.stringify([...(liste ?? []), k]));
  await hamYaz(k, v);
});
const sil = (k: string) => sirayla(async () => {
  await hamSil(k);
  const liste = await kayitlariOku();
  if (liste?.includes(k)) await hamYaz(KAYITLAR, JSON.stringify(liste.filter((x) => x !== k)));
});

const ozetle = (tuz: string, sifre: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${tuz}:${sifre}`);

const cozumle = <T,>(ham: string | null): T | null => {
  try { return ham ? (JSON.parse(ham) as T) : null; } catch { return null; }
};

/** Şifre kaydı yoksa false. Kayıt var ama okunamıyorsa hata: "kurulu değil" sayıp üstüne yazmayalım. */
export async function kurulduMu() {
  const ham = await oku('sifre');
  if (!ham) return false;
  const s = cozumle<Sifre>(ham);
  if (!s || typeof s.tuz !== 'string' || typeof s.ozet !== 'string') throw new Error('şifre kaydı okunamadı');
  return true;
}

export async function profilOku(): Promise<Profil> {
  // Bozuk ya da eski biçimli kayıt ekranı çökertmesin: yazı olmayan alan boşa döner.
  const kayit = cozumle<Record<string, unknown>>(await oku('profil')) ?? {};
  const p = { ...BOS_PROFIL };
  for (const k of Object.keys(p) as (keyof Profil)[]) if (typeof kayit[k] === 'string') (p as Record<string, string>)[k] = kayit[k] as string;
  if (!['samimi', 'resmi', 'esprili', 'kisa'].includes(p.uslup)) p.uslup = 'samimi';
  if (!/^#[0-9a-f]{6}$/i.test(p.renk)) p.renk = BOS_PROFIL.renk;
  return p;
}

export async function profilYaz(p: Profil) {
  await yaz('profil', JSON.stringify(p));
  // Safari uzun süre açılmayan sitenin kaydını silebilir; kalıcı tutmasını isteriz.
  if (WEB) await navigator.storage?.persist?.().catch(() => false);
}

export async function sifreKoy(sifre: string) {
  const tuz = Crypto.randomUUID();
  await yaz('sifre', JSON.stringify({ tuz, ozet: await ozetle(tuz, sifre) }));
  await sil('deneme');
}

/** Kaç saniye beklemesi gerektiğini söyler; 0 ise deneyebilir. */
export async function beklemeSuresi() {
  const d = cozumle<Deneme>(await oku('deneme'));
  if (!d || typeof d.bekle !== 'number') return 0;
  const kalan = Math.ceil((d.bekle - Date.now()) / 1000);
  if (kalan <= EN_UZUN) return Math.max(0, kalan);
  // Saat oynatılmış: sahibi yıllarca kilitli kalmasın, bekleme bir saatten yeniden başlasın.
  await yaz('deneme', JSON.stringify({ ...d, bekle: Date.now() + EN_UZUN * 1000 }));
  return EN_UZUN;
}

// Denemeler tek tek yürür: aynı anda girilen yanlışların hepsi sayılır.
let denemeSirasi: Promise<unknown> = Promise.resolve();
export function sifreDogruMu(sifre: string): Promise<boolean> {
  const p = denemeSirasi.then(() => sifreDene(sifre));
  denemeSirasi = p.catch(() => undefined);
  return p;
}

async function sifreDene(sifre: string) {
  if ((await beklemeSuresi()) > 0) return false;
  const kayit = cozumle<Sifre>(await oku('sifre'));
  if (kayit && (await ozetle(kayit.tuz, sifre)) === kayit.ozet) {
    await sil('deneme');
    return true;
  }
  // Beş yanlıştan sonra her yanlışta bekleme uzar: 30 sn, 1 dk, 2 dk... en çok 1 saat.
  const yanlis = (cozumle<Deneme>(await oku('deneme'))?.yanlis ?? 0) + 1;
  const sure = yanlis < 5 ? 0 : Math.min(EN_UZUN, 30 * 2 ** (yanlis - 5));
  await yaz('deneme', JSON.stringify({ yanlis, bekle: Date.now() + sure * 1000 }));
  return false;
}

// ---- Telefondaki modelin çıkardığı üslup ve tema profili. Yalnız bu cihazda durur. ----
export type Tema = 'sicak' | 'sade' | 'canli' | 'defter' | 'gece';
export const TEMALAR: readonly Tema[] = ['sicak', 'sade', 'canli', 'defter', 'gece'];
export type ZekaProfili = { ozet: string; sozluk: string[]; kacin: string[]; tema: Tema; ornekler: string[] };

export async function zekaProfiliOku(): Promise<ZekaProfili | null> {
  const z = cozumle<Record<string, unknown>>(await oku('zeka'));
  if (!z || typeof z.ozet !== 'string' || !TEMALAR.includes(z.tema as Tema)) return null;
  // Okurken de budarız: elle bozulmuş kayıt modele uzun metin sokmasın.
  const liste = (x: unknown, adet: number, uzun: number) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string').map((s) => s.slice(0, uzun)).slice(0, adet) : []);
  // Sözlük ve kaçınılacaklar modelin talimatına girer: yalnız tek kelimeler, vaat yok.
  return { ozet: z.ozet.slice(0, 160), sozluk: sozcukSuz(z.sozluk, 8), kacin: sozcukSuz(z.kacin, 5), tema: z.tema as Tema, ornekler: liste(z.ornekler, 3, 42) };
}
export const zekaProfiliYaz = (z: ZekaProfili) => yaz('zeka', JSON.stringify(z));

// Profil çıkarmak yarım dakika sürebilir. Bu sırada silme olursa geç gelen sonuç geri yazılmasın diye
// her silmede nesil artar; yazan, başladığı nesli verir.
let nesil = 0;
export const profilNesli = () => nesil;
export async function zekaProfiliYazEger(baslangic: number, z: ZekaProfili) {
  if (baslangic !== nesil) return false;
  await zekaProfiliYaz(z);
  return true;
}
export async function zekaProfiliSil() {
  nesil++;
  await sil('zeka');
}

// ---- Bağlı hesaplar. Platformun verdiği erişim anahtarı SAKLANMAZ; şifre hiç gelmez. ----
export type Baglanti = {
  /** Yalnız bu cihazın Hesaplar ekranında görünen ad. Karta basılmaz. */
  kim: string;
  zaman: number;
  /** Kullanıcı adı (ör. Instagram'daki @ad); varsa karta basılabilir. */
  kullanici?: string;
  /** WhatsApp numarası. */
  numara?: string;
};
export const HESAP_IDLERI = ['google', 'youtube', 'facebook', 'instagram', 'tiktok', 'linkedin', 'snapchat', 'discord', 'whatsapp', 'telegram'] as const;
export type HesapId = (typeof HESAP_IDLERI)[number];

/** Yalnız izinli alanları alır; anahtar gibi başka bir alan gelirse yazılmaz. */
function izinliAlanlar(b: unknown): Baglanti | null {
  if (!b || typeof b !== 'object') return null;
  const x = b as Record<string, unknown>;
  if (typeof x.kim !== 'string' || typeof x.zaman !== 'number') return null;
  const t: Baglanti = { kim: x.kim, zaman: x.zaman };
  if (typeof x.kullanici === 'string') t.kullanici = x.kullanici;
  if (typeof x.numara === 'string') t.numara = x.numara;
  return t;
}

export async function baglantilariOku(): Promise<Partial<Record<HesapId, Baglanti>>> {
  const sonuc: Partial<Record<HesapId, Baglanti>> = {};
  for (const id of HESAP_IDLERI) {
    const ham = cozumle<Record<string, unknown>>(await oku(`hesap.${id}`));
    const b = izinliAlanlar(ham);
    if (!b) continue;
    sonuc[id] = b;
    // Eski sürüm anahtarı da yazmış olabilir; görürsek temiz haliyle yeniden yazarız.
    if (ham && Object.keys(ham).some((k) => !(k in b))) await yaz(`hesap.${id}`, JSON.stringify(b)).catch(() => {});
  }
  return sonuc;
}
export async function baglantiYaz(id: HesapId, b: Baglanti) {
  const t = izinliAlanlar(b);
  if (!t) throw new Error('bağlantı kaydı eksik');
  await yaz(`hesap.${id}`, JSON.stringify(t));
}
export const baglantiSil = (id: HesapId) => sil(`hesap.${id}`);

// ---- Geri bildirim bürosu. Anahtar Zinciri uzun kaydı sevmez; her yorum kendi kutusunda durur. ----
export type Yorum = { id: string; zaman: number; metin: string; gitti: boolean };
export const EN_COK_YORUM = 40;
const kutu = (id: string) => `yorum.${id}`;

async function dizinOku(): Promise<string[]> {
  const ham = await oku('yorumlar');
  if (!ham) return [];
  const d = cozumle<unknown>(ham);
  // Bozuk dizini "boş" saymayız; üstüne yazıp eski yorumları kaybederdik.
  if (!Array.isArray(d)) throw new Error('yorum dizini bozuk');
  return d.filter((k): k is string => typeof k === 'string');
}

export async function yorumlariOku(): Promise<Yorum[]> {
  const hepsi = await Promise.all((await dizinOku()).map(async (id) => cozumle<Yorum>(await oku(kutu(id)))));
  return hepsi.filter((y): y is Yorum => !!y && typeof y.id === 'string' && typeof y.metin === 'string' && typeof y.zaman === 'number');
}

export async function yorumEkle(metin: string) {
  const y: Yorum = { id: Crypto.randomUUID(), zaman: Date.now(), metin, gitti: false };
  // Önce dizin, sonra kutu: yarıda kalırsa silinemeyen sahipsiz yorum oluşmasın.
  const eski = await dizinOku();
  await yaz('yorumlar', JSON.stringify([y.id, ...eski]));
  try { await yaz(kutu(y.id), JSON.stringify(y)); } catch (e) { await yaz('yorumlar', JSON.stringify(eski)); throw e; }
  return yorumlariOku();
}

export async function yorumSil(id: string) {
  await sil(kutu(id));
  await yaz('yorumlar', JSON.stringify((await dizinOku()).filter((k) => k !== id)));
  return yorumlariOku();
}

export async function yorumlariGonderildiYap(idler: string[]) {
  for (const y of await yorumlariOku()) if (idler.includes(y.id)) await yaz(kutu(y.id), JSON.stringify({ ...y, gitti: true }));
  return yorumlariOku();
}

/**
 * Bu uygulamanın cihazdaki bütün kayıtlarını siler. Bir kayıt silinemezse hata fırlatır;
 * çağıran "silindi" deyip devam etmemeli.
 */
export async function herSeyiSil() {
  nesil++;
  if (WEB) {
    Object.keys(window.localStorage).filter((k) => k.startsWith(ON)).forEach((k) => window.localStorage.removeItem(k));
    if (Object.keys(window.localStorage).some((k) => k.startsWith(ON))) throw new Error('silinemeyen kayıt kaldı');
    return;
  }
  await sirayla(async () => {
    // Kayıt listesi, bilinen sabit adlar ve (okunabiliyorsa) yorum dizini birleşir; biri bozuksa öbürleri yeter.
    const adlar = new Set<string>([...HESAP_IDLERI.map((id) => `hesap.${id}`), 'yorumlar', 'sifre', 'profil', 'deneme', 'zeka']);
    for (const k of (await kayitlariOku()) ?? []) adlar.add(k);
    for (const id of await dizinOku().catch(() => [] as string[])) adlar.add(kutu(id));
    await Promise.all([...adlar].map(hamSil));
    // Liste en son silinir: arada bir hata olursa bir daha denendiğinde adlar hâlâ bulunur.
    await hamSil(KAYITLAR);
  });
}
