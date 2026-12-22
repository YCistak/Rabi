import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTurSayaci } from './tur-sayaci'

// React'in kalıcı state/ref ve etki bağımlılıklarını cihaz olmadan izler.
const react = vi.hoisted(() => ({
  sira: 0,
  yuvalar: [] as unknown[],
  etkiler: [] as (() => void)[],
}))

vi.mock('react', () => ({
  useRef: (ilk: unknown) => {
    const sira = react.sira++
    return (react.yuvalar[sira] ??= { current: ilk })
  },
  useState: (ilk: unknown) => {
    const sira = react.sira++
    const y = (react.yuvalar[sira] ??= { deger: ilk }) as { deger: unknown }
    return [y.deger, (deger: unknown) => { y.deger = deger }]
  },
  useEffect: (etki: () => void | (() => void), bagimliliklar: readonly unknown[]) => {
    const sira = react.sira++
    const onceki = react.yuvalar[sira] as {
      bagimliliklar: readonly unknown[]
      temizle?: () => void
    } | undefined
    if (onceki && bagimliliklar.every((d, i) => Object.is(d, onceki.bagimliliklar[i]))) return
    react.etkiler.push(() => {
      onceki?.temizle?.()
      react.yuvalar[sira] = { bagimliliklar, temizle: etki() }
    })
  },
}))

const bitti = vi.fn()
const turBitti = vi.fn()
const temel = {
  mod: 'ani-olum' as const,
  aktif: true,
  sure: 20,
  anahtar: 0,
  turNo: 1,
  yanlisSayisi: 0,
  onBitti: bitti,
  onTurBitti: turBitti,
}

function ciz(girdi: Partial<Parameters<typeof useTurSayaci>[0]> = {}) {
  const cizim = () => {
    react.sira = 0
    const sonuc = useTurSayaci({ ...temel, ...girdi })
    const etkiler = react.etkiler.splice(0)
    etkiler.forEach((etki) => etki())
    return sonuc
  }
  cizim()
  return cizim()
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-22T12:00:00Z'))
  react.sira = 0
  react.yuvalar = []
  react.etkiler = []
  bitti.mockClear()
  turBitti.mockClear()
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('Sıfır Tolerans sayacı', () => {
  it('ilk yanlış cevaptan sonra yeni tur tam süreyle başlar', () => {
    expect(ciz().kalan).toBe(20)
    vi.advanceTimersByTime(8_000)
    expect(ciz().kalan).toBe(12)
    ciz({ aktif: false, yanlisSayisi: 1 })
    vi.advanceTimersByTime(2_000)
    expect(ciz({ turNo: 2 }).kalan).toBe(20)
    vi.advanceTimersByTime(19_000)
    expect(bitti).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1_000)
    expect(bitti).toHaveBeenCalledOnce()
  })

  it('aynı turda duraklama kalan süreyi korur, yeni soru sıfırlar', () => {
    ciz()
    vi.advanceTimersByTime(8_000)
    expect(ciz().kalan).toBe(12)
    ciz({ aktif: false })
    vi.advanceTimersByTime(5_000)
    expect(ciz().kalan).toBe(12)
    expect(ciz({ anahtar: 1 }).kalan).toBe(20)
  })

  it('tur saatli modda yeni soru süreyi sıfırlamaz', () => {
    const mod = 'siradan' as const
    const baslangic = ciz({ mod }).toplam
    vi.advanceTimersByTime(8_000)
    expect(ciz({ mod, anahtar: 1 }).kalan).toBe(baslangic - 8)
    expect(ciz({ mod, turNo: 2 }).kalan).toBe(baslangic)
  })
})
