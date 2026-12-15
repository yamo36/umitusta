// Ekranların ortak parçaları.
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { R } from './Kart';

export const titre = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

export function Dugme({ ad, onPress, tur = 'bos', kapali }: { ad: string; onPress: () => void; tur?: 'dolu' | 'bos'; kapali?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={kapali} onPress={onPress}
      style={({ pressed }) => [s.dugme, tur === 'dolu' ? { backgroundColor: R.kirmizi } : { backgroundColor: R.duman }, pressed && { transform: [{ scale: 0.97 }], opacity: 0.85 }, kapali && { opacity: 0.5 }]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[s.dugmeYazi, tur === 'dolu' && { color: R.beyaz }]}>{ad}</Text>
    </Pressable>
  );
}

export function Alan({ etiket, style, ...g }: TextInputProps & { etiket: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.etiket}>{etiket}</Text>
      <TextInput accessibilityLabel={etiket} placeholderTextColor="#A88F7C" selectionColor={R.kor} keyboardAppearance="dark" style={[s.alan, style]} {...g} />
    </View>
  );
}

const s = StyleSheet.create({
  dugme: { minHeight: 54, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  dugmeYazi: { fontFamily: 'Kalin', fontSize: 18, color: R.sut },
  etiket: { fontFamily: 'Metin', fontSize: 16, color: R.sut },
  alan: { backgroundColor: R.duman, borderRadius: 12, borderWidth: 1, borderColor: '#8A6A55', paddingHorizontal: 14, paddingVertical: 11, fontFamily: 'Metin', fontSize: 18, color: R.sut },
});
