// Yayından önce: `node sunucu/davet-sitesi/denetle.mjs`. Eksik değer varsa çıkış kodu 1.
import { readFileSync } from 'node:fs'

const y = JSON.parse(readFileSync(new URL('./yapilandirma.json', import.meta.url), 'utf8'))
const eksik = []
if (!/^[A-Z0-9]{10}$/.test(y.appleEkipKimligi ?? '')) {
  eksik.push('appleEkipKimligi: Apple Developer › Membership details › Team ID (10 karakter). Yokken iPhone’da link uygulamayı açmaz.')
}
if (!y.androidImzalari.length || y.androidImzalari.some((i) => !/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(i))) {
  eksik.push('androidImzalari: Play Console › Uygulama imzalama › SHA-256 sertifika parmak izi. Yokken Android’de link uygulamayı açmaz.')
}
for (const e of eksik) console.warn(`UYARI  ${e}`)
if (eksik.length === 0) console.log('Yapılandırma tam.')
process.exitCode = eksik.length ? 1 : 0
