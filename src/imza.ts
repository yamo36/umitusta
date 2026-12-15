// Kartın altına yazılan hesap satırları. Yalnız kullanıcının kendi seçtiği, herkese açık olan bilgi basılır:
// kullanıcı adı ve WhatsApp numarası. Hesaplar ekranında görünen ad (`kim`) karta hiç girmez; çünkü orada
// e-posta, gerçek ad ya da platformun iç numarası olabilir.
import type { Baglanti, HesapId } from './kasa';

const KULLANICI_ADLI: [HesapId, string][] = [
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['youtube', 'YouTube'],
];

/** Kullanıcı adını karta yazılacak biçime getirir; boşsa ya da e-postaya benziyorsa boş döner. */
function kullaniciAdi(ham?: string): string {
  const ad = (ham ?? '').trim().replace(/^@+/, '');
  if (!ad || ad.includes('@')) return '';
  return ad;
}

export function imzaSatirlari(b: Partial<Record<HesapId, Baglanti>>): string[] {
  const satirlar: string[] = [];
  for (const [id, ad] of KULLANICI_ADLI) {
    const k = kullaniciAdi(b[id]?.kullanici);
    if (k) satirlar.push(`${ad} @${k}`);
  }
  const numara = (b.whatsapp?.numara ?? '').trim();
  if (/^\+?\d{6,}$/.test(numara)) satirlar.push(`WhatsApp ${numara}`);
  return satirlar;
}
