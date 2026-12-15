// Kartın altına yazılan hesap satırları. Yalnız kullanıcının kendi seçtiği, herkese açık olan bilgi basılır:
// kullanıcı adı ve WhatsApp numarası. Hesaplar ekranında görünen ad (`kim`) karta hiç girmez; çünkü orada
// e-posta, gerçek ad ya da platformun iç numarası olabilir.
import type { Baglanti, HesapId } from './kasa';

// Her platform adı kendi alıştığı biçimde yazılır: Instagram @ad, LinkedIn in/ad, Discord yalnız ad.
const KULLANICI_ADLI: [HesapId, string, string][] = [
  ['instagram', 'Instagram', '@'],
  ['tiktok', 'TikTok', '@'],
  ['youtube', 'YouTube', '@'],
  ['linkedin', 'LinkedIn', 'in/'],
  ['snapchat', 'Snapchat', '@'],
  ['discord', 'Discord', ''],
  ['telegram', 'Telegram', '@'],
];

/**
 * Kullanıcı adının tek kuralı: hem kaydederken hem karta basarken bu kullanılır. Uymuyorsa null.
 * Telegram 5-32 harf/rakam/alt çizgi; diğerleri harf, rakam, nokta, tire, alt çizgi (en çok 40).
 * Satır sonu, görünmez yön işareti, @ ve boşluk hiçbirinde geçmez.
 */
export function adDogrula(id: HesapId, ham?: string): string | null {
  const ad = (ham ?? '').trim().replace(/^@+/, '');
  if (id === 'telegram') return /^[A-Za-z][A-Za-z0-9_]{4,31}$/.test(ad) ? ad : null;
  return /^[\p{L}\p{N}._-]{1,40}$/u.test(ad) ? ad : null;
}

export function imzaSatirlari(b: Partial<Record<HesapId, Baglanti>>): string[] {
  const satirlar: string[] = [];
  for (const [id, ad, on] of KULLANICI_ADLI) {
    const k = adDogrula(id, b[id]?.kullanici);
    if (k) satirlar.push(`${ad} ${on}${k}`);
  }
  const numara = (b.whatsapp?.numara ?? '').trim();
  if (/^\+?\d{6,}$/.test(numara)) satirlar.push(`WhatsApp ${numara}`);
  return satirlar;
}
