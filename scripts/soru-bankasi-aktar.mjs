import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
// Şekil denetimi uygulamayla ortak; Node .ts dosyasını tip ayıklamasıyla okuyor.
import { gorselHatasi } from '../lib/soru-bankasi/gorsel-denetim.ts'

const argumanlar = process.argv.slice(2)
const denetle = argumanlar.includes('--denetle')
const kaynak = argumanlar.find((deger) => deger !== '--denetle')
if (!kaynak) throw new Error('Kullanım: node scripts/soru-bankasi-aktar.mjs <kaynakKlasör> [--denetle]')
// Konu kimliğinin öneki dersi söyler (lib/soru-bankasi/ders.ts). Türkçe küçük harf de
// geçer: programdaki kayıtlı kimlik `cog10-dirençli-alan`, kayıtlı kimlik yeniden adlandırılmaz.
const KONU_KIMLIGI = /^(mat|fzk|kim|byl|trh|cog|trk)[a-z0-9çğıöşü-]+$/
const kok = resolve(kaynak); const hedef = resolve('lib/soru-bankasi/veri'); const hatalar = []; const aktarilan = []

const mevcut = new Map()
const islenen = new Set()

// JSON nesnesinin alan sırası kimliği değiştirmez; dizi sırası ise içeriktir.
function kararliJson(deger) {
  if (Array.isArray(deger)) return deger.map(kararliJson)
  if (deger !== null && typeof deger === 'object') {
    return Object.fromEntries(Object.keys(deger).sort().map((k) => [k, kararliJson(deger[k])]))
  }
  return deger
}

function soruAnahtari(soru) {
  const gorsel = soru.gorsel?.tur === 'svg'
    ? ['svg', soru.gorsel.yol]
    : kararliJson(soru.gorsel ?? null)
  return JSON.stringify([soru.soru, soru.onculler ?? [], gorsel])
}

// Dizin tüm depoyu temsil eder. Bulunmayan hedef ilk aktarımda normaldir;
// başka bir okuma hatasında kısmi bir dizin üretmek yerine aktarımı durdur.
for (const dosya of await readdir(hedef).catch((hata) => {
  if (hata.code === 'ENOENT') return []
  throw hata
})) {
  if (!dosya.endsWith('.json')) continue
  const id = dosya.slice(0, -5)
  const sorular = JSON.parse(await readFile(join(hedef, dosya), 'utf8'))
  if (!KONU_KIMLIGI.test(id) || !Array.isArray(sorular) || sorular.some((soru) => !soru || typeof soru.soru !== 'string')) {
    throw new Error(`Mevcut soru dosyası geçersiz: ${dosya}`)
  }
  mevcut.set(id, sorular)
}

function soruGecerliMi(soru, dosya, sira) {
  const hata = (metin) => (hatalar.push(`${dosya} [${sira + 1}]: ${metin}`), false)
  if (!soru || typeof soru !== 'object') return hata('nesne değil')
  if (typeof soru.konu !== 'string' || !soru.konu) return hata('konu eksik')
  if (![1, 2, 3].includes(soru.zorluk)) return hata('zorluk 1–3 değil')
  if (typeof soru.soru !== 'string' || !soru.soru.trim() || soru.soru.length > 800) return hata('soru metni geçersiz')
  if (!Array.isArray(soru.siklar) || soru.siklar.length !== 5 || new Set(soru.siklar).size !== 5 || !soru.siklar.every((s) => typeof s === 'string' && s.trim())) return hata('beş farklı şık yok')
  if (![0, 1, 2, 3, 4].includes(soru.dogru) || typeof soru.cozum !== 'string' || !soru.cozum.trim()) return hata('cevap ya da çözüm geçersiz')
  if (soru.onculler !== undefined && soru.onculler !== null && (!Array.isArray(soru.onculler) || !soru.onculler.every((a) => typeof a === 'string'))) return hata('öncüller geçersiz')
  if (soru.gorsel !== undefined && soru.gorsel !== null) {
    const sekilHatasi = gorselHatasi(soru.gorsel)
    if (sekilHatasi) return hata(`görsel biçimi geçersiz: ${sekilHatasi}`)
  }
  return true
}

for (const sinif of await readdir(kok, { withFileTypes: true })) {
  if (!sinif.isDirectory() || !/^(9|10|11)$/.test(sinif.name)) continue
  const klasor = join(kok, sinif.name)
  for (const dosya of await readdir(klasor)) {
    if (!dosya.endsWith('.json')) continue
    const yol = join(klasor, dosya); let ham
    try { ham = JSON.parse(await readFile(yol, 'utf8')) } catch { hatalar.push(`${yol}: JSON okunamadı`); continue }
    if (!Array.isArray(ham)) { hatalar.push(`${yol}: kök dizi değil`); continue }
    const id = dosya.slice(0, -5); const gorulen = new Set()
    if (!KONU_KIMLIGI.test(id)) { hatalar.push(`${yol}: konu kimliği geçersiz`); continue }
    if (islenen.has(id)) { hatalar.push(`${yol}: aynı konu birden fazla dosyada verilmiş`); continue }
    islenen.add(id)
    const sorular = ham.filter((soru, sira) => soruGecerliMi(soru, yol, sira)).filter((soru, sira) => {
      if (soru.konu !== id) { hatalar.push(`${yol} [${sira + 1}]: konu kimliği dosya adıyla uyuşmuyor`); return false }
      // Aynı soru cümlesi farklı öncüller veya şekillerle kullanılabilir.
      const anahtar = soruAnahtari(soru)
      if (gorulen.has(anahtar)) { hatalar.push(`${yol} [${sira + 1}]: aynı soru bu dosyada birden fazla kez var`); return false }
      gorulen.add(anahtar); return true
    }).map(({ tip, kontrol_py, gorsel, onculler, ...soru }) => ({ ...soru, ...(onculler?.length ? { onculler } : {}), ...(gorsel ? { gorsel } : {}) })).sort((a, b) => a.zorluk - b.zorluk)
    // Eski soruların sırası kayıtlı öğrenci yanıtlarının indeksidir.
    // Yalnız yeni soruları sırala ve sona ekle. Tekrar aktarma bir kopya üretmez.
    const eskiler = mevcut.get(id) ?? []
    const oncekiSorular = new Map(eskiler.map((soru) => [soruAnahtari(soru), soru]))
    const eklenecek = sorular.filter((soru) => {
      const eski = oncekiSorular.get(soruAnahtari(soru))
      if (!eski) return true
      if (!isDeepStrictEqual(eski, soru)) {
        hatalar.push(`${yol}: mevcut soru farklı bilgilerle tekrar verilmiş; düzeltmeyi mevcut sırasında yap`)
      }
      return false
    })
    if (!eklenecek.length) continue
    aktarilan.push({ id, sorular: [...eskiler, ...eklenecek] })
  }
}

if (hatalar.length) {
  console.error(`Aktarım durduruldu; hiçbir dosya yazılmadı:\n${hatalar.join('\n')}`)
  process.exit(1)
}

// Dizin yalnız bu partiyi değil bütün veriyi listeler: tek dersi aktarmak ötekileri dizinden düşürmesin.
const sayilar = new Map([...mevcut].map(([id, sorular]) => [id, sorular.length]))
for (const { id, sorular } of aktarilan) sayilar.set(id, sorular.length)
const satirlar = [...sayilar].map(([id, sayi]) => ({ id, sayi })).sort((a, b) => a.id.localeCompare(b.id)).map(({ id, sayi }) => `  '${id}': { sayi: ${sayi}, yukle: () => import('./veri/${id}.json') as unknown as Promise<{ default: BankaSorusu[] }> },`).join('\n')
const dizin = `/* Bu dosya soru-bankasi-aktar.mjs tarafından veri eşlemesiyle güncellenir. */
import { programBul } from '../konu'
import { programDersi, type BankaDersi } from './ders'
import type { BankaSorusu } from './tip'

export type BankaKonusu = { id: string; ad: string; sayi: number; yukle?: () => Promise<{ default: BankaSorusu[] }> }
export type BankaTemasi = { id: string; ad: string; konular: BankaKonusu[] }
export type BankaSinifi = { sinif: 9 | 10 | 11; temalar: BankaTemasi[] }

export const AKTARILAN_KONULAR: Record<string, Pick<BankaKonusu, 'sayi' | 'yukle'>> = {
${satirlar}
}

/** Bir dersin 9–11 dizini: programdaki her konu; verisi gelmemiş konu \`sayi: 0\` ("Yakında"). */
function dizinKur(ders: BankaDersi): BankaSinifi[] { return ([9, 10, 11] as const).map((sinif) => { const program = programBul(programDersi(ders), sinif); return { sinif, temalar: (program?.temalar ?? []).map((tema) => ({ id: tema.id, ad: tema.ad, konular: tema.konular.map((konu) => ({ id: konu.id, ad: konu.ad, ...(AKTARILAN_KONULAR[konu.id] ?? { sayi: 0 }) })) })) } }) }
export const BANKA_DIZINLERI: Record<BankaDersi, BankaSinifi[]> = { matematik: dizinKur('matematik'), fizik: dizinKur('fizik'), kimya: dizinKur('kimya'), biyoloji: dizinKur('biyoloji'), tarih: dizinKur('tarih'), cografya: dizinKur('cografya'), edebiyat: dizinKur('edebiyat') }
export function bankaKonusuBul(id: string): BankaKonusu | undefined { return Object.values(BANKA_DIZINLERI).flat().flatMap((sinif) => sinif.temalar).flatMap((tema) => tema.konular).find((konu) => konu.id === id) }
`
if (!denetle) {
  await mkdir(hedef, { recursive: true })
  for (const { id, sorular } of aktarilan) {
    await writeFile(join(hedef, `${id}.json`), JSON.stringify(sorular), 'utf8')
  }
  // Soru dosyaları yazılmış ama dizin yazılamamışsa, yeni soru olmasa da onar.
  const dizinYolu = resolve('lib/soru-bankasi/dizin.ts')
  const oncekiDizin = await readFile(dizinYolu, 'utf8').catch((hata) => {
    if (hata.code === 'ENOENT') return null
    throw hata
  })
  if (oncekiDizin !== dizin) await writeFile(dizinYolu, dizin, 'utf8')
}
console.log(`${aktarilan.length} konuda yeni soru ${denetle ? 'doğrulandı (yazılmadı)' : 'aktarıldı'}.`)
