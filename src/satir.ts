/** Metni, `punto`yu en büyük yapan satırlara böler. Uzun metinde kelimeler eşit dağıtılır. */
export function bol(metin: string, punto: (satirlar: string[]) => number, enCok = 5) {
  const k = metin.trim().split(/\s+/);
  let iyi = [metin.trim()];
  let en = punto(iyi);
  // "mı", "ve" gibi kısa kelimeler tek başına satır olmasın.
  const tekKalan = (s: string[]) => (s.length > 1 && s.some((x) => x.length <= 3) ? 0.7 : 1);
  const dene = (i: number, satirlar: string[]) => {
    if (i === k.length) {
      const p = punto(satirlar) * tekKalan(satirlar);
      if (p > en * 1.02) { en = p; iyi = satirlar; }
      return;
    }
    if (satirlar.length >= enCok) return;
    for (let j = i + 1; j <= k.length; j++) dene(j, [...satirlar, k.slice(i, j).join(' ')]);
  };
  if (k.length <= 10) {
    dene(0, []);
  } else {
    const n = Math.ceil(k.length / enCok);
    iyi = Array.from({ length: enCok }, (_, i) => k.slice(i * n, (i + 1) * n).join(' ')).filter(Boolean);
    en = punto(iyi);
  }
  return { satirlar: iyi, punto: punto(iyi) };
}
