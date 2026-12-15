// Kabul testi: kartın altına yazılan imza. Olmaması gerekeni de test ederiz.
import { imzaSatirlari } from '../src/imza';

test('e-posta ve anlamsız kimlik karta asla basılmaz', () => {
  const satirlar = imzaSatirlari({
    google: { kim: 'deniz@ornek.com', zaman: 1 },
    youtube: { kim: 'deniz@ornek.com', zaman: 1 },
    tiktok: { kim: 'Bağlı', zaman: 1 },
    instagram: { kim: '#17841400000000', zaman: 1 },
    facebook: { kim: 'Deniz Yılmaz', zaman: 1 },
  });
  expect(satirlar).toEqual([]);
  expect(satirlar.join(' ')).not.toMatch(/@\S+\.\S+/);
});

test('kullanıcı adı ve WhatsApp numarası imzaya girer', () => {
  expect(imzaSatirlari({
    instagram: { kim: '#1784', kullanici: 'deniz.kahve', zaman: 1 },
    whatsapp: { kim: '+905321112233', numara: '+905321112233', zaman: 1 },
  })).toEqual(['Instagram @deniz.kahve', 'WhatsApp +905321112233']);
});

test('kullanıcı adında e-posta gibi bir şey varsa yine basılmaz', () => {
  expect(imzaSatirlari({ tiktok: { kim: 'x', kullanici: 'deniz@ornek.com', zaman: 1 } })).toEqual([]);
});
