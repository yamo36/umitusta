// Paylaşırken oluşan geçici dosyalar (kartın JPG/PDF kopyası, seçilen fotoğrafın önbellek kopyası)
// cihazda kalmasın: kart kapanınca, fotoğraf değişince ya da "Her şeyi sil" ile silinir. Web'de böyle dosya oluşmaz.
import * as Clipboard from 'expo-clipboard';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const WEB = Platform.OS === 'web';

/** Tek bir geçici dosyayı siler; zaten yoksa sessiz geçer. */
export function geciciSil(uri?: string | null) {
  if (WEB || !uri || !uri.startsWith('file:')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch (e) { console.warn('geçici dosya silinemedi', e); }
}

/** Uygulamanın kendi önbelleğini ve panoyu boşaltır ("Her şeyi sil" ve deneme modundan çıkış). */
export async function iziTemizle() {
  await Clipboard.setStringAsync('').catch(() => false);
  if (WEB) return;
  // Hata yutulmaz: silinemeyen dosya varsa kullanıcıya "Silemedim" denir.
  for (const ic of new Directory(Paths.cache).list()) ic.delete();
}
