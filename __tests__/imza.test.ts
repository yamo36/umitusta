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

test('Telegram, Discord, Snapchat ve LinkedIn adları imzaya kendi biçimiyle girer', () => {
  expect(imzaSatirlari({
    linkedin: { kim: 'x', kullanici: 'deniz-yilmaz', zaman: 1 },
    snapchat: { kim: 'x', kullanici: 'deniz.k', zaman: 1 },
    discord: { kim: 'x', kullanici: 'deniz_k', zaman: 1 },
    telegram: { kim: '@denizkahve', kullanici: 'denizkahve', zaman: 1 },
  })).toEqual(['LinkedIn in/deniz-yilmaz', 'Snapchat @deniz.k', 'Discord deniz_k', 'Telegram @denizkahve']);
});

test('bozuk ya da elle değiştirilmiş kayıttaki ad karta basılmaz', () => {
  expect(imzaSatirlari({
    instagram: { kim: 'x', kullanici: 'ad\nYeni satır', zaman: 1 },
    tiktok: { kim: 'x', kullanici: 'a'.repeat(80), zaman: 1 },
    linkedin: { kim: 'x', kullanici: 'deniz\u202Ekotu', zaman: 1 },
    telegram: { kim: 'x', kullanici: 'abc', zaman: 1 },
  })).toEqual([]);
});
