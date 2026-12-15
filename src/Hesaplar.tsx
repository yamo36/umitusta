// Hesaplar paneli. Giriş her zaman platformun kendi sayfasında olur; uygulama şifre görmez.
// Platformun verdiği erişim anahtarı hiçbir yere yazılmaz: cevaptan yalnız görünen ad çıkarılır, anahtar atılır.
import { AuthRequest, AuthSessionResult, exchangeCodeAsync, makeRedirectUri, ResponseType } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { R } from './Kart';
import { Dugme, titre } from './parca';
import { Baglanti, HesapId, baglantiSil, baglantiYaz, baglantilariOku } from './kasa';
import { SAGLAYICILAR, Saglayici, TAKAS_ADRESI, elleDogrula, hataMetni, kimlikAdi } from './saglayicilar';

const WEB = Platform.OS === 'web';
// Web'de dönüş, uygulamanın kendi adresi (alt klasörde yayınlansa da doğru olsun); telefonda cepte://baglandi.
const DONUS = WEB ? `${window.location.origin}${window.location.pathname}` : makeRedirectUri({ scheme: 'cepte', path: 'baglandi' });

type Hazir = { istek: AuthRequest; donus: string };

function istekKur(s: Saglayici): Hazir {
  const o = s.oauth!;
  // Köprülü platformda (LinkedIn) telefon dönüşü takas aracının /donus adresinden geçer.
  const donus = o.kopru && !WEB ? `${TAKAS_ADRESI}/donus` : o.yerelDonus ?? DONUS;
  const ayrac = o.kapsamAyraci ?? ' ';
  const istek = new AuthRequest({
    clientId: o.clientId,
    redirectUri: donus,
    responseType: ResponseType.Code,
    usePKCE: true,
    // AuthRequest kapsamları boşlukla birleştirir; virgül isteyen platformlara tek parça veriyoruz.
    scopes: ayrac === ' ' ? o.kapsamlar : [o.kapsamlar.join(ayrac)],
    extraParams: { ...(o.clientIdAdi ? { [o.clientIdAdi]: o.clientId } : {}), ...(o.ekParametre ?? {}) },
  });
  return { istek, donus };
}

type AnahtarCevabi = { ok?: boolean; access_token?: string; refresh_token?: string; expires_in?: number; id_token?: string; user_id?: string | number; open_id?: string; error?: string };

/** Kodu anahtara çevirir, anahtarı KULLANMADAN cevaptan yalnız görünen adı çıkarır; anahtar saklanmaz. */
async function bagliBilgisi(s: Saglayici, h: Hazir, kod: string): Promise<Baglanti> {
  const o = s.oauth!;
  let c: AnahtarCevabi;
  if (o.takas) {
    // Gizli anahtar yayınlayanın kendi aracında durur; araç cevabı iletir. Kod ve anahtar o araçtan geçer.
    const r = await fetch(`${TAKAS_ADRESI}/takas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ saglayici: s.id, code: kod, code_verifier: h.istek.codeVerifier, redirect_uri: h.donus }),
    });
    c = (await r.json()) as AnahtarCevabi;
    if (!r.ok || c.error || c.ok !== true) throw new Error(c.error ?? `takas ${r.status}`);
  } else {
    const t = await exchangeCodeAsync(
      { clientId: o.clientId, code: kod, redirectUri: h.donus, extraParams: { code_verifier: h.istek.codeVerifier ?? '' } },
      { tokenEndpoint: o.anahtarAdresi },
    );
    c = { access_token: t.accessToken, refresh_token: t.refreshToken, expires_in: t.expiresIn, id_token: t.idToken };
  }
  const kim = kimlikAdi(c.id_token) || (c.user_id ? `#${c.user_id}` : '') || 'Bağlı';
  return { kim, zaman: Date.now() };
}

const ONCE_KURULUM = 'Önce kurulumu yap. Deneme modunda hiçbir şey kaydedilmiyor.';

function Kart({ s, b, hazir, degisti, deneme }: { s: Saglayici; b?: Baglanti; hazir?: Hazir; degisti: () => void; deneme?: boolean }) {
  const [numara, setNumara] = useState('');
  const [kullanici, setKullanici] = useState(b?.kullanici ?? '');
  // Platform kullanıcı adını anahtarsız veremiyor; kartta görünmesini isteyen kendisi yazar.
  const adSorulur = ['instagram', 'tiktok', 'youtube', 'linkedin', 'snapchat', 'discord'].includes(s.id);
  const adKaydet = async () => {
    const yazilan = kullanici.trim().replace(/^@+/, '');
    const temiz = yazilan ? elleDogrula(s.id, yazilan) : '';
    if (temiz === null) { setNot('Kullanıcı adında yalnız harf, rakam, nokta, tire ve alt çizgi olsun.'); return; }
    try { await baglantiYaz(s.id, { ...b!, kullanici: temiz || undefined }); setNot(temiz ? 'Kartın altına yazılacak.' : 'Kartta görünmeyecek.'); degisti(); } catch { setNot('Kaydedemedim. Bir daha dene.'); }
  };
  const [mesgul, setMesgul] = useState(false);
  const [not, setNot] = useState('');

  const bagla = async () => {
    if (deneme) { setNot(ONCE_KURULUM); return; }
    if (s.numara) {
      const temiz = numara.replace(/[^\d+]/g, '');
      if (temiz.replace(/\D/g, '').length < 10) { setNot('Numarayı ülke koduyla yaz: +90 5xx xxx xx xx'); return; }
      try { await baglantiYaz(s.id, { kim: temiz, numara: temiz, zaman: Date.now() }); } catch { setNot('Kaydedemedim. Bir daha dene.'); return; }
      degisti();
      return;
    }
    if (s.elleAd) {
      const ad = elleDogrula(s.id, kullanici);
      if (!ad) { setNot('Telegram kullanıcı adı 5-32 karakter olur; harf, rakam ve alt çizgi içerir.'); return; }
      try { await baglantiYaz(s.id, { kim: `@${ad}`, kullanici: ad, zaman: Date.now() }); } catch { setNot('Kaydedemedim. Bir daha dene.'); return; }
      degisti();
      return;
    }
    if (!hazir || mesgul) return;
    setMesgul(true); setNot(''); titre();
    try {
      // Web'de pencere yalnız dokunuşun içinde açılabilir; istek önceden hazırlandı.
      let sonuc: AuthSessionResult;
      if (s.oauth!.kopru && !WEB && hazir.istek.url) {
        // Platform köprüye döner, köprü uygulamaya; durum (state) denetimini parseReturnUrl yapar.
        const r = await WebBrowser.openAuthSessionAsync(hazir.istek.url, DONUS);
        sonuc = r.type === 'success' ? hazir.istek.parseReturnUrl(r.url) : { type: r.type === 'cancel' ? 'cancel' : 'dismiss' };
      } else {
        sonuc = await hazir.istek.promptAsync({ authorizationEndpoint: s.oauth!.yetkiAdresi });
      }
      if (sonuc.type === 'success' && sonuc.params.code) {
        await baglantiYaz(s.id, await bagliBilgisi(s, hazir, sonuc.params.code));
        degisti();
      } else if (sonuc.type === 'error') {
        const neden = hataMetni(sonuc.params, hazir.istek.state);
        setNot(neden ? `${s.ad} izin vermedi (${neden}).` : 'Giriş yarıda kaldı. Bir daha dene.');
      }
    } catch (e) {
      console.warn(e);
      setNot('Bağlanamadım. Bir daha dene; olmazsa platform ayarlarına bakılması gerekiyor.');
    } finally { setMesgul(false); }
  };

  const kopar = () => {
    if (deneme) { setNot(ONCE_KURULUM); return; }
    const yap = async () => { try { await baglantiSil(s.id); } catch { setNot('Silemedim, bir daha dene.'); return; } degisti(); };
    const soru = `${s.ad} bağlantısı bu cihazdan silinsin mi?${s.izinSayfasi ? ' İzni platformdan da kaldırmak için alttaki bağlantıyı kullan.' : s.izinYolu ? ` İzni platformdan da kaldırmak için: ${s.izinYolu}.` : ''}`;
    if (WEB) { if (window.confirm(soru)) yap(); } else Alert.alert('Bağlantı silinsin mi?', soru, [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Sil', style: 'destructive', onPress: yap }]);
  };

  return (
    <View style={s2.kart}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[s2.nokta, { backgroundColor: s.renk }]} />
        <Text style={s2.ad}>{s.ad}</Text>
        {b ? <Text numberOfLines={1} style={s2.bagli}>Bağlı · {b.kim}</Text> : null}
      </View>
      <Text style={s2.ne}>{s.ne}</Text>
      {s.oauth?.takas ? <Text style={s2.eksik}>Bu bağlantı, uygulamayı yayınlayanın takas aracından geçer. Yalnız güvendiğin yayıncının uygulamasını kullan.</Text> : null}
      {b ? (
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 140 }}><Dugme ad="Bağlantıyı sil" onPress={kopar} /></View>
          {s.izinSayfasi ? <View style={{ flex: 1, minWidth: 140 }}><Dugme ad="İzni platformdan kaldır" onPress={() => Linking.openURL(s.izinSayfasi!)} /></View> : null}
          {!s.izinSayfasi && s.izinYolu ? <Text style={[s2.eksik, { width: '100%' }]}>İzni platformdan kaldırmak için: {s.izinYolu}</Text> : null}
          {adSorulur ? (
            <View style={{ width: '100%', gap: 8 }}>
              <TextInput value={kullanici} onChangeText={setKullanici} autoCapitalize="none" autoCorrect={false} maxLength={41} placeholder="Kartta görünecek kullanıcı adın (isteğe bağlı)" placeholderTextColor="#A88F7C" accessibilityLabel={`${s.ad} kullanıcı adın`} style={s2.alan} />
              <Dugme ad="Kullanıcı adını kaydet" onPress={adKaydet} />
            </View>
          ) : null}
        </View>
      ) : s.eksik ? (
        <Text style={s2.eksik}>{s.eksik}</Text>
      ) : (
        <>
          {s.elleAd ? <TextInput value={kullanici} onChangeText={setKullanici} autoCapitalize="none" autoCorrect={false} maxLength={33} placeholder={`@${s.elleAd.ornek}`} placeholderTextColor="#A88F7C" accessibilityLabel={`${s.ad} kullanıcı adın`} style={s2.alan} /> : null}
          {s.numara ? <TextInput value={numara} onChangeText={setNumara} keyboardType="phone-pad" placeholder="+90 5xx xxx xx xx" placeholderTextColor="#A88F7C" accessibilityLabel={`${s.ad} numaran`} style={s2.alan} /> : null}
          <Dugme tur="dolu" ad={mesgul ? 'Bekleniyor' : s.numara ? 'Numaramı kaydet' : s.elleAd ? 'Kullanıcı adımı kaydet' : `${s.ad} ile bağlan`} kapali={mesgul || (!s.numara && !s.elleAd && !hazir)} onPress={bagla} />
        </>
      )}
      {not ? <Text accessibilityLiveRegion="polite" style={s2.eksik}>{not}</Text> : null}
    </View>
  );
}

export function Hesaplar({ degisti, deneme }: { degisti?: (b: Partial<Record<HesapId, Baglanti>>) => void; deneme?: boolean }) {
  const [baglar, setBaglar] = useState<Partial<Record<HesapId, Baglanti>>>({});
  const hazirlar = useRef<Partial<Record<HesapId, Hazir>>>({});
  const [, yenile] = useState(0);

  const oku = async () => {
    // Deneme modunda depoya hiç dokunmayız.
    const b = deneme ? {} : await baglantilariOku().catch(() => ({}));
    setBaglar(b); degisti?.(b);
  };
  useEffect(() => {
    oku();
    // PKCE anahtarını önceden üretiriz: web tarayıcısı pencereyi yalnız dokunuş anında açtırır.
    (async () => {
      for (const s of SAGLAYICILAR) {
        if (!s.oauth || s.eksik) continue;
        const h = istekKur(s);
        await h.istek.makeAuthUrlAsync({ authorizationEndpoint: s.oauth.yetkiAdresi }).catch(() => {});
        hazirlar.current[s.id] = h;
      }
      yenile((n) => n + 1);
    })();
  }, []);

  return (
    <View style={{ gap: 12 }}>
      <Text style={s2.uyari}>Şifreni hiçbir zaman görmeyiz. Giriş, platformun kendi sayfasında olur. Platformun verdiği erişim anahtarı saklanmaz; bu cihazda yalnız bağlı olduğun ve görünen adın kalır.</Text>
      {SAGLAYICILAR.map((s) => (
        <Kart key={s.id} s={s} b={baglar[s.id]} deneme={deneme} hazir={hazirlar.current[s.id]} degisti={() => { delete hazirlar.current[s.id]; if (s.oauth && !s.eksik) { const h = istekKur(s); h.istek.makeAuthUrlAsync({ authorizationEndpoint: s.oauth.yetkiAdresi }).catch(() => {}).finally(() => { hazirlar.current[s.id] = h; yenile((n) => n + 1); }); } oku(); }} />
      ))}
    </View>
  );
}

const s2 = StyleSheet.create({
  kart: { backgroundColor: R.duman, borderRadius: 16, padding: 16, gap: 10 },
  nokta: { width: 14, height: 14, borderRadius: 7 },
  ad: { fontFamily: 'Kalin', fontSize: 19, color: R.sut },
  bagli: { fontFamily: 'Metin', fontSize: 15, color: R.kor, flexShrink: 1, marginLeft: 'auto' },
  ne: { fontFamily: 'Metin', fontSize: 15, lineHeight: 21, color: '#D9C3AE' },
  eksik: { fontFamily: 'Metin', fontSize: 14, lineHeight: 20, color: '#BFA898', fontStyle: 'italic' },
  uyari: { fontFamily: 'Metin', fontSize: 15, lineHeight: 22, color: R.sut },
  alan: { backgroundColor: R.koz, borderRadius: 12, borderWidth: 1, borderColor: '#8A6A55', paddingHorizontal: 14, paddingVertical: 11, fontFamily: 'Metin', fontSize: 18, color: R.sut },
});
