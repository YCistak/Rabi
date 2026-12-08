import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Soyutlama sınırı (plan §8.5, §8.10): uygulama kodu Firebase'i doğrudan
 * import etmez; yalnızca `lib/bulut/firebase/` eder. ESLint yok, bu yüzden
 * kaynak dosyalar metin olarak taranır (kod çalıştırılmaz).
 */

const KOK = process.cwd()
// `kurallar-test/`: Rules testleri emülatöre Firebase SDK ile bağlanır; uygulama kodu değil.
const ATLANAN = new Set(['node_modules', 'out', '.next', 'android', 'ios', '.claude', '.git', 'reports', 'kurallar-test'])
const FIREBASE_KLASORU = ['lib', 'bulut', 'firebase'].join('/')

function dosyalar(klasor: string): string[] {
  const cikti: string[] = []
  for (const ad of readdirSync(klasor)) {
    if (ATLANAN.has(ad)) continue
    const yol = join(klasor, ad)
    const durum = statSync(yol)
    if (durum.isDirectory()) cikti.push(...dosyalar(yol))
    else if (/\.(ts|tsx)$/.test(ad) && !ad.endsWith('.d.ts')) cikti.push(yol)
  }
  return cikti
}

/** Firebase'e giden import/export/dinamik import satırları (yorum satırları değil). */
const FIREBASE_IMPORTU = /^\s*(?:import|export)\b[^\n]*?from\s*['"](?:firebase\/|firebase['"]|@capacitor-firebase\/)|^\s*import\s*['"](?:firebase\/|@capacitor-firebase\/)|\bimport\(\s*['"](?:firebase\/|@capacitor-firebase\/)/m

const gorece = (yol: string) => relative(KOK, yol).split(sep).join('/')
const tumu = dosyalar(KOK).map((yol) => ({ yol: gorece(yol), metin: readFileSync(yol, 'utf8') }))

describe('bulut mimarisi', () => {
  it('kaynak dosyalar bulundu (tarama boş geçmesin)', () => {
    expect(tumu.length).toBeGreaterThan(50)
  })

  it('Firebase paketleri yalnızca lib/bulut/firebase/ içinde import edilir', () => {
    const ihlaller = tumu
      .filter((d) => !d.yol.startsWith(`${FIREBASE_KLASORU}/`))
      .filter((d) => d.yol !== 'lib/bulut/mimari.test.ts')
      .filter((d) => FIREBASE_IMPORTU.test(d.metin))
      .map((d) => d.yol)
    expect(ihlaller).toEqual([])
  })

  it('arayüzler Firebase tipi içermez', () => {
    const ihlaller = tumu
      .filter((d) => d.yol.startsWith('lib/bulut/arayuzler/'))
      .filter((d) => FIREBASE_IMPORTU.test(d.metin) || /\.\.\/firebase\//.test(d.metin))
      .map((d) => d.yol)
    expect(ihlaller).toEqual([])
  })

  it('bileşenler ve sayfalar lib/bulut/firebase/ klasörünü import etmez', () => {
    const ihlaller = tumu
      .filter((d) => d.yol.startsWith('components/') || d.yol.startsWith('app/'))
      .filter((d) => /bulut\/firebase\b/.test(d.metin))
      .map((d) => d.yol)
    expect(ihlaller).toEqual([])
  })

  it('bellek adapter ve arayüzler Firebase adapter klasörüne bağlanmaz', () => {
    const ihlaller = tumu
      .filter((d) => d.yol.startsWith('lib/bulut/bellek/'))
      .filter((d) => /\.\.\/firebase\//.test(d.metin))
      .map((d) => d.yol)
    expect(ihlaller).toEqual([])
  })

  it('tarayıcı gerçekten ihlali yakalıyor (regex kendini sınar)', () => {
    expect(FIREBASE_IMPORTU.test(`import { getAuth } from 'firebase/auth'`)).toBe(true)
    expect(FIREBASE_IMPORTU.test(`const m = await import('firebase/app')`)).toBe(true)
    expect(FIREBASE_IMPORTU.test(`import { x } from '@capacitor-firebase/authentication'`)).toBe(true)
    expect(FIREBASE_IMPORTU.test(`// firebase/auth bir yorum`)).toBe(false)
  })
})
