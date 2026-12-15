// "Senin üslubun": telefondaki modelle kişiye özel üslup ve tema profili. Yazdıkların cihazdan çıkmaz.
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { R } from './Kart';
import { Dugme, titre } from './parca';
import { Profil, ZekaProfili, profilNesli, zekaProfiliSil, zekaProfiliYazEger } from './kasa';
import { ZekaDurumu, profilCikar, temaSec, zekaHazirla } from './zeka';

const WEB = Platform.OS === 'web';
const TEMA_ADI = { sicak: 'Sıcak', sade: 'Sade', canli: 'Canlı', defter: 'Defter', gece: 'Gece' } as const;
const MODEL_ADI = WEB ? 'tarayıcının kendi yapay zekâsı' : Platform.OS === 'ios' ? 'iPhone’unun kendi yapay zekâsı (Apple Intelligence)' : 'telefonunun kendi yapay zekâsı (Gemini Nano)';

export function Uslup({ profil, z, setZ, durum, setDurum, deneme, silindi }: {
  profil: Profil; z: ZekaProfili | null; setZ: (z: ZekaProfili | null) => void;
  durum: ZekaDurumu; setDurum: (d: ZekaDurumu) => void; deneme: boolean; silindi?: () => void;
}) {
  const [mesgul, setMesgul] = useState(false);
  const [not, setNot] = useState('');

  const cikar = async () => {
    if (deneme) { setNot('Önce kurulumu yap; deneme modunda hiçbir şey kaydedilmez.'); return; }
    if (mesgul) return;
    setMesgul(true); setNot(''); titre();
    const nesil = profilNesli();
    try {
      // Android ve tarayıcıda model ilk sefer indirilir; iPhone'da Apple'ın kendi ayarı yönetir.
      if (durum === 'indirilebilir') {
        const d = await zekaHazirla();
        setDurum(d);
        if (d !== 'hazir') { setNot('Model indirilemedi. Telefon ayarlarından yapay zekânın açık olduğuna bak.'); return; }
      }
      const yeni = await profilCikar(profil);
      if (!yeni) { setNot('Bu sefer olmadı. Bir daha dene; olmazsa kurallarla devam ederim.'); return; }
      // Bu arada "Profilimi sil" ya da "Her şeyi sil" denmişse geç gelen profili yazmayız.
      if (!(await zekaProfiliYazEger(nesil, yeni))) return;
      setZ(yeni);
    } catch { setNot('Profili kaydedemedim. Bir daha dene.'); } finally { setMesgul(false); }
  };

  const sil = async () => {
    try { await zekaProfiliSil(); silindi?.(); setZ(null); setNot('Profilin silindi.'); } catch { setNot('Silemedim. Bir daha dene.'); }
  };

  if (z) {
    return (
      <View style={s.kart}>
        <Text style={s.ozet}>{z.ozet}</Text>
        {z.sozluk.length ? <Text style={s.kucuk}>Sık kullanacağım kelimeler: {z.sozluk.join(', ')}</Text> : null}
        <Text style={s.kucuk}>Tema: {TEMA_ADI[z.tema]}. Bu profili {MODEL_ADI} çıkardı; yalnız bu cihazda duruyor.</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Dugme ad={mesgul ? 'Çıkarıyorum' : 'Yeniden çıkar'} kapali={mesgul || durum === 'yok'} onPress={cikar} /></View>
          <View style={{ flex: 1 }}><Dugme ad="Profilimi sil" kapali={mesgul} onPress={sil} /></View>
        </View>
        {not ? <Text accessibilityLiveRegion="polite" style={s.not}>{not}</Text> : null}
      </View>
    );
  }

  if (durum === 'yok') {
    return (
      <View style={s.kart}>
        <Text style={s.metin}>Bu cihazda yerleşik yapay zekâ yok ya da kapalı. Temayı anlattığın işe göre seçtim: <Text style={s.vurgu}>{TEMA_ADI[temaSec(profil)]}</Text>. Kartlar kurallarla yazılır.</Text>
        {not ? <Text accessibilityLiveRegion="polite" style={s.not}>{not}</Text> : null}
      </View>
    );
  }

  return (
    <View style={s.kart}>
      <Text style={s.metin}>Anlattıklarından sana özel bir üslup ve tema çıkarabilirim. Bunu {MODEL_ADI} yapar: <Text style={s.vurgu}>yazdıkların internete gitmez</Text>. Modele yalnız işin, isteğin ve konuşma tarzın verilir; adın ve doğum günün verilmez, o alanlara da adını yazma.{durum === 'indirilebilir' ? ' Modelin kendisi ilk seferde internetten bir kez indirilir.' : ''}</Text>
      <Dugme tur="dolu" ad={mesgul ? 'Çıkarıyorum' : durum === 'indirilebilir' ? 'Modeli indir ve profilimi çıkar' : 'Profilimi çıkar'} kapali={mesgul} onPress={cikar} />
      {not ? <Text accessibilityLiveRegion="polite" style={s.not}>{not}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: R.duman, borderRadius: 16, padding: 16, gap: 12 },
  ozet: { fontFamily: 'Firca', fontSize: 24, lineHeight: 34, color: R.sut },
  metin: { fontFamily: 'Metin', fontSize: 16, lineHeight: 23, color: R.sut },
  vurgu: { fontFamily: 'Kalin', color: R.kor },
  kucuk: { fontFamily: 'Metin', fontSize: 14, lineHeight: 20, color: '#D9C3AE' },
  not: { fontFamily: 'Metin', fontSize: 15, lineHeight: 21, color: R.kor },
});
