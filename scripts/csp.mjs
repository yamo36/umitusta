// Web derlemesinden sonra çalışır: takas aracının TAM adresini sayfanın güvenlik kuralına (CSP) ekler.
// Joker adres (*) kabul edilmez; yoksa "başka adrese bağlanma" kuralı sulanır.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const ortam = { ...process.env };
if (existsSync('.env')) {
  for (const satir of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && ortam[m[1]] === undefined) ortam[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const adres = (ortam.EXPO_PUBLIC_TAKAS_URL || '').trim();
const sayfa = 'dist/index.html';
if (!adres) { console.log('Takas adresi yok; CSP olduğu gibi kaldı.'); process.exit(0); }
let koken;
try { koken = new URL(adres).origin; } catch { console.error('EXPO_PUBLIC_TAKAS_URL geçerli bir adres değil.'); process.exit(1); }
if (!koken.startsWith('https://') || koken.includes('*')) { console.error('Takas adresi https olmalı ve joker (*) içermemeli.'); process.exit(1); }
const html = readFileSync(sayfa, 'utf8');
const yeni = html.replace(/connect-src ([^;"]*)/, (tam, liste) => (liste.split(/\s+/).includes(koken) ? tam : `connect-src ${liste} ${koken}`));
if (yeni === html && !html.includes(koken)) { console.error('CSP içinde connect-src bulunamadı.'); process.exit(1); }
writeFileSync(sayfa, yeni);
console.log(`CSP connect-src'ye eklendi: ${koken}`);
