// Uygulamanın ayarları. Değerler derleme sırasında ortamdan (.env ya da EAS ortam değişkenleri) okunur.
// Buradaki hiçbir değer gizli değildir; gizli anahtar bu dosyaya asla yazılmaz.

// Uygulama kimliği (iOS bundleIdentifier, Android paket adı). Kendi alan adınla değiştir: ör. dev.ornek.cepte
const kimlik = process.env.CEPTE_KIMLIK || 'com.example.cepte';

// Uygulamanın içinde Google dönüş adresini kurarken aynı kimlik kullanılır; ikisi ayrışırsa giriş geri dönmez.
const uygulamaKimligi = process.env.EXPO_PUBLIC_UYGULAMA_KIMLIGI || 'com.example.cepte';
if (uygulamaKimligi !== kimlik) {
  console.warn(`Uyarı: CEPTE_KIMLIK (${kimlik}) ile EXPO_PUBLIC_UYGULAMA_KIMLIGI (${uygulamaKimligi}) aynı olmalı; yoksa Android'de Google girişi uygulamaya dönmez.`);
}

// Google iOS istemcisinin dönüş şeması: kimliğin tersi, ör. com.googleusercontent.apps.123-abc
const googleIos = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '').replace(/\.apps\.googleusercontent\.com$/, '');

// Telefonun bu uygulamaya geri vereceği adres şemaları:
//   cepte                       Facebook, Instagram, TikTok dönüşü (cepte://baglandi)
//   <paket adı>                 Android'de Google dönüşü (<paket adı>:/oauthredirect)
//   com.googleusercontent.apps… iPhone'da Google dönüşü
const sema = ['cepte', kimlik, ...(googleIos ? [`com.googleusercontent.apps.${googleIos}`] : [])];

// Kendi Expo projen (EAS ile derlemek için): .env içine EXPO_SAHIBI, EXPO_SLUG ve EAS_PROJE_KIMLIGI yaz.
// Boş bırakırsan uygulama Expo projesine bağlanmadan çalışır.
const easProje = process.env.EAS_PROJE_KIMLIGI || '';

module.exports = {
  expo: {
    name: 'Cepte',
    slug: process.env.EXPO_SLUG || 'cepte',
    ...(process.env.EXPO_SAHIBI ? { owner: process.env.EXPO_SAHIBI } : {}),
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    scheme: sema,
    ios: {
      supportsTablet: true,
      bundleIdentifier: kimlik,
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    ...(easProje ? { extra: { eas: { projectId: easProje } } } : {}),
    android: {
      package: kimlik,
      // Uygulamanın verisi Google yedeğine ve başka cihaza gitmesin.
      allowBackup: false,
      adaptiveIcon: {
        backgroundColor: '#D9402B',
        foregroundImage: './assets/android-icon-foreground.png',
      },
    },
    web: {
      favicon: './assets/favicon.png',
      output: 'single',
      bundler: 'metro',
    },
    plugins: [
      'expo-sharing',
      'expo-font',
      'expo-secure-store',
      'expo-web-browser',
      // Telefondaki yerleşik model (expo-ai) Android'de en az SDK 26 ve Kotlin 2.2.21 ister.
      ['expo-build-properties', { android: { minSdkVersion: 26, kotlinVersion: '2.2.21' } }],
      [
        'expo-image-picker',
        {
          photosPermission: 'Karta koyacağın fotoğrafı seçmek için.',
          cameraPermission: 'Karta koyacağın fotoğrafı çekmek için.',
          microphonePermission: false,
        },
      ],
    ],
  },
};
