// Kişinin yazdığı cümleyi karta çevirir ve onun üslubuyla konuşur. Cihazda çalışır, internet istemez.
import type { KartVerisi } from './Kart';
import type { Profil, Uslup } from './kasa';

const buyut = (s: string) => (s ? (s[0] === 'i' ? 'İ' : s[0] === 'ı' ? 'I' : s[0].toUpperCase()) + s.slice(1) : s);

/** Fiyat, indirim ya da kısa bir sayı varsa köşedeki etikete alır. */
function etiketAyikla(metin: string): [string, string] {
  const m = metin.match(/(%\s?\d{1,2}(\s?indirim)?|\d[\d.,]*\s?(TL|tl|lira|₺|\$|€|USD|EUR))/);
  if (!m || m.index === undefined) return [metin, ''];
  const temiz = (metin.slice(0, m.index) + metin.slice(m.index + m[0].length)).replace(/\s+([.,!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  return [temiz, m[0].replace(/\s?(tl|lira)$/i, ' TL').replace(/\s+/g, ' ')];
}

export function kartYap(metin: string, foto: string | null): KartVerisi {
  const [temiz, etiket] = etiketAyikla(metin.normalize('NFC').replace(/\s+/g, ' ').trim());
  // İlk cümle kısa ise başlık odur; uzunsa ilk birkaç kelime başlık, kalanı alt yazı.
  const cumle = temiz.match(/^(.+?[.!?])(\s|$)/);
  let baslik = cumle && cumle[1].length <= 42 ? cumle[1] : '';
  let alt = baslik ? temiz.slice(baslik.length).trim() : '';
  if (!baslik) {
    const k = temiz.split(' ');
    baslik = k.length > 6 ? k.slice(0, 4).join(' ') : temiz;
    alt = k.length > 6 ? k.slice(4).join(' ') : '';
  }
  return { baslik: buyut(baslik.replace(/[.]$/, '')) || 'Merhaba', alt: buyut(alt), etiket, foto, tasarim: foto ? 'foto' : 'renk' };
}

const SELAM: Record<Uslup, (ad: string) => string> = {
  samimi: (ad) => `Selam ${ad}.\nBugün ne paylaşıyoruz?`,
  resmi: (ad) => `Hoş geldiniz ${ad}.\nBugün ne paylaşmak istersiniz?`,
  esprili: (ad) => `Sahne senin ${ad}.\nNe anlatıyoruz?`,
  kisa: (ad) => `${ad}, ne paylaşalım?`,
};

export function dogumGunuMu(dogum: string, bugun = new Date()) {
  const m = dogum.match(/^\s*(\d{1,2})[./-](\d{1,2})/);
  return !!m && Number(m[1]) === bugun.getDate() && Number(m[2]) === bugun.getMonth() + 1;
}

export const selam = (p: Profil) =>
  dogumGunuMu(p.dogum) ? `İyi ki doğdun ${p.ad}!\nBugün ne paylaşalım?` : SELAM[p.uslup](p.ad || 'dostum');

/** Kişinin işine ve üslubuna göre hazır başlangıçlar. */
export function ornekler(p: Profil): string[] {
  const liste = p.uslup === 'resmi'
    ? ['Yeni çalışma saatlerimiz', 'Duyurumuzdur', 'Teşekkür ederiz']
    : p.uslup === 'esprili'
      ? ['Bugün kapı açık, kalbim de', 'Yenisi geldi, kaçırma', 'Bir teşekkür borçluyum']
      : ['Bugün açığız', 'Yeni bir şey var', 'Teşekkürler'];
  return dogumGunuMu(p.dogum) ? [`Bugün benim doğum günüm`, ...liste] : liste;
}

/** Paylaşırken panoya konan yazı. */
export function altYazi(k: KartVerisi, imza: string[]) {
  return [k.baslik, k.alt, k.etiket, '', ...imza].filter((s, i) => s || i === 3).join('\n').trim();
}
