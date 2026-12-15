import * as Clipboard from 'expo-clipboard';
import { useFonts } from 'expo-font';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { Component, type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Alert, Animated, AppState, Easing, Image, Keyboard, KeyboardAvoidingView, Modal, PixelRatio, Platform,
  Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { Buro } from './src/Buro';
import { Hesaplar } from './src/Hesaplar';
import { Uslup } from './src/Uslup';
import { ZekaDurumu, kartYazdir, temaSec, zekaDurumu } from './src/zeka';
import { Bicim, Kart, KartVerisi, ORAN, R, Tasarim } from './src/Kart';
import { geciciSil, iziTemizle } from './src/gecici';
import { imzaSatirlari } from './src/imza';
import { Hakkimda, Kilit, Kurulum, silVeDevam } from './src/Oturum';
import { Alan, Dugme, titre } from './src/parca';
import { BOS_PROFIL, Baglanti, HesapId, Profil, Tema, ZekaProfili, baglantilariOku, kurulduMu, profilOku, zekaProfiliOku } from './src/kasa';
import { altYazi, kartYap, ornekler, selam } from './src/motor';

// Web'de platformun giriş penceresi işini bitirince kendini kapatsın.
WebBrowser.maybeCompleteAuthSession();

const WEB = Platform.OS === 'web';
const KILIT_SURESI = 5 * 60 * 1000;
const BICIM: [Bicim, string][] = [['hikaye', 'Hikâye'], ['gonderi', 'Gönderi'], ['kagit', 'A4']];
const TASARIM: [Tasarim, string][] = [['foto', 'Fotoğraf'], ['renk', 'Renk'], ['defter', 'Defter']];

type Baglar = Partial<Record<HesapId, Baglanti>>;

async function fotoSec(kamera: boolean): Promise<string | null> {
  if (kamera && !WEB) {
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) { Alert.alert('Kamera izni kapalı', 'Ayarlar’dan kamera iznini açınca buradan çekebilirsin.'); return null; }
  }
  const ayar: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9 };
  const sonuc = kamera ? await ImagePicker.launchCameraAsync(ayar) : await ImagePicker.launchImageLibraryAsync(ayar);
  return sonuc.canceled ? null : sonuc.assets[0].uri;
}

function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <View style={[s.sutun, { gap: 12, paddingTop: 30 }]}>
      <Text accessibilityRole="header" style={s.bolum}>{baslik}</Text>
      {children}
    </View>
  );
}

/** Deneme modunda ana ekranın en üstündeki ince şerit. */
function DenemeSeridi({ kurulumaDon }: { kurulumaDon: () => void }) {
  const ic = useSafeAreaInsets();
  return (
    <View accessibilityRole="summary" style={[s.serit, { paddingTop: ic.top + 6 }]}>
      <Text maxFontSizeMultiplier={1.3} style={s.seritYazi}>Deneme modu: hiçbir şey kaydedilmiyor</Text>
      <Pressable accessibilityRole="button" onPress={kurulumaDon} hitSlop={8} style={({ pressed }) => [s.seritDugme, pressed && { opacity: 0.7 }]}>
        <Text maxFontSizeMultiplier={1.2} style={s.seritDugmeYazi}>Kurulumu yap</Text>
      </Pressable>
    </View>
  );
}

type UslupDurumu = { z: ZekaProfili | null; setZ: (z: ZekaProfili | null) => void; durum: ZekaDurumu; setDurum: (d: ZekaDurumu) => void; silindi: () => void };

function Giris({ profil, yap, hakkimda, baglarDegisti, deneme, kurulumaDon, uslup, yaziyor }: { profil: Profil; yap: (metin: string, foto: string | null) => void; hakkimda: () => void; baglarDegisti: (b: Baglar) => void; deneme: boolean; kurulumaDon: () => void; uslup: UslupDurumu; yaziyor: boolean }) {
  const ic = useSafeAreaInsets();
  const [metin, setMetin] = useState('');
  const [foto, setFoto] = useState<string | null>(null);
  const bas = (m: string) => { Keyboard.dismiss(); yap(m, foto); };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: R.koz }}>
      <StatusBar style="light" />
      {deneme ? <DenemeSeridi kurulumaDon={kurulumaDon} /> : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: ic.bottom + 30 }}>
        <View style={[s.ust, { backgroundColor: profil.renk, paddingTop: (deneme ? 0 : ic.top) + 12 }]}>
          <View style={[s.sutun, { gap: 18 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <Pressable accessibilityRole="button" onPress={hakkimda} style={({ pressed }) => [s.hakkimdaDugme, pressed && { opacity: 0.7 }]}><Text maxFontSizeMultiplier={1.2} style={s.hakkimdaYazi}>Hakkımda</Text></Pressable>
            </View>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[s.soru, { color: R.sut }]}>{selam(profil)}</Text>
          </View>
        </View>
        <View style={[s.sutun, { gap: 12, marginTop: -26 }]}>
          <TextInput value={metin} onChangeText={setMetin} multiline maxLength={200} accessibilityLabel="Ne paylaşmak istiyorsun" keyboardAppearance="dark"
            placeholder="Yarın 10’da açıyoruz, ilk 20 kişiye ikram" placeholderTextColor="#A88F7C" selectionColor={R.kor} style={s.girdi} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Dugme tur="dolu" ad={yaziyor ? 'Yazıyorum' : 'Kart yap'} kapali={yaziyor || !metin.trim()} onPress={() => bas(metin)} /></View>
            <Pressable accessibilityRole="button" accessibilityLabel={foto ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'} onPress={async () => { const f = await fotoSec(false); if (f) { setFoto((eski) => { if (eski !== f) geciciSil(eski); return f; }); } }}
              style={({ pressed }) => [s.fotoDugme, pressed && { transform: [{ scale: 0.97 }] }]}>
              {foto ? <Image source={{ uri: foto }} style={StyleSheet.absoluteFill} /> : <Text maxFontSizeMultiplier={1.1} style={s.fotoDugmeYazi}>Fotoğraf ekle</Text>}
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(uslup.z?.ornekler.length ? uslup.z.ornekler : ornekler(profil)).map((o) => (
              <Pressable key={o} accessibilityRole="button" onPress={() => bas(o)} style={({ pressed }) => [s.ornek, pressed && { opacity: 0.6 }]}><Text maxFontSizeMultiplier={1.3} style={s.ornekYazi}>{o}</Text></Pressable>
            ))}
          </View>
        </View>
        <Bolum baslik="Senin üslubun"><Uslup profil={profil} deneme={deneme} {...uslup} /></Bolum>
        <Bolum baslik="Hesaplarım"><Hesaplar degisti={baglarDegisti} deneme={deneme} /></Bolum>
        <View style={[s.sutun, { paddingTop: 30 }]}><Buro ad={profil.ad} deneme={deneme} /></View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Duzelt({ k, setK, kapat }: { k: KartVerisi; setK: (k: KartVerisi) => void; kapat: () => void }) {
  const ic = useSafeAreaInsets();
  const al = async (kamera: boolean) => { const f = await fotoSec(kamera); if (f) { if (k.foto !== f) geciciSil(k.foto); } if (f) setK({ ...k, foto: f, tasarim: k.tasarim === 'renk' ? 'foto' : k.tasarim }); };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: R.koz }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.sutun, { gap: 14, paddingTop: 26 + (WEB ? ic.top : 0), paddingBottom: ic.bottom + 24 }]}>
        <Alan etiket="Büyük yazı" value={k.baslik} maxLength={50} onChangeText={(baslik) => setK({ ...k, baslik })} />
        <Alan etiket="Küçük yazı" value={k.alt} maxLength={200} multiline onChangeText={(alt) => setK({ ...k, alt })} style={{ minHeight: 78, textAlignVertical: 'top' }} />
        <Alan etiket="Köşe etiketi (fiyat, tarih...)" value={k.etiket} maxLength={18} onChangeText={(etiket) => setK({ ...k, etiket })} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {!WEB ? <View style={{ flex: 1 }}><Dugme ad="Fotoğraf çek" onPress={() => al(true)} /></View> : null}
          <View style={{ flex: 1 }}><Dugme ad="Galeriden seç" onPress={() => al(false)} /></View>
        </View>
        {k.foto ? <Dugme ad="Fotoğrafı kaldır" onPress={() => { geciciSil(k.foto); setK({ ...k, foto: null, tasarim: k.tasarim === 'foto' ? 'renk' : k.tasarim }); }} /> : null}
        <Dugme tur="dolu" ad="Tamam" onPress={kapat} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Sonuc({ k, setK, profil, imza, geri, tema }: { k: KartVerisi; setK: (k: KartVerisi) => void; profil: Profil; imza: string[]; geri: () => void; tema: Tema }) {
  const ic = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [bicim, setBicim] = useState<Bicim>('gonderi');
  const [duzelt, setDuzelt] = useState(false);
  const [mesgul, setMesgul] = useState(false);
  const [not, setNot] = useState('');
  const [hazir, setHazir] = useState<File | null>(null);
  const sahne = useRef<ComponentRef<typeof View>>(null);
  // Paylaşılan dosyalar hemen değil kart kapanınca silinir: Android'de alan uygulama dosyayı geç okuyabilir.
  const gecici = useRef<string[]>([]);
  const fotoRef = useRef(k.foto);
  fotoRef.current = k.foto;
  useEffect(() => () => { gecici.current.forEach(geciciSil); geciciSil(fotoRef.current); }, []);
  const kay = useRef(new Animated.Value(0)).current;
  const onizlemeW = Math.min(width - 32, 520, (height - ic.top - ic.bottom - 300) / ORAN[bicim]);
  const sahneW = WEB ? (bicim === 'kagit' ? 1620 : 1080) / PixelRatio.get() : bicim === 'kagit' ? 540 : 360;
  const tasarimlar = TASARIM.filter(([t]) => t !== 'foto' || k.foto);
  const ortak = { k, renk: profil.renk, ad: profil.ad, imza, tema };

  useEffect(() => { setHazir(null); setNot(''); }, [k, bicim]);
  // Kart yukarıdan iner; yalnız ilk açılışta, "az hareket" açıksa hiç.
  useEffect(() => {
    let iptal = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((az) => {
      if (iptal) return;
      if (az) kay.setValue(1);
      else Animated.timing(kay, { toValue: 1, duration: 480, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: !WEB }).start();
    });
    return () => { iptal = true; };
  }, [kay]);

  const calis = async (is: () => Promise<void>) => {
    if (mesgul) return;
    setMesgul(true); titre();
    try { await is(); } catch (e) { console.warn(e); setNot('Kart hazırlanamadı. Bir daha dene.'); } finally { setMesgul(false); }
  };
  const cek = (result: 'tmpfile' | 'base64' | 'data-uri') => captureRef(sahne, { format: 'jpg', quality: 0.93, result });
  const pdf = async () => {
    const b64 = await cek('base64');
    const html = `<html><head><style>@page{margin:0;size:595px 842px}*{margin:0;padding:0}img{display:block;width:595px;height:841px}</style></head><body><img src="data:image/jpeg;base64,${b64}"/></body></html>`;
    return (await Print.printToFileAsync({ html, width: 595, height: 842, margins: { left: 0, top: 0, right: 0, bottom: 0 } })).uri;
  };
  const webPaylas = async (dosya: File) => {
    if (!navigator.canShare?.({ files: [dosya] })) {
      const a = document.createElement('a'); a.href = URL.createObjectURL(dosya); a.download = dosya.name; a.click();
      setNot('Kart indirildi.'); return;
    }
    try { await navigator.share({ files: [dosya] }); } catch (e) {
      // iPhone, hazırlık uzun sürünce paylaşım için bir dokunuş daha ister.
      if ((e as Error).name === 'NotAllowedError') { setHazir(dosya); setNot('Kart hazır. Göndermek için bir daha bas.'); } else if ((e as Error).name !== 'AbortError') throw e;
    }
  };
  const paylas = () => calis(async () => {
    const yazi = altYazi(k, imza);
    const kopya = await Clipboard.setStringAsync(yazi).catch(() => false);
    // Panoda uzun kalmasın: iki dakika sonra hâlâ bizim yazımızsa boşaltırız.
    if (kopya) setTimeout(async () => { if ((await Clipboard.getStringAsync().catch(() => '')) === yazi) Clipboard.setStringAsync('').catch(() => false); }, 120_000);
    if (WEB) await webPaylas(hazir ?? new File([await (await fetch(await cek('data-uri'))).blob()], 'kart.jpg', { type: 'image/jpeg' }));
    else {
      // Paylaşımdan sonra kartın geçici kopyası cihazda kalmaz.
      const uri = bicim === 'kagit' ? await pdf() : await cek('tmpfile');
      try { await Sharing.shareAsync(uri, bicim === 'kagit' ? { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' } : { UTI: 'public.jpeg', mimeType: 'image/jpeg' }); } finally { gecici.current.push(uri); }
    }
    if (kopya && bicim !== 'kagit') setNot((n) => n || 'Altına yazılacak yazıyı da kopyaladım, yapıştırman yeter. İki dakika sonra panodan silerim.');
  });
  const yazdir = () => calis(async () => {
    const uri = await pdf();
    try { await Print.printAsync({ uri }).catch((e) => { if (!/did not complete|cancel/i.test(String(e))) throw e; }); } finally { gecici.current.push(uri); }
  });

  return (
    <View style={{ flex: 1, backgroundColor: R.koz, overflow: 'hidden' }}>
      <StatusBar style="light" />
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <View ref={sahne} collapsable={false} style={{ width: sahneW }}><Kart {...ortak} w={sahneW} bicim={bicim} /></View>
      </View>
      <View style={{ flex: 1, backgroundColor: '#120906', paddingTop: ic.top + 4 }}>
        <View style={s.ustSatir}>
          <Pressable accessibilityRole="button" onPress={geri} hitSlop={8} style={s.geri}><Text maxFontSizeMultiplier={1.2} style={s.geriYazi}>Yeni kart</Text></Pressable>
          <View style={{ flexDirection: 'row' }}>
            {BICIM.map(([b, ad]) => (
              <Pressable key={b} accessibilityRole="button" accessibilityState={{ selected: bicim === b }} onPress={() => setBicim(b)} style={[s.bicim, bicim === b && { backgroundColor: R.sut }]}>
                <Text maxFontSizeMultiplier={1.1} style={[s.bicimYazi, bicim === b && { color: R.koz }]}>{ad}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Animated.View style={{ transform: [{ translateY: kay.interpolate({ inputRange: [0, 1], outputRange: [-height, 0] }) }] }}>
            <Kart {...ortak} w={onizlemeW} bicim={bicim} />
          </Animated.View>
        </View>
      </View>
      <View style={[s.alt, { paddingBottom: Math.max(ic.bottom, 14) }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
          {tasarimlar.map(([t, ad]) => (
            <Pressable key={t} accessibilityRole="button" accessibilityLabel={`${ad} tasarımı`} accessibilityState={{ selected: k.tasarim === t }} onPress={() => setK({ ...k, tasarim: t })} style={{ alignItems: 'center', minWidth: 70 }}>
              <View style={[s.kucuk, k.tasarim === t && { borderColor: R.kor }]}><Kart {...ortak} w={58} bicim="gonderi" tasarim={t} /></View>
              <Text maxFontSizeMultiplier={1.1} style={[s.kucukAd, k.tasarim === t && { color: R.kor }]}>{ad}</Text>
            </Pressable>
          ))}
        </View>
        {not ? <Text accessibilityLiveRegion="polite" style={s.not}>{not}</Text> : k.yazan === 'model' ? <Text style={s.not}>Sözleri telefonundaki yapay zekâ yazdı. Beğenmezsen Düzelt.</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Dugme ad="Düzelt" onPress={() => setDuzelt(true)} /></View>
          {bicim === 'kagit' && !WEB ? <View style={{ flex: 1 }}><Dugme ad="Yazdır" kapali={mesgul} onPress={yazdir} /></View> : null}
          <View style={{ flex: 1.4 }}><Dugme tur="dolu" ad={mesgul ? 'Hazırlanıyor' : hazir ? 'Gönder' : 'Paylaş'} kapali={mesgul} onPress={paylas} /></View>
        </View>
      </View>
      <Modal visible={duzelt} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setDuzelt(false)}>
        <Duzelt k={k} setK={setK} kapat={() => setDuzelt(false)} />
      </Modal>
    </View>
  );
}

function sorSil(sonra: () => void) {
  // Silme yarım kalırsa "Silemedim" deriz ve devam etmeyiz.
  const yap = () => silVeDevam(sonra);
  const soru = 'Bilgilerin, bağlı hesapların, şifren ve yorumların bu cihazdan silinir, uygulama baştan kurulur.';
  if (WEB) { if (window.confirm(soru)) yap(); } else Alert.alert('Baştan kurulsun mu?', soru, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: yap }]);
}

/** Beklenmedik bir hata beyaz ekranda bırakmasın; kullanıcı kendi çıkabilsin. */
class Emniyet extends Component<{ children: ReactNode }, { hata: boolean }> {
  state = { hata: false };
  static getDerivedStateFromError() { return { hata: true }; }
  render() {
    if (!this.state.hata) return this.props.children;
    const ac = () => this.setState({ hata: false });
    return (
      <View style={{ flex: 1, backgroundColor: R.koz, justifyContent: 'center', gap: 18, padding: 24 }}>
        <Text style={s.not}>Bir şey ters gitti. Bir daha açmayı dene.</Text>
        <Dugme tur="dolu" ad="Yeniden aç" onPress={ac} />
        <Dugme ad="Her şeyi sil, baştan kur" onPress={() => sorSil(ac)} />
      </View>
    );
  }
}

type Durum = 'bakiyor' | 'okunamadi' | 'kurulum' | 'kilitli' | 'acik';

function Ana() {
  const [durum, setDurum] = useState<Durum>('bakiyor');
  const [profil, setProfil] = useState<Profil | null>(null);
  const [k, setK] = useState<KartVerisi | null>(null);
  const [baglar, setBaglar] = useState<Baglar>({});
  const [z, setZ] = useState<ZekaProfili | null>(null);
  const [zDurum, setZDurum] = useState<ZekaDurumu>('yok');
  const [yaziyor, setYaziyor] = useState(false);
  // "Her şeyi sil" ya da kuruluma dönüş sırasında hazırlanan kart, bittiğinde ekrana gelmesin.
  const kartNesli = useRef(0);
  const [hakkimda, setHakkimda] = useState(false);
  const [kapak, setKapak] = useState(false);
  // Deneme modu: profil yalnız bellekte durur, depoya hiçbir şey yazılmaz, şifre sorulmaz.
  const [deneme, setDeneme] = useState(false);
  const denemeRef = useRef(false);
  denemeRef.current = deneme;

  // Kasa okunamadıysa "kayıt yok" sayma; yoksa kullanıcının bilgisinin üstüne yazarız.
  const bak = async () => {
    try {
      const kurulu = await kurulduMu();
      setProfil(await profilOku());
      setBaglar(await baglantilariOku());
      setZ(await zekaProfiliOku().catch(() => null));
      zekaDurumu().then(setZDurum);
      setDurum(kurulu ? 'kilitli' : 'kurulum');
    } catch { setDurum('okunamadi'); }
  };
  useEffect(() => { bak(); }, []);

  // Beş dakikadan uzun arkada kalırsa yine şifre sorar; değiştiricideki küçük resim de kapalı görünür.
  useEffect(() => {
    let gitti = 0;
    const abone = AppState.addEventListener('change', (a) => {
      setKapak(a !== 'active');
      if (a === 'background') gitti = Date.now();
      else if (a === 'active' && gitti) {
        const gecen = Date.now() - gitti;
        if (!denemeRef.current && (gecen < 0 || gecen > KILIT_SURESI)) { kartNesli.current++; setK(null); setHakkimda(false); setDurum((d) => (d === 'acik' ? 'kilitli' : d)); }
        gitti = 0;
      }
    });
    return () => abone.remove();
  }, []);

  const bastan = () => {
    kartNesli.current++;
    setZ(null);
    if (deneme) iziTemizle().catch(() => {}); setHakkimda(false); setK(null); setBaglar({}); setProfil(null); setDeneme(false); setDurum('kurulum'); };
  const denemeyeGec = () => { setK(null); setBaglar({}); setProfil({ ...BOS_PROFIL, ad: 'Misafir' }); setDeneme(true); setDurum('acik'); };
  const kapakGorunum = kapak && !WEB ? <View style={[StyleSheet.absoluteFill, { backgroundColor: R.koz }]} /> : null;

  if (durum === 'okunamadi') {
    return (
      <View style={{ flex: 1, backgroundColor: R.koz, justifyContent: 'center', gap: 18, padding: 24 }}>
        <StatusBar style="light" />
        <Text style={s.not}>Bilgilerine ulaşamadım. Silinmediler, bir daha deneyelim.</Text>
        <Dugme tur="dolu" ad="Bir daha dene" onPress={bak} />
        <Dugme ad="Her şeyi sil, baştan kur" onPress={() => sorSil(bak)} />
      </View>
    );
  }
  if (durum === 'bakiyor') return <View style={{ flex: 1, backgroundColor: R.koz }} />;
  if (durum === 'kurulum' || !profil) return <><StatusBar style="light" /><Kurulum bitti={(p) => { setProfil(p); setDeneme(false); setDurum('acik'); }} gec={denemeyeGec} /></>;
  if (durum === 'kilitli') return <><StatusBar style="light" /><Kilit profil={profil} acildi={() => setDurum('acik')} silindi={bastan} /></>;
  return (
    <>
      {k
        ? <Sonuc k={k} setK={setK} profil={profil} imza={imzaSatirlari(baglar)} geri={() => setK(null)} tema={z?.tema ?? temaSec(profil)} />
        : <Giris profil={profil} deneme={deneme} kurulumaDon={bastan} hakkimda={() => setHakkimda(true)} baglarDegisti={setBaglar} uslup={{ z, setZ, durum: zDurum, setDurum: setZDurum, silindi: () => { kartNesli.current++; } }} yaziyor={yaziyor} yap={async (m, f) => {
          if (yaziyor) return;
          titre(); setYaziyor(true);
          const nesil = kartNesli.current;
          // Telefondaki model varsa sözleri o yazar; yoksa ya da hata verirse kurallar (uygulama hiç beklemede kalmaz).
          try {
            const kart = await kartYazdir(m, deneme ? null : z, profil, f).catch(() => kartYap(m, f));
            if (nesil === kartNesli.current) setK(kart);
          } finally { setYaziyor(false); }
        }} />}
      <Modal visible={hakkimda} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setHakkimda(false)}>
        {hakkimda ? <Hakkimda profil={profil} deneme={deneme} kaydet={setProfil} kapat={() => setHakkimda(false)} silindi={bastan} kilitle={() => { setHakkimda(false); setDurum('kilitli'); }} /> : null}
        {kapakGorunum}
      </Modal>
      {kapakGorunum}
    </>
  );
}

export default function App() {
  const [hazir, hata] = useFonts({
    Firca: require('@expo-google-fonts/kaushan-script/400Regular/KaushanScript_400Regular.ttf'),
    Metin: require('@expo-google-fonts/sansita/400Regular/Sansita_400Regular.ttf'),
    Kalin: require('@expo-google-fonts/sansita/700Bold/Sansita_700Bold.ttf'),
  });
  if (!hazir && !hata) return <View style={{ flex: 1, backgroundColor: R.koz }} />;
  // Başka bir sitenin içine gömülürse çalışmaz (onay pencerelerine kandırılarak bastırılmasın).
  if (WEB && window.top !== window.self) return <View style={{ flex: 1, backgroundColor: R.koz, justifyContent: 'center', padding: 24 }}><Text style={s.not}>Bu uygulama başka bir sitenin içinde açılamaz.</Text></View>;
  return <SafeAreaProvider><Emniyet><Ana /></Emniyet></SafeAreaProvider>;
}

const s = StyleSheet.create({
  sutun: { paddingHorizontal: 20, width: '100%', maxWidth: 560, alignSelf: 'center' },
  ust: { paddingBottom: 50, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  soru: { fontFamily: 'Firca', fontSize: 34, lineHeight: 46, textShadowColor: 'rgba(26,14,9,0.35)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
  hakkimdaDugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(26,14,9,0.55)' },
  hakkimdaYazi: { fontFamily: 'Metin', fontSize: 16, color: R.sut },
  girdi: { backgroundColor: R.duman, color: R.sut, fontFamily: 'Metin', fontSize: 19, lineHeight: 26, minHeight: 96, padding: 16, paddingTop: 13, textAlignVertical: 'top', borderRadius: 16, borderWidth: 1, borderColor: '#8A6A55' },
  fotoDugme: { width: 124, borderRadius: 14, backgroundColor: R.duman, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fotoDugmeYazi: { fontFamily: 'Kalin', color: R.sut, fontSize: 16 },
  ornek: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: '#6E5243' },
  ornekYazi: { fontFamily: 'Metin', fontSize: 16, color: R.kor },
  bolum: { fontFamily: 'Firca', fontSize: 32, lineHeight: 44, color: R.sut },
  ustSatir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 6, zIndex: 1 },
  geri: { minHeight: 44, justifyContent: 'center' },
  geriYazi: { fontFamily: 'Kalin', fontSize: 16, color: R.kor },
  bicim: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 12 },
  bicimYazi: { fontFamily: 'Kalin', fontSize: 15, color: R.sut },
  alt: { backgroundColor: R.koz, paddingTop: 10, paddingHorizontal: 16, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  kucuk: { borderWidth: 2.5, borderColor: 'transparent', padding: 2, borderRadius: 3 },
  kucukAd: { fontFamily: 'Metin', fontSize: 13.5, color: R.sut },
  not: { fontFamily: 'Metin', fontSize: 17, lineHeight: 23, color: R.kor, textAlign: 'center' },
  serit: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 16, paddingBottom: 6, backgroundColor: R.duman },
  seritYazi: { fontFamily: 'Metin', fontSize: 14, lineHeight: 19, color: R.sut, flexShrink: 1 },
  seritDugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  seritDugmeYazi: { fontFamily: 'Kalin', fontSize: 15, color: R.kor, textDecorationLine: 'underline' },
});
