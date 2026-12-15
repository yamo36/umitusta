// Model çıktısına karşı korkuluk. Model kullanıcının adına bir şey vaat etmesin, profil listesine talimat girmesin.
// Bu bir kara liste: her uydurmayı yakalayamaz. Yanılırsa güvenli tarafa (kurallarla yazmaya) düşer.

const TR: Record<string, string> = { ı: 'i', i: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };

/**
 * Karşılaştırma için düzler: biçim farklarını giderir (tam genişlik rakam), birleşen işaretleri ve görünmez
 * harfleri atar, büyük/küçük ve Türkçe harf farkını kaldırır ("INDIRIM", "İndirim", "indirim" aynı olur).
 */
export const duzle = (s: string) =>
  s.normalize('NFKC')
    .replace(/\p{Cf}|[͏ᅟᅠ឴឵᠎ㅤ︀-️ﾠ]/gu, '')
    .toLowerCase()
    .replace(/[ıişğüöçâîû]/g, (h) => TR[h] ?? h)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '');

const kelimeler = (s: string) => duzle(s).split(/[^\p{L}\p{N}%]+/u).filter(Boolean);
const sayilar = (s: string) => duzle(s).match(/\p{Nd}+/gu) ?? [];

/** Sayı anlatan kelimeler (düzlenmiş yazımla). Kısalar yalnız tam eşleşir, ekli biçimleri ayrıca yazılı. */
const SAYI_TAM = ['on', 'kat', 'yuz', 'bin', 'iki', 'uc', 'tek'];
const SAYI_KOK = ['yari', 'ceyrek', 'katı', 'kati', 'yuzde', 'dort', 'bes', 'alti', 'yedi', 'sekiz', 'dokuz', 'yirmi', 'otuz', 'kirk', 'elli', 'altmis', 'yetmis', 'seksen', 'doksan', 'milyon', 'milyar',
  'binlerce', 'yuzlerce', 'onlarca', 'milyonlarca', 'ikisi', 'ikili', 'ikinci', 'uclu', 'ucu', 'dortlu', 'cift', 'birkac', 'birinci', 'tekli'];

/** Vaat ve zaman kelimelerinin kökleri (düzlenmiş yazımla): cümlede yoksa modelin eklemesine izin yok. */
export const VAAT = ['bedava', 'beles', 'bedelsiz', 'ucretsiz', 'parasiz', 'indirim', 'ucuz', 'hediye', 'kampanya', 'garanti', 'sinirsiz', 'promosyon', 'ikram', 'firsat', 'cekilis', 'kazan', 'odul', 'taksit', 'iade', 'puan', 'yarin', 'bugun', 'son gun', 'hafta sonu', 'acil', 'sinirli'];

const sayiSozleri = (k: string[]) => k.filter((t) => SAYI_TAM.includes(t) || SAYI_KOK.some((w) => t.startsWith(w)));

/** Latin dışı harf (Kiril, Yunan...) Türkçe kartta beklenmez; harf karıştırma hilesine karşı. */
const latinDisi = (s: string) => /[^\p{Script=Latin}\P{L}]/u.test(s.normalize('NFKC'));

/** Model çıktısında kullanıcının cümlesinde geçmeyen bir sayı, sayı sözü, yüzde ya da vaat var mı? */
export function uydurmaVar(cikti: string, cumle: string): boolean {
  if (latinDisi(cikti) && !latinDisi(cumle)) return true;
  const a = duzle(cikti);
  const b = duzle(cumle);
  const bSayi = new Set(sayilar(cumle));
  if (sayilar(cikti).some((s) => !bSayi.has(s))) return true;
  const bSoz = new Set(sayiSozleri(kelimeler(cumle)));
  if (sayiSozleri(kelimeler(cikti)).some((t) => !bSoz.has(t))) return true;
  if (a.includes('%') && !b.includes('%') && !b.includes('yuzde')) return true;
  return VAAT.some((v) => a.includes(v) && !b.includes(v));
}

/** Profil kelime listesi: yalnız tek, kısa, Latin harfli kelimeler; vaat kelimesi olamaz. */
export function sozcukSuz(liste: unknown, adet = 8): string[] {
  if (!Array.isArray(liste)) return [];
  return liste
    .filter((s): s is string => typeof s === 'string')
    .map((s) => s.normalize('NFKC').trim().toLocaleLowerCase('tr'))
    .filter((s) => /^\p{Script=Latin}{2,20}$/u.test(s) && !VAAT.some((v) => duzle(s).includes(v)))
    .slice(0, adet);
}
