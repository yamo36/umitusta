// Geri bildirim bürosu: kullanıcı yorumunu yazar, cihazda kalır. Dışarıya yalnız kendisi gönderirse çıkar.
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Alert, Image, Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { R } from './Kart';
import { Dugme, titre } from './parca';
import { EN_COK_YORUM, Yorum, yorumEkle, yorumSil, yorumlariGonderildiYap, yorumlariOku } from './kasa';

const WEB = Platform.OS === 'web';
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const tarih = (z: number) => {
  const d = new Date(z);
  return `${d.getDate()} ${AYLAR[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};

export function Buro({ ad, deneme }: { ad: string; deneme?: boolean }) {
  const [yorumlar, setYorumlar] = useState<Yorum[]>([]);
  const [metin, setMetin] = useState('');
  const [not, setNot] = useState('');
  const [mesgul, setMesgul] = useState(false);
  const bekleyen = yorumlar.filter((y) => !y.gitti);

  // Deneme modunda depoya hiç dokunmayız.
  useEffect(() => { if (!deneme) yorumlariOku().then(setYorumlar).catch(() => setNot('Eski yorumlarını açamadım. Silinmediler.')); }, [deneme]);

  const yaz = async () => {
    if (deneme) { setNot('Önce kurulumu yap. Deneme modunda yorum kaydedilmiyor.'); return; }
    const temiz = metin.trim();
    if (!temiz) { setNot('Önce bir şey yaz.'); return; }
    if (yorumlar.length >= EN_COK_YORUM) { setNot('Büro doldu. Eski yorumlardan birkaçını sil.'); return; }
    if (mesgul) return;
    setMesgul(true);
    titre();
    try {
      setYorumlar(await yorumEkle(temiz));
      setMetin('');
      setNot('Yazdım. Göndermek istersen aşağıdan gönder.');
    } catch { setNot('Kaydedemedim. Yazın duruyor, bir daha bas.'); } finally { setMesgul(false); }
  };

  // Paylaşma listesi açıldı diye mesaj bize ulaştı sayılmaz; o yüzden "paylaşıldı" deriz ve yeniden göndertiriz.
  const gonder = async () => {
    const giden = bekleyen.length ? bekleyen : yorumlar;
    titre();
    const mesaj = `${ad} adlı kullanıcının uygulama yorumları\n\n${giden.map((y) => `${tarih(y.zaman)}\n${y.metin}`).join('\n\n')}`;
    let gitti = false;
    try {
      if (WEB) {
        if (!navigator.share) throw new Error('paylaşım yok');
        await navigator.share({ text: mesaj });
        gitti = true;
      } else {
        gitti = (await Share.share({ message: mesaj })).action === Share.sharedAction;
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      // Paylaşım penceresi olmayan tarayıcı: yazıyı panoya koy.
      const kopya = await Clipboard.setStringAsync(mesaj).catch(() => false);
      setNot(kopya ? 'Yorumları kopyaladım. WhatsApp’a yapıştırıp gönder.' : 'Gönderemedim. Bir daha dene.');
      return;
    }
    if (!gitti) return;
    try {
      setYorumlar(await yorumlariGonderildiYap(giden.map((y) => y.id)));
      setNot('Eline sağlık. Mesaj gitmediyse bir daha gönder.');
    } catch { setNot('Paylaştın ama ben not edemedim. Yorumların duruyor.'); }
  };

  const sil = (y: Yorum) => {
    const yap = async () => { try { setYorumlar(await yorumSil(y.id)); } catch { setNot('Silemedim. Bir daha dene.'); } };
    if (WEB) { if (window.confirm('Bu yorum silinsin mi?')) yap(); } else Alert.alert('Yorum silinsin mi?', y.metin.slice(0, 80), [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: yap }]);
  };

  return (
    <View style={s.kagit}>
      <Image source={require('../assets/foto/kagit.jpg')} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={s.baslik}>Geri bildirim bürosu</Text>
      <Text style={s.aciklama}>Beğenmediğini de yaz, eksiğini de. Çekinme.</Text>
      <View>
      <TextInput
        value={metin} onChangeText={(m) => { setMetin(m); if (not) setNot(''); }} multiline maxLength={500} accessibilityLabel="Yorumun"
        placeholder="Şu yazı küçük kalmış, şunu da ekleyelim" placeholderTextColor="#7A6558" selectionColor={R.kirmizi} style={s.girdi}
      />
      </View>
      <Dugme tur="dolu" ad="Yorumu yaz" kapali={mesgul} onPress={yaz} />
      {not ? <Text accessibilityLiveRegion="polite" style={s.not}>{not}</Text> : null}
      {yorumlar.map((y) => (
        <View key={y.id} style={s.yorum}>
          <Text style={s.yorumYazi}>{y.metin}</Text>
          <View style={s.altSatir}>
            <Text style={s.kucuk}>{tarih(y.zaman)}{y.gitti ? ', paylaşıldı' : ''}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Yorumu sil: ${y.metin.slice(0, 40)}`} onPress={() => sil(y)} style={({ pressed }) => [s.sil, pressed && { opacity: 0.5 }]}><Text style={s.silYazi}>Sil</Text></Pressable>
          </View>
        </View>
      ))}
      {yorumlar.length ? <Dugme ad={!bekleyen.length ? 'Hepsini yeniden gönder' : bekleyen.length === 1 ? 'Yorumu gönder' : `${bekleyen.length} yorumu gönder`} onPress={gonder} /> : null}
      <Text style={s.kucuk}>Yorumların telefonunda durur. Sen gönderirsen çıkar; WhatsApp’ı ya da e-postayı seçip bu uygulamayı yapana yollayabilirsin.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  kagit: { overflow: 'hidden', borderRadius: 4, backgroundColor: '#FCFAF6', padding: 18, gap: 12 },
  baslik: { fontFamily: 'Firca', fontSize: 32, lineHeight: 42, color: R.kirmizi },
  aciklama: { fontFamily: 'Metin', fontSize: 19, lineHeight: 24, color: R.koz, marginTop: -8 },
  girdi: { backgroundColor: R.beyaz, borderWidth: 1.5, borderColor: '#8C7468', borderRadius: 12, minHeight: 96, padding: 14, fontFamily: 'Metin', fontSize: 18, lineHeight: 25, color: R.koz, textAlignVertical: 'top' },
  not: { fontFamily: 'Metin', fontSize: 17, lineHeight: 22, color: '#9E2A1C' },
  yorum: { borderTopWidth: 1, borderColor: '#CDBDB2', paddingTop: 12 },
  yorumYazi: { fontFamily: 'Metin', fontSize: 19, lineHeight: 25, color: R.koz },
  altSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kucuk: { fontFamily: 'Metin', fontSize: 14, lineHeight: 20, color: '#5E4A3F', flexShrink: 1 },
  sil: { minHeight: 44, minWidth: 44, alignItems: 'flex-end', justifyContent: 'center' },
  silYazi: { fontFamily: 'Kalin', fontSize: 15, color: '#9E2A1C' },
});
