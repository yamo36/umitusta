// Hesap bağlama: her platformun kendi onaylı OAuth sayfası açılır, şifreyi kullanıcı orada yazar.
// Platformun verdiği erişim anahtarı SAKLANMAZ; cihazda yalnız "bağlı" bilgisi ve görünen ad kalır.
//
// Kimlikler (client id) gizli değildir; derleme sırasında EXPO_PUBLIC_* ortam değişkenlerinden gelir.
// Gizli anahtar (client secret) GEREKTİREN platformlar için uygulama, yayınlayanın KENDİ kurduğu
// `takas` aracına gider (takas/takas.js). Araç hiçbir şey saklamaz; yoksa o platform "kurulmadı" görünür.
// Kod ve anahtar o araçtan geçer; aracı işleten görebilir. Bu yüzden kart bunu kullanıcıya söyler.
import { Platform } from 'react-native';
import type { HesapId } from './kasa';

export type Saglayici = {
  id: HesapId;
  ad: string;
  /** Kartta ne işe yaradığını kullanıcının dilinde söyler. */
  ne: string;
  renk: string;
  /** Bağlantıyı platformun kendi sayfasından kaldırma adresi. */
  izinSayfasi?: string;
  /** Adres yoksa, izni platformdan kaldırmanın yolu (ayar menüsü). */
  izinYolu?: string;
  /** OAuth yoksa (WhatsApp) yalnız numara saklanır. */
  numara?: boolean;
  /** OAuth yoksa (Telegram) kullanıcı kendi adını yazar; yalnız o saklanır. */
  elleAd?: { ornek: string };
  oauth?: {
    clientId: string;
    /** Bazı platformlar `client_id` yerine başka ad ister (TikTok: client_key). */
    clientIdAdi?: string;
    yetkiAdresi: string;
    anahtarAdresi: string;
    kapsamlar: string[];
    kapsamAyraci?: string;
    /** true: gizli anahtar ister, değişim kendi `takas` aracında yapılır. */
    takas: boolean;
    ekParametre?: Record<string, string>;
    /** Yerel uygulamada özel dönüş adresi (Google iOS/Android istemcileri). */
    yerelDonus?: string;
    /**
     * Platform telefona doğrudan dönemiyorsa (yalnız https dönüş kabul eden LinkedIn), telefonda dönüş
     * takas aracının /donus köprüsünden geçer; köprü yalnız kodu ve durumu uygulamaya iletir.
     */
    kopru?: boolean;
  };
  /** Kurulu değilse neden; ekranda gösterilir. */
  eksik?: string;
};

// process.env.EXPO_PUBLIC_* derlemede metne gömülür; bu yüzden her biri açıkça yazılmalı.
const ORTAM = {
  googleIos: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
  googleAndroid: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '',
  googleWeb: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',
  facebook: process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? '',
  instagram: process.env.EXPO_PUBLIC_INSTAGRAM_APP_ID ?? '',
  tiktok: process.env.EXPO_PUBLIC_TIKTOK_CLIENT_KEY ?? '',
  linkedin: process.env.EXPO_PUBLIC_LINKEDIN_CLIENT_ID ?? '',
  snapchat: process.env.EXPO_PUBLIC_SNAPCHAT_CLIENT_ID ?? '',
  discord: process.env.EXPO_PUBLIC_DISCORD_CLIENT_ID ?? '',
  takas: process.env.EXPO_PUBLIC_TAKAS_URL ?? '',
  /** Android paket adı; app.config.js'deki CEPTE_KIMLIK ile AYNI olmalı. */
  uygulama: process.env.EXPO_PUBLIC_UYGULAMA_KIMLIGI || 'com.example.cepte',
};

export const TAKAS_ADRESI = ORTAM.takas.replace(/\/+$/, '');
/** Meta Graph sürümü; Meta yılda birkaç kez yenisini çıkarır, eskisi iki yıl çalışır. */
const GRAPH = 'v23.0';

const WEB = Platform.OS === 'web';
const googleId = Platform.OS === 'ios' ? ORTAM.googleIos : Platform.OS === 'android' ? ORTAM.googleAndroid : ORTAM.googleWeb;
// Google'ın iOS/Android istemcileri gizli anahtarsız PKCE kabul eder; web istemcisi anahtar ister.
const googleTakas = WEB;
// Google yerel istemcilerinin dönüş adresi (gerçek cihazda doğrulanmadı):
//   iOS: istemci kimliğinin tersi, ör. com.googleusercontent.apps.123-abc:/oauthredirect
//   Android: uygulamanın paket adı, ör. com.example.cepte:/oauthredirect
// İki şema da app.config.js'de uygulamanın şema listesine eklenir; yoksa telefon dönüşü uygulamaya vermez.
const googleDonus = !googleId
  ? undefined
  : Platform.OS === 'ios'
    ? `com.googleusercontent.apps.${googleId.replace(/\.apps\.googleusercontent\.com$/, '')}:/oauthredirect`
    : Platform.OS === 'android' ? `${ORTAM.uygulama}:/oauthredirect` : undefined;

function google(id: HesapId, ad: string, ne: string, renk: string, kapsam: string[]): Saglayici {
  return {
    id, ad, ne, renk,
    izinSayfasi: 'https://myaccount.google.com/connections',
    oauth: {
      clientId: googleId,
      yetkiAdresi: 'https://accounts.google.com/o/oauth2/v2/auth',
      anahtarAdresi: 'https://oauth2.googleapis.com/token',
      kapsamlar: ['openid', 'profile', ...kapsam],
      takas: googleTakas,
      yerelDonus: googleDonus,
    },
  };
}

const LISTE: Saglayici[] = [
  google('google', 'Gmail', 'Google hesabınla giriş. Yalnız adını görür; e-postalarını okumaz. Adın kartlara yazılmaz.', '#EA4335', []),
  google('youtube', 'YouTube', 'Google hesabınla "bağlı" diye işaretler. Kanalının adını okumaz, video yüklemez, silmez.', '#FF0000', []),
  {
    id: 'facebook', ad: 'Facebook', ne: 'Facebook hesabınla giriş. Yalnız herkese açık profil adını görür, senin adına paylaşım yapmaz. Adın kartlara yazılmaz.', renk: '#1877F2',
    izinSayfasi: 'https://www.facebook.com/settings?tab=business_tools',
    // Meta'nın PKCE'li OIDC akışı; Meta belgesinde hâlâ "deneme" diye geçer.
    oauth: { clientId: ORTAM.facebook, yetkiAdresi: `https://www.facebook.com/${GRAPH}/dialog/oauth`, anahtarAdresi: `https://graph.facebook.com/${GRAPH}/oauth/access_token`, kapsamlar: ['openid', 'public_profile'], kapsamAyraci: ',', takas: false },
  },
  {
    id: 'instagram', ad: 'Instagram', ne: 'İşletme ya da içerik üreticisi hesabı gerekir (Instagram kuralı). Yalnız "bağlı" bilgisini kaydeder, paylaşım yapmaz.', renk: '#C13584',
    izinSayfasi: 'https://www.instagram.com/accounts/manage_access/',
    oauth: { clientId: ORTAM.instagram, yetkiAdresi: 'https://www.instagram.com/oauth/authorize', anahtarAdresi: 'https://api.instagram.com/oauth/access_token', kapsamlar: ['instagram_business_basic'], kapsamAyraci: ',', takas: true },
  },
  {
    id: 'tiktok', ad: 'TikTok', ne: 'TikTok hesabınla giriş. Yalnız "bağlı" bilgisini kaydeder, video yüklemez.', renk: '#111111',
    izinSayfasi: 'https://www.tiktok.com/setting',
    oauth: { clientId: ORTAM.tiktok, clientIdAdi: 'client_key', yetkiAdresi: 'https://www.tiktok.com/v2/auth/authorize/', anahtarAdresi: 'https://open.tiktokapis.com/v2/oauth/token/', kapsamlar: ['user.info.basic'], kapsamAyraci: ',', takas: true },
  },
  {
    id: 'linkedin', ad: 'LinkedIn', ne: 'LinkedIn hesabınla giriş. Yalnız adını görür, senin adına paylaşım yapmaz. Adın kartlara yazılmaz.', renk: '#0A66C2',
    izinYolu: 'LinkedIn → Ayarlar → Veri gizliliği → İzin verilen hizmetler',
    // LinkedIn gizli anahtar ister ve telefona doğrudan dönmez: takas aracından ve köprüsünden geçer.
    oauth: { clientId: ORTAM.linkedin, yetkiAdresi: 'https://www.linkedin.com/oauth/v2/authorization', anahtarAdresi: 'https://www.linkedin.com/oauth/v2/accessToken', kapsamlar: ['openid', 'profile'], takas: true, kopru: true },
  },
  {
    id: 'snapchat', ad: 'Snapchat', ne: 'Snapchat hesabınla giriş. Yalnız görünen adını görür; snap göndermez, arkadaşlarını okumaz.', renk: '#E8D200',
    izinYolu: 'Snapchat → Ayarlar → Bağlı uygulamalar',
    oauth: { clientId: ORTAM.snapchat, yetkiAdresi: 'https://accounts.snapchat.com/accounts/oauth2/auth', anahtarAdresi: 'https://accounts.snapchat.com/accounts/oauth2/token', kapsamlar: ['https://auth.snapchat.com/oauth2/api/user.display_name'], takas: false },
  },
  {
    id: 'discord', ad: 'Discord', ne: 'Discord hesabınla giriş. Yalnız "bağlı" bilgisini kaydeder; sunucularına girmez, mesaj göndermez.', renk: '#5865F2',
    izinYolu: 'Discord → Kullanıcı Ayarları → Yetkili Uygulamalar',
    // Discord, S256 PKCE doğrulayıcısı olan kod değişimini gizli anahtarsız kabul eder.
    oauth: { clientId: ORTAM.discord, yetkiAdresi: 'https://discord.com/oauth2/authorize', anahtarAdresi: 'https://discord.com/api/oauth2/token', kapsamlar: ['identify'], takas: false },
  },
  {
    id: 'whatsapp', ad: 'WhatsApp', ne: 'WhatsApp kişisel hesaplara giriş izni vermez. Numaranı yaz; kartlarının altına yazılır.', renk: '#25D366',
    numara: true,
  },
  {
    id: 'telegram', ad: 'Telegram', ne: 'Telegram giriş izni vermez. Kullanıcı adını yaz; kartlarının altına yazılır. Uygulama Telegram’dan mesaj göndermez.', renk: '#229ED9',
    elleAd: { ornek: 'kullanici_adin' },
  },
];

/**
 * Platformdan dönen hatayı ekrana uygun hâle getirir. Durum (state) bizim isteğimizle eşleşmiyorsa hiçbir
 * dış metin gösterilmez (null). Eşleşse bile yalnız kısa hata kodu gösterilir; serbest açıklama metni
 * (error_description) köprüden dışarıdan sokulabileceği için hiç gösterilmez.
 */
export function hataMetni(p: Record<string, string | undefined>, beklenenDurum?: string): string | null {
  if (!beklenenDurum || p.state !== beklenenDurum) return null;
  return p.error && /^[a-z_]{1,40}$/.test(p.error) ? p.error : 'bilinmeyen hata';
}

/** Elle yazılan kullanıcı adını platformun kuralına göre denetler; uymuyorsa null. Kural imza.ts'de tektir. */
export { adDogrula as elleDogrula } from './imza';

export const SAGLAYICILAR: Saglayici[] = LISTE.map((s): Saglayici => {
  const o = s.oauth;
  if (!o) return s;
  if (!o.clientId) return { ...s, eksik: 'Bu uygulamayı yayınlayan kişi bu platformun kimliğini eklemedi.' };
  if (o.takas && !TAKAS_ADRESI) return { ...s, eksik: 'Bu platform gizli anahtar istiyor; yayınlayanın takas aracını kurması gerekiyor.' };
  // Web'de anahtar değişimi tarayıcıdan bu platformlara gider; tarayıcı (CORS) ve sayfa güvenlik kuralı engeller.
  if (WEB && (s.id === 'snapchat' || s.id === 'discord')) return { ...s, eksik: 'Bu platform şimdilik yalnız iPhone ve Android uygulamasında bağlanır.' };
  return s;
});

/** JWT'nin içini okur (imzayı DOĞRULAMAZ; yalnız ekranda ad göstermek için). */
export function kimlikAdi(idToken?: string): string {
  if (!idToken) return '';
  try {
    const parca = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const metin = decodeURIComponent(Array.from(atob(parca), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
    const j = JSON.parse(metin) as { name?: unknown; email?: unknown };
    return typeof j.name === 'string' ? j.name.slice(0, 60) : typeof j.email === 'string' ? j.email.slice(0, 60) : '';
  } catch { return ''; }
}
