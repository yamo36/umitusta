// Hakkımda kurulumu, kilit ekranı ve Hakkımda düzenleme.
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { R, koyuMu } from './Kart';
import { Alan, Dugme, titre } from './parca';
import { iziTemizle } from './gecici';
import { BOS_PROFIL, Profil, Uslup, beklemeSuresi, herSeyiSil, profilYaz, sifreDogruMu, sifreKoy } from './kasa';

const WEB = Platform.OS === 'web';
const HANE = 4;
const USLUPLAR: [Uslup, string, string][] = [
  ['samimi', 'Samimi', 'Selam, nasılsın?'],
  ['resmi', 'Resmi', 'Merhaba, hoş geldiniz.'],
  ['esprili', 'Esprili', 'Sahne senin!'],
  ['kisa', 'Kısa', 'Ne paylaşalım?'],
];
/** Silme yarım kaldıysa kullanıcıya söyler; çağıran devam etmez. */
export function silmeHatasi() {
  const metin = 'Silemedim, bir daha dene.';
  if (WEB) window.alert(metin); else Alert.alert('Silemedim', 'Bir daha dene.');
}

/** Her şeyi siler; başarırsa `sonra` çalışır, hata olursa "Silemedim" der ve durur. */
export async function silVeDevam(sonra: () => void) {
  try { await herSeyiSil(); await iziTemizle(); } catch (e) { console.warn(e); silmeHatasi(); return; }
  sonra();
}

const RENKLER = ['#D9402B', '#E8892B', '#2F7D4F', '#2E5FA8', '#7A3FA0', '#1A0E09', '#F2C14E', '#E6A0B4'];

function Tuslar({ bas, kapali }: { bas: (t: string) => void; kapali?: boolean }) {
  return (
    <View style={s.tuslar}>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'sil'].map((t, i) => (
        <View key={i} style={s.tusYeri}>
          {t ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t === 'sil' ? 'Son rakamı sil' : t} disabled={kapali} onPress={() => { titre(); bas(t); }}
              style={({ pressed }) => [s.tus, t === 'sil' && { backgroundColor: 'transparent' }, pressed && { backgroundColor: R.kirmizi, transform: [{ scale: 0.95 }] }, kapali && { opacity: 0.4 }]}>
              <Text maxFontSizeMultiplier={1.2} style={t === 'sil' ? s.silYazi : s.tusYazi}>{t === 'sil' ? 'Sil' : t}</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function SifreGir({ bitti, kapali }: { bitti: (sifre: string) => void; kapali?: boolean }) {
  const [sifre, setSifre] = useState('');
  const bas = (t: string) => {
    const yeni = t === 'sil' ? sifre.slice(0, -1) : (sifre + t).slice(0, HANE);
    if (yeni.length === HANE) { setSifre(''); bitti(yeni); } else setSifre(yeni);
  };
  return (
    <View style={{ alignItems: 'center', gap: 22 }}>
      <View accessible accessibilityLabel={`${sifre.length} rakam girildi, ${HANE} rakam gerekli`} style={{ flexDirection: 'row', gap: 18 }}>
        {Array.from({ length: HANE }, (_, i) => <View key={i} style={[s.tane, i < sifre.length && s.taneDolu]} />)}
      </View>
      <Tuslar bas={bas} kapali={kapali} />
    </View>
  );
}

function Ad({ ad, renk }: { ad: string; renk: string }) {
  const { width } = useWindowDimensions();
  return (
    <View style={[s.adKart, { backgroundColor: renk, width: Math.min(width - 48, 380) }]}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[s.adYazi, { color: koyuMu(renk) ? R.sut : R.koz }]}>{ad || 'Merhaba'}</Text>
    </View>
  );
}

export function Kilit({ profil, acildi, silindi }: { profil: Profil; acildi: () => void; silindi: () => void }) {
  const ic = useSafeAreaInsets();
  const [yanlis, setYanlis] = useState(false);
  const [bekle, setBekle] = useState(0);
  useEffect(() => { beklemeSuresi().then(setBekle).catch(() => {}); }, []);
  useEffect(() => {
    if (bekle <= 0) return;
    const t = setTimeout(() => setBekle(bekle - 1), 1000);
    return () => clearTimeout(t);
  }, [bekle]);
  const dene = async (sifre: string) => {
    if (await sifreDogruMu(sifre)) return acildi();
    setYanlis(true);
    setBekle(await beklemeSuresi());
  };
  const unuttum = () => {
    const sil = () => silVeDevam(silindi);
    const soru = 'Şifreni kimse bilmediği için geri getiremeyiz. Bilgilerini, bağlı hesaplarını ve yorumlarını silip baştan kurabilirsin.';
    if (WEB) { if (window.confirm(soru)) sil(); } else Alert.alert('Şifreni mi unuttun?', soru, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil ve baştan kur', style: 'destructive', onPress: sil }]);
  };
  const mesaj = bekle > 0 ? `Çok yanlış oldu. ${bekle} saniye bekle.` : yanlis ? 'Bu değil. Bir daha dene.' : 'Şifreni gir.';
  return (
    <ScrollView style={{ backgroundColor: R.koz }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center', paddingTop: ic.top + 40, paddingBottom: ic.bottom + 14, gap: 18 }}>
      <Ad ad={profil.ad} renk={profil.renk} />
      <Text accessibilityLiveRegion="polite" style={s.mesaj}>{mesaj}</Text>
      <SifreGir bitti={dene} kapali={bekle > 0} />
      <Pressable accessibilityRole="button" onPress={unuttum} style={s.metinDugme}><Text style={s.metinDugmeYazi}>Şifremi unuttum</Text></Pressable>
    </ScrollView>
  );
}

function Secenek<T extends string>({ secili, deger, ad, alt, sec }: { secili: T; deger: T; ad: string; alt?: string; sec: (d: T) => void }) {
  const on = secili === deger;
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => sec(deger)} style={[s.secenek, on && { borderColor: R.kor, backgroundColor: '#3A2418' }]}>
      <Text style={[s.secenekAd, on && { color: R.kor }]}>{ad}</Text>
      {alt ? <Text style={s.secenekAlt}>{alt}</Text> : null}
    </Pressable>
  );
}

/** Hakkımda alanları: kurulumda ve sonradan düzenlemede aynı. */
export function HakkimdaAlanlari({ p, setP }: { p: Profil; setP: (p: Profil) => void }) {
  return (
    <>
      <Alan etiket="Adın" value={p.ad} maxLength={24} autoCapitalize="words" onChangeText={(ad) => setP({ ...p, ad })} placeholder="Kartlarda imza olarak durur" />
      <Alan etiket="Doğum günün (isteğe bağlı)" value={p.dogum} maxLength={10} keyboardType="numbers-and-punctuation" placeholder="gg.aa ya da gg.aa.yyyy" onChangeText={(dogum) => setP({ ...p, dogum })} />
      <Alan etiket="Ne yapıyorsun?" value={p.is} maxLength={80} placeholder="Kafe işletiyorum, fotoğraf çekiyorum, öğretmenim..." onChangeText={(is) => setP({ ...p, is })} />
      <Text style={s.etiket}>Seninle nasıl konuşalım?</Text>
      <View style={s.ikili}>
        {USLUPLAR.map(([d, ad, alt]) => <Secenek key={d} secili={p.uslup} deger={d} ad={ad} alt={alt} sec={(uslup) => setP({ ...p, uslup })} />)}
      </View>
      <Alan etiket="Bu uygulamadan ne istiyorsun?" value={p.istek} maxLength={160} multiline placeholder="Haftada bir duyuru yapmak, müşterilerime teşekkür etmek..." onChangeText={(istek) => setP({ ...p, istek })} style={{ minHeight: 78, textAlignVertical: 'top' }} />
      <Text style={s.etiket}>Senin rengin</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {RENKLER.map((r) => (
          <Pressable key={r} accessibilityRole="radio" accessibilityLabel={`Renk ${r}`} accessibilityState={{ selected: p.renk === r }} onPress={() => setP({ ...p, renk: r })}
            style={[s.renk, { backgroundColor: r }, r === R.koz && { borderColor: '#6E5243' }, p.renk === r && { borderColor: R.sut, transform: [{ scale: 1.08 }] }]} />
        ))}
      </View>
    </>
  );
}

export function Kurulum({ bitti, gec }: { bitti: (p: Profil) => void; gec?: () => void }) {
  const ic = useSafeAreaInsets();
  const [p, setP] = useState<Profil>(BOS_PROFIL);
  const [adim, setAdim] = useState<'bilgi' | 'sifre' | 'tekrar'>('bilgi');
  const [ilk, setIlk] = useState('');
  const [mesaj, setMesaj] = useState('');
  const sifreAl = async (sifre: string) => {
    if (adim === 'sifre') { setIlk(sifre); setMesaj(''); setAdim('tekrar'); return; }
    if (sifre !== ilk) { setMesaj('İkisi tutmadı. Baştan bir şifre koy.'); setAdim('sifre'); return; }
    const son = { ...p, ad: p.ad.trim() };
    try {
      await profilYaz(son);
      await sifreKoy(sifre);
    } catch { setMesaj('Kaydedemedim. Şifreni bir daha koy.'); setAdim('sifre'); return; }
    bitti(son);
  };
  if (adim !== 'bilgi') {
    return (
      <ScrollView style={{ backgroundColor: R.koz }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', alignItems: 'center', paddingTop: ic.top + 40, paddingBottom: ic.bottom + 14, gap: 18 }}>
        <Ad ad={p.ad} renk={p.renk} />
        <Text accessibilityLiveRegion="polite" style={s.mesaj}>{mesaj || (adim === 'sifre' ? 'Dört rakamlı bir şifre koy.' : 'Aynısını bir daha gir.')}</Text>
        <SifreGir key={adim + mesaj} bitti={sifreAl} />
        <Pressable accessibilityRole="button" onPress={() => { setMesaj(''); setAdim('bilgi'); }} style={s.metinDugme}><Text style={s.metinDugmeYazi}>Bilgilere dön</Text></Pressable>
      </ScrollView>
    );
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: R.koz }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.sutun, { paddingTop: ic.top + 34, paddingBottom: ic.bottom + 24 }]}>
        <Text accessibilityRole="header" style={s.baslik}>Hoş geldin</Text>
        <Text style={s.bilgi}>Kendini bir kere anlat, sana göre konuşalım. Hepsi bu cihazda kalır.</Text>
        <HakkimdaAlanlari p={p} setP={setP} />
        <Text style={s.bilgi}>{WEB ? 'Yazdıkların bu cihazın tarayıcısında durur, bize gelmez. Şifre ekranı kapatır; cihazını da kilitli tut.' : 'Yazdıkların bu cihazın şifreli kasasında durur (iPhone’da Anahtar Zinciri, Android’de Keystore). Bize gelmez, yedekle başka cihaza geçmez.'}</Text>
        <Dugme tur="dolu" ad="Devam et" kapali={!p.ad.trim()} onPress={() => setAdim('sifre')} />
        {gec ? <Pressable accessibilityRole="button" onPress={gec} style={[s.metinDugme, { alignSelf: 'center' }]}><Text style={s.metinDugmeYazi}>Şimdilik geç</Text></Pressable> : null}
        {gec ? <Text style={s.bilgi}>Geçersen uygulamayı deneme modunda açarız: hiçbir şey kaydedilmez, şifre sorulmaz.</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Hakkimda({ profil, kaydet, kapat, silindi, kilitle, deneme }: { profil: Profil; kaydet: (p: Profil) => void; kapat: () => void; silindi: () => void; kilitle: () => void; deneme?: boolean }) {
  const ic = useSafeAreaInsets();
  const [p, setP] = useState(profil);
  const [hata, setHata] = useState(false);
  const bitir = async () => {
    const son = { ...p, ad: p.ad.trim() || profil.ad };
    // Deneme modunda değişiklik yalnız bu açılışta durur, depoya yazılmaz.
    if (!deneme) { try { await profilYaz(son); } catch { setHata(true); return; } }
    kaydet(son);
    kapat();
  };
  const sil = () => {
    const yap = () => silVeDevam(silindi);
    const soru = 'Bilgilerin, bağlı hesapların, şifren ve yorumların bu cihazdan silinir.';
    if (WEB) { if (window.confirm(soru)) yap(); } else Alert.alert('Her şey silinsin mi?', soru, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: yap }]);
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: R.koz }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.sutun, { paddingTop: 28 + (WEB ? ic.top : 0), paddingBottom: ic.bottom + 24 }]}>
        <Text accessibilityRole="header" style={s.baslik}>Hakkımda</Text>
        {deneme ? <Text style={s.bilgi}>Deneme modu: değişiklikler kaydedilmez, uygulamayı kapatınca gider.</Text> : null}
        <HakkimdaAlanlari p={p} setP={setP} />
        {hata ? <Text accessibilityLiveRegion="polite" style={s.mesaj}>Kaydedemedim. Bir daha bas.</Text> : null}
        <Dugme tur="dolu" ad="Kaydet" onPress={bitir} />
        {deneme ? null : <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" onPress={kilitle} style={s.metinDugme}><Text style={s.metinDugmeYazi}>Şimdi kilitle</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={sil} style={s.metinDugme}><Text style={s.metinDugmeYazi}>Her şeyi sil</Text></Pressable>
        </View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  sutun: { paddingHorizontal: 22, gap: 14, width: '100%', maxWidth: 520, alignSelf: 'center' },
  baslik: { fontFamily: 'Firca', fontSize: 44, lineHeight: 60, color: R.sut },
  bilgi: { fontFamily: 'Metin', fontSize: 15, lineHeight: 22, color: '#D9C3AE' },
  etiket: { fontFamily: 'Metin', fontSize: 16, color: R.sut, marginBottom: -6 },
  mesaj: { fontFamily: 'Metin', fontSize: 20, lineHeight: 26, color: R.kor, textAlign: 'center', paddingHorizontal: 20 },
  adKart: { borderRadius: 22, paddingHorizontal: 26, paddingVertical: 18, transform: [{ rotate: '-2deg' }] },
  adYazi: { fontFamily: 'Firca', fontSize: 54, lineHeight: 76, textAlign: 'center' },
  ikili: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  secenek: { flexGrow: 1, flexBasis: '45%', minHeight: 64, borderRadius: 14, borderWidth: 1.5, borderColor: '#5A4033', padding: 12, justifyContent: 'center' },
  secenekAd: { fontFamily: 'Kalin', fontSize: 17, color: R.sut },
  secenekAlt: { fontFamily: 'Metin', fontSize: 14, color: '#BFA898' },
  renk: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: 'transparent' },
  tane: { width: 13, height: 20, borderRadius: 10, borderWidth: 2, borderColor: R.kor, transform: [{ rotate: '24deg' }] },
  taneDolu: { backgroundColor: R.kor },
  tuslar: { flexDirection: 'row', flexWrap: 'wrap', width: 270 },
  tusYeri: { width: 90, height: 74, alignItems: 'center', justifyContent: 'center' },
  tus: { width: 66, height: 66, borderRadius: 33, backgroundColor: R.duman, alignItems: 'center', justifyContent: 'center' },
  tusYazi: { fontFamily: 'Kalin', fontSize: 30, lineHeight: 38, color: R.sut },
  silYazi: { fontFamily: 'Kalin', fontSize: 17, color: R.sut },
  metinDugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  metinDugmeYazi: { fontFamily: 'Metin', fontSize: 16, color: '#D9C3AE', textDecorationLine: 'underline' },
});
