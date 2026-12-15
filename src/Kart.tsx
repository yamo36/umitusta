// Paylaşım kartı tasarımları. Ölçüler 1080 birimlik genişliğe göredir; `w` ekrandaki genişlik.
import { Image, Text, View } from 'react-native';
import firca from './firca-genislik.json';
import kalin from './kalin-genislik.json';
import { bol } from './satir';

export const R = { beyaz: '#FFFFFF', koz: '#1A0E09', duman: '#2E1B13', sut: '#FFF3E2', kor: '#FFB547', kirmizi: '#D9402B' };
export type Bicim = 'hikaye' | 'gonderi' | 'kagit';
export type Tasarim = 'foto' | 'renk' | 'defter';
export const ORAN: Record<Bicim, number> = { hikaye: 1920 / 1080, gonderi: 1350 / 1080, kagit: Math.SQRT2 };

export type KartVerisi = {
  baslik: string;
  alt: string;
  etiket: string;
  foto: string | null;
  tasarim: Tasarim;
  /** Sözleri kim yazdı: telefondaki model mi, kurallar mı. */
  yazan?: 'model' | 'kural';
};

const en = (tablo: Record<string, number>) => (s: string) => s.split('').reduce((t, c) => t + (tablo[c] ?? 0.55), 0);
const YAZI = { Kalin: { en: en(kalin), satir: 0.98, kutu: 1.22 }, Firca: { en: en(firca), satir: 1.06, kutu: 1.5 } };
const KARART = require('../assets/foto/karart.png');
const KAGIT = require('../assets/foto/kagit.jpg');

/** Renk koyu mu açık mı: üstüne yazılacak yazının rengini seçer. */
export const koyuMu = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.6;
};

function Baslik({ k, u, font, W = 952, H, renk, enBuyuk = 330, golge }: { k: KartVerisi; u: number; font: keyof typeof YAZI; W?: number; H: number; renk: string; enBuyuk?: number; golge?: boolean }) {
  const f = YAZI[font];
  const { satirlar, punto } = bol(k.baslik || ' ', (s) => Math.min(enBuyuk, W / Math.max(...s.map(f.en), 0.1), H / (s.length * f.satir)) * 0.97, 4);
  return (
    <View>
      {satirlar.map((s, i) => (
        <Text key={i} allowFontScaling={false} numberOfLines={1} style={[{ fontFamily: font, fontSize: punto * u, lineHeight: punto * f.kutu * u, marginBottom: i < satirlar.length - 1 ? -punto * (f.kutu - f.satir) * u : 0, color: renk, width: (W + 84) * u, marginLeft: -24 * u, paddingLeft: 24 * u }, golge && { textShadowColor: 'rgba(26,14,9,0.55)', textShadowRadius: 18 * u, textShadowOffset: { width: 0, height: 4 * u } }]}>{s}</Text>
      ))}
    </View>
  );
}

function Alt({ k, u, renk, orta }: { k: KartVerisi; u: number; renk: string; orta?: boolean }) {
  if (!k.alt) return null;
  const p = k.alt.length > 110 ? 36 : k.alt.length > 75 ? 43 : 50;
  return <Text allowFontScaling={false} numberOfLines={5} style={{ fontFamily: 'Metin', fontSize: p * u, lineHeight: p * 1.24 * u, color: renk, textAlign: orta ? 'center' : 'left' }}>{k.alt}</Text>;
}

function Etiket({ k, u, zemin, yazi }: { k: KartVerisi; u: number; zemin: string; yazi: string }) {
  if (!k.etiket.trim()) return null;
  const punto = Math.min(120, 560 / Math.max(YAZI.Kalin.en(k.etiket.trim()), 1));
  return (
    <View style={{ backgroundColor: zemin, paddingHorizontal: 28 * u, paddingTop: 10 * u, paddingBottom: 8 * u, transform: [{ rotate: '-4deg' }] }}>
      <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: 'Kalin', fontSize: punto * u, lineHeight: punto * 1.15 * u, color: yazi }}>{k.etiket.trim()}</Text>
    </View>
  );
}

/** Kartın altı: kişinin adı ve bağladığı hesaplar. */
function Imza({ u, ad, satirlar, renk }: { u: number; ad: string; satirlar: string[]; renk: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20 * u }}>
      <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: 'Firca', fontSize: 74 * u, lineHeight: 104 * u, color: renk, flexShrink: 1 }}>{ad}</Text>
      <View style={{ alignItems: 'flex-end' }}>
        {satirlar.slice(0, 3).map((s) => <Text key={s} allowFontScaling={false} numberOfLines={1} style={{ fontFamily: 'Metin', fontSize: 31 * u, lineHeight: 40 * u, color: renk }}>{s}</Text>)}
      </View>
    </View>
  );
}

export function Kart({ k, w, bicim, renk, ad, imza, tasarim = k.tasarim, tema = 'canli' }: { k: KartVerisi; w: number; bicim: Bicim; renk: string; ad: string; imza: string[]; tasarim?: Tasarim; tema?: 'sicak' | 'sade' | 'canli' | 'defter' | 'gece' }) {
  const u = w / 1080;
  const H = Math.round(1080 * ORAN[bicim]);
  // Hikâyede Instagram'ın kendi düğmeleri üstü ve altı kapatır; oraya yazı koymayız.
  const ust = bicim === 'hikaye' ? 200 : 64;
  const dip = bicim === 'hikaye' ? 210 : 56;
  const kutu = { width: w, height: H * u, overflow: 'hidden' as const };
  const kenar = { position: 'absolute' as const, left: 64 * u, right: 64 * u, bottom: dip * u };
  const foto = k.foto ? { uri: k.foto } : null;
  const renkYazi = koyuMu(renk) ? R.sut : R.koz;

  if (tasarim === 'defter') {
    const bw = 820; const bh = bicim === 'gonderi' ? 520 : 680;
    const altH = k.alt ? (k.alt.length > 60 ? 180 : 100) : 0;
    const fotoYer = foto ? bh + 90 : 0;
    return (
      <View style={[kutu, { backgroundColor: '#FCFAF6' }]}>
        <Image source={KAGIT} resizeMode="cover" style={{ position: 'absolute', width: w, height: w * (1920 / 1080) }} />
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 26 * u, backgroundColor: renk }} />
        <View style={{ position: 'absolute', left: 80 * u, right: 64 * u, top: (ust + (k.etiket ? 150 : 0)) * u }}>
          <Baslik k={k} u={u} font="Kalin" W={936} H={H - ust - dip - 160 - altH - fotoYer - (k.etiket ? 150 : 0)} renk={renk} enBuyuk={foto ? 240 : 330} />
          <View style={{ marginTop: 14 * u }}><Alt k={k} u={u} renk={R.koz} /></View>
        </View>
        {foto ? (
          <View style={{ position: 'absolute', left: ((1080 - bw) / 2) * u, bottom: (dip + 150) * u, width: bw * u, height: (bh + 60) * u, padding: 22 * u, backgroundColor: R.beyaz, transform: [{ rotate: '-2.5deg' }], boxShadow: `0 ${10 * u}px ${34 * u}px rgba(60,20,8,0.28)` }}>
            <Image source={foto} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          </View>
        ) : null}
        <View style={{ position: 'absolute', right: 56 * u, top: (ust - 10) * u }}><Etiket k={k} u={u} zemin={R.koz} yazi={R.sut} /></View>
        <View style={[kenar, { left: 80 * u }]}><Imza u={u} ad={ad} satirlar={imza} renk={R.koz} /></View>
      </View>
    );
  }

  if (tasarim === 'foto' && foto) {
    const fotoH = H * 0.8;
    return (
      <View style={[kutu, { backgroundColor: R.koz }]}>
        <Image source={foto} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: w, height: fotoH * u }} />
        <Image source={KARART} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: fotoH * 0.3 * u, width: w, height: (fotoH * 0.7 - 4) * u }} />
        <View style={{ position: 'absolute', left: 0, right: 0, top: (fotoH - 6) * u, bottom: 0, backgroundColor: R.koz }} />
        <View style={{ position: 'absolute', right: 56 * u, top: ust * u }}><Etiket k={k} u={u} zemin={renk} yazi={renkYazi} /></View>
        <View style={kenar}>
          <Baslik k={k} u={u} font="Firca" H={H * 0.3} renk={R.sut} enBuyuk={280} golge />
          <View style={{ marginTop: 12 * u, marginBottom: 40 * u }}><Alt k={k} u={u} renk={R.kor} /></View>
          <Imza u={u} ad={ad} satirlar={imza} renk={R.sut} />
        </View>
      </View>
    );
  }

  // Renk: düz zemin, büyük el yazısı. Fotoğraf yoksa varsayılan budur. Tema zemini değiştirir:
  // gece koyu zemin, sade açık zemin, diğerleri kişinin rengi.
  const zemin = tema === 'gece' ? R.koz : tema === 'sade' ? '#F7F4EF' : renk;
  const yaziRengi = tema === 'gece' ? R.sut : tema === 'sade' ? R.koz : renkYazi;
  return (
    <View style={[kutu, { backgroundColor: zemin }]}>
      {tema === 'gece' || tema === 'sade' ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 26 * u, backgroundColor: renk }} /> : null}
      <View style={{ position: 'absolute', right: 56 * u, top: ust * u }}><Etiket k={k} u={u} zemin={tema === 'gece' || tema === 'sade' ? renk : renkYazi} yazi={tema === 'gece' || tema === 'sade' ? renkYazi : renk} /></View>
      <View style={[kenar, { top: (ust + 130) * u }]}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Baslik k={k} u={u} font="Firca" H={H - ust - dip - 520} renk={yaziRengi} enBuyuk={360} />
          <View style={{ marginTop: 20 * u }}><Alt k={k} u={u} renk={yaziRengi} /></View>
        </View>
        <Imza u={u} ad={ad} satirlar={imza} renk={yaziRengi} />
      </View>
    </View>
  );
}
