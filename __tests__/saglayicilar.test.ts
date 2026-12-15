// Kabul testi: elle yazılan kullanıcı adları ve yeni platformların ayarı.
import { SAGLAYICILAR, elleDogrula } from '../src/saglayicilar';

test('Telegram kullanıcı adı Telegram kuralına uyar', () => {
  expect(elleDogrula('telegram', '@deniz_kahve')).toBe('deniz_kahve');
  expect(elleDogrula('telegram', 'abc')).toBeNull();
  expect(elleDogrula('telegram', 'deniz kahve')).toBeNull();
  expect(elleDogrula('telegram', 'deniz@ornek.com')).toBeNull();
});

test('Discord ve Snapchat gizli anahtar istemez, LinkedIn takas aracından geçer', () => {
  const bul = (id: string) => SAGLAYICILAR.find((s) => s.id === id)!;
  expect(bul('discord').oauth).toMatchObject({ takas: false, kapsamlar: ['identify'] });
  expect(bul('snapchat').oauth?.takas).toBe(false);
  expect(bul('linkedin').oauth).toMatchObject({ takas: true, kapsamlar: ['openid', 'profile'] });
  expect(bul('telegram').oauth).toBeUndefined();
});

import { hataMetni } from '../src/saglayicilar';

test('platform hatası yalnız durum (state) doğruysa ve kısa bir kodsa gösterilir', () => {
  expect(hataMetni({ error: 'access_denied', state: 'S' }, 'S')).toBe('access_denied');
  expect(hataMetni({ error: 'access_denied', error_description: 'Destek için 0850 arayın', state: 'S' }, 'S')).toBe('access_denied');
  expect(hataMetni({ error: 'access_denied', state: 'BASKA' }, 'S')).toBeNull();
  expect(hataMetni({ error: 'Destek için 0850 arayın', state: 'S' }, 'S')).toBe('bilinmeyen hata');
});

test('izin sayfası adresi olmayan platformda kaldırma yolu yazılıdır', () => {
  for (const s of SAGLAYICILAR) if (s.oauth) expect(Boolean(s.izinSayfasi || s.izinYolu)).toBe(true);
});
