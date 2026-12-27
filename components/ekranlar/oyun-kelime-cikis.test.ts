import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bankayiGuncelle, type BankaCevabi } from '@/lib/oyunlar/banka'
import { dogruKimlikler, genelTestIlerlet, genelTestKur } from '@/lib/oyunlar/genel-test'
import { ustKatmaniKapat } from '@/lib/geri'
import { OyunSikki } from '@/components/oyun-sikki'

type Cerceve = {
  yuvalar: unknown[]; sira: number
  etkiler: Map<number, { bagimliliklar?: readonly unknown[]; temizle?: () => void }>
  bekleyen: (() => void)[]
}
const durum = vi.hoisted(() => ({ aktif: null as Cerceve | null }))
vi.mock('react', async (orijinal) => ({
  ...await orijinal<typeof import('react')>(),
  useState: <T>(ilk: T | (() => T)) => {
    const f = durum.aktif!
    const i = f.sira++
    if (!(i in f.yuvalar)) f.yuvalar[i] = typeof ilk === 'function' ? (ilk as () => T)() : ilk
    return [f.yuvalar[i] as T, (yeni: T | ((o: T) => T)) => {
      f.yuvalar[i] = typeof yeni === 'function' ? (yeni as (o: T) => T)(f.yuvalar[i] as T) : yeni
    }]
  },
  useRef: <T>(ilk: T) => {
    const f = durum.aktif!
    const i = f.sira++
    if (!(i in f.yuvalar)) f.yuvalar[i] = { current: ilk }
    return f.yuvalar[i] as { current: T }
  },
  useCallback: <T>(fn: T) => fn,
  useEffect: (etki: () => void | (() => void), bagimliliklar?: readonly unknown[]) => {
    const f = durum.aktif!
    const i = f.sira++
    const eski = f.etkiler.get(i)
    if (eski && bagimliliklar && eski.bagimliliklar?.length === bagimliliklar.length &&
      bagimliliklar.every((d, j) => Object.is(d, eski.bagimliliklar?.[j]))) return
    f.bekleyen.push(() => {
      eski?.temizle?.()
      const temizle = etki()
      f.etkiler.set(i, { bagimliliklar, temizle: temizle || undefined })
    })
  },
}))
vi.mock('@/lib/oyunlar/oyun-sesi', () => ({ oyunSesiCal: () => {} }))

import { KelimeOyunuEkrani } from './oyun-kelime'

const cerceveler: Cerceve[] = []
function yeniCerceve(): Cerceve {
  const f: Cerceve = { yuvalar: [], sira: 0, etkiler: new Map(), bekleyen: [] }
  cerceveler.push(f)
  return f
}
function ciz(f: Cerceve, ekran: () => ReactNode) {
  durum.aktif = f; f.sira = 0
  const agac = ekran()
  for (const etki of f.bekleyen.splice(0)) etki()
  durum.aktif = null
  return agac
}

type Oge = ReactElement<Record<string, unknown>>
function bul(dugum: ReactNode, kosul: (oge: Oge) => boolean): Oge | undefined {
  if (Array.isArray(dugum)) return dugum.map((alt) => bul(alt, kosul)).find(Boolean)
  if (!isValidElement<Record<string, unknown>>(dugum)) return undefined
  if (kosul(dugum)) return dugum
  return bul(dugum.props.children as ReactNode, kosul)
}
const sorular = ['apple', 'pear'].map((kimlik, i) => ({
  oyun: 'kelime' as const, kelime: { kimlik, anlam: i === 0 ? 'elma' : 'armut', secenekler: ['elma', 'armut', 'üzüm', 'kiraz'] },
}))
const banka = bankayiGuncelle([], sorular.map((soru) => ({ soru, dogruMu: false })), '2026-12-27')
function kur(tek = false) {
  const ust = yeniCerceve()
  let alt = yeniCerceve()
  let sonAnahtar: string | null | undefined
  const onBankaBitti = vi.fn<(cevaplar: BankaCevabi[], yarim: boolean) => void>()
  const onCik = vi.fn()
  const onCevap = vi.fn()
  const ustCiz = () => ciz(ust, () => KelimeOyunuEkrani({ sesAcik: false, bankaSorulari: tek ? banka.slice(0, 1) : banka, onBankaBitti, onCik, onCevap })) as Oge
  const cevapla = (dogru: boolean) => {
    const soru = bul(ustCiz(), (o) => typeof o.type === 'function' && o.type.name === 'KelimeEkrani')!
    if (sonAnahtar !== soru.key) { alt = yeniCerceve(); sonAnahtar = soru.key }
    const altCiz = () => ciz(alt, () => (soru.type as unknown as (p: typeof soru.props) => ReactNode)(soru.props))
    const anlam = (soru.props.soru as { anlam: string }).anlam
    const sik = bul(altCiz(), (o) => o.type === OyunSikki && (o.props.children === anlam) === dogru)!
    ;(sik.props.onSec as () => void)()
    altCiz() // Gerçek KelimeEkrani ilerleme zamanlayıcısını kurar.
    return soru
  }
  return { ustCiz, cevapla, onBankaBitti, onCik, onCevap }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { setTimeout, clearTimeout })
})
afterEach(() => {
  for (const f of cerceveler.splice(0)) for (const e of f.etkiler.values()) e.temizle?.()
  vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals()
})

describe('İngilizce genel test çıkışı', () => {
  it('onaylanan çarpı, doğru cevapları yarım tur olarak teslim eder', () => {
    const k = kur()
    k.cevapla(true)
    // OyunKabugu çıkış onayının çağırdığı gerçek prop.
    ;(k.ustCiz().props.onCik as () => void)()
    expect(k.onBankaBitti).toHaveBeenCalledTimes(1)
    const [cevaplar, yarim] = k.onBankaBitti.mock.calls[0]
    expect(yarim).toBe(true)
    expect(cevaplar).toEqual([{ soru: sorular[0], dogruMu: true }])
    expect(genelTestIlerlet(genelTestKur(banka)!, dogruKimlikler(cevaplar)).dogruIdler).toEqual(['kelime:apple'])
    expect(k.onCik).not.toHaveBeenCalled()
    expect(k.onCevap).not.toHaveBeenCalled()
  })
  it('donanım geri tuşu hem doğru hem yanlış cevapları yarım tur olarak teslim eder', () => {
    const k = kur()
    k.cevapla(true)
    vi.advanceTimersByTime(420)
    k.cevapla(false)
    k.ustCiz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(k.onBankaBitti).toHaveBeenCalledWith([{ soru: sorular[0], dogruMu: true }, { soru: sorular[1], dogruMu: false }], true)
    expect(k.onCik).not.toHaveBeenCalled()
  })
  it('çıkış son kartın zamanlayıcısıyla yarışsa da turu yalnız bir kez bitirir', () => {
    const k = kur(true)
    k.cevapla(true)
    const cik = k.ustCiz().props.onCik as () => void
    cik()
    vi.advanceTimersByTime(420)
    cik()
    expect(k.onBankaBitti).toHaveBeenCalledTimes(1)
    expect(k.onBankaBitti.mock.calls[0][1]).toBe(true)
    expect(k.onCik).not.toHaveBeenCalled()
  })
  it('normal son kart tamamlanınca yarım saymaz; eski çıkış çağrısı yeni testi kapatmaz', () => {
    const k = kur(true)
    k.cevapla(true)
    const cik = k.ustCiz().props.onCik as () => void
    vi.advanceTimersByTime(420)
    cik()
    expect(k.onBankaBitti).toHaveBeenCalledTimes(1)
    expect(k.onBankaBitti.mock.calls[0][1]).toBe(false)
    expect(k.onCik).not.toHaveBeenCalled()
  })
  it('hiç cevap yokken geri tuşu boş tur kaydetmeden çıkar', () => {
    const k = kur()
    k.ustCiz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(k.onCik).toHaveBeenCalledTimes(1)
    expect(k.onBankaBitti).not.toHaveBeenCalled()
  })
})
