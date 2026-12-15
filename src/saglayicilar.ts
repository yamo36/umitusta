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
  /** OAuth yoksa (WhatsApp) yalnız numara saklanır. */
  numara?: boolean;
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
    id: 'whatsapp', ad: 'WhatsApp', ne: 'WhatsApp kişisel hesaplara giriş izni vermez. Numaranı yaz; kartlarının altına yazılır.', renk: '#25D366',
    numara: true,
  },
];

export const SAGLAYICILAR: Saglayici[] = LISTE.map((s): Saglayici => {
  const o = s.oauth;
  if (!o) return s;
  if (!o.clientId) return { ...s, eksik: 'Bu uygulamayı yayınlayan kişi bu platformun kimliğini eklemedi.' };
  if (o.takas && !TAKAS_ADRESI) return { ...s, eksik: 'Bu platform gizli anahtar istiyor; yayınlayanın takas aracını kurması gerekiyor.' };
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
