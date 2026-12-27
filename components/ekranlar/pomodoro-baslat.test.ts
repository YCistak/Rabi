import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PomodoroEkrani } from './pomodoro'
import { VARSAYILAN_POMODORO } from '@/lib/depo'
import { PROVALAR } from '@/lib/sinav-provasi'

const durum = vi.hoisted(() => ({
  yuvalar: [] as unknown[],
  etkiler: new Map<number, { bagimliliklar?: readonly unknown[]; temizle?: () => void }>(),
  bekleyen: [] as (() => void)[],
  sira: 0,
  canliBaslat: vi.fn(async (_ayar: unknown) => {}),
  canliDuraklat: vi.fn(async () => {}),
}))
// Ekranın gerçek olay işleyicileri, görev etkisi ve JS iOS köprüsü çalışır.
// Yalnız React render/commit döngüsü ve yerli eklentinin uç noktası taklit edilir.
vi.mock('react', async (asli) => ({
  ...(await asli<typeof import('react')>()),
  useState: <T,>(ilk: T | (() => T)) => {
    const sira = durum.sira++
    if (!(sira in durum.yuvalar)) durum.yuvalar[sira] = typeof ilk === 'function' ? (ilk as () => T)() : ilk
    return [durum.yuvalar[sira], (yeni: T | ((o: T) => T)) => {
      durum.yuvalar[sira] = typeof yeni === 'function'
        ? (yeni as (o: T) => T)(durum.yuvalar[sira] as T)
        : yeni
    }]
  },
  useRef: <T,>(ilk: T) => {
    const sira = durum.sira++
    if (!(sira in durum.yuvalar)) durum.yuvalar[sira] = { current: ilk }
    return durum.yuvalar[sira] as { current: T }
  },
  useCallback: <T,>(fn: T) => fn,
  useEffect: etkiyiKaydet,
  useLayoutEffect: etkiyiKaydet,
}))
function etkiyiKaydet(etki: () => void | (() => void), bagimliliklar?: readonly unknown[]) {
  const i = durum.sira++
  const eski = durum.etkiler.get(i)
  if (eski && bagimliliklar && eski.bagimliliklar?.length === bagimliliklar.length &&
    bagimliliklar.every((d, j) => Object.is(d, eski.bagimliliklar?.[j]))) return
  durum.bekleyen.push(() => {
    eski?.temizle?.()
    const temizle = etki()
    durum.etkiler.set(i, { bagimliliklar, temizle: temizle || undefined })
  })
}
vi.mock('react-dom', async (asli) => ({
  ...(await asli<typeof import('react-dom')>()),
  createPortal: (node: ReactNode) => node,
}))
vi.mock('@/lib/platform', () => ({ androidMu: () => false, iosMu: () => true }))
vi.mock('@/lib/ekran-suresi', async (asli) => ({
  ...(await asli<typeof import('@/lib/ekran-suresi')>()),
  ekranSuresiVar: () => true,
  ekranSuresiKilitle: async () => true,
  ekranSuresiKaldir: async () => {},
}))
vi.mock('@/lib/canli-sayac', () => ({
  canliSayacBaslat: durum.canliBaslat,
  canliSayacDuraklat: durum.canliDuraklat,
  canliSayacBitir: async () => {},
  canliSayacKomutuGelince: async () => () => {},
  canliSayacOdaGoster: async () => {},
}))
vi.mock('@/lib/bildirim', () => ({
  pomodoroPlanla: async () => {},
  pomodoroIptal: async () => {},
}))
vi.mock('@/lib/ses', () => ({
  SesCalar: class {
    hazirla() {}
    sesSeviyesi() {}
    durdur() {}
    kapat() {}
    geriSayimTiki() {}
    zilCal() {}
  },
}))

type Dugum = ReactElement<{ children?: ReactNode; onClick?: () => void; onDuraklat?: () => void; onBaslat?: () => void }>
function bul(agac: ReactNode, uyar: (dugum: Dugum) => boolean): Dugum | undefined {
  if (Array.isArray(agac)) return agac.map((d) => bul(d, uyar)).find(Boolean)
  if (!isValidElement<Dugum['props']>(agac)) return undefined
  if (uyar(agac)) return agac
  return bul(agac.props.children, uyar)
}
function dugmeyeBas(agac: ReactNode, ad: string) {
  const dugme = bul(agac, (d) => !!d.props.onClick && (Array.isArray(d.props.children)
    ? d.props.children.includes(ad) : d.props.children === ad))
  expect(dugme?.props.onClick).toBeTypeOf('function')
  dugme!.props.onClick!()
}
const T0 = new Date('2026-12-27T10:00:00Z').getTime()
const ayar = { ...VARSAYILAN_POMODORO, ekraniAcikTut: false, odakKilidi: false, kilitTanitimiGoruldu: true }
function ekran(baslatIstegi: { kimlik: string; dakika: number | null } | null = null) {
  durum.sira = 0
  const agac = PomodoroEkrani({ ayar, seanslar: [], setAyar: () => {}, onSeansBitti: () => {}, baslatIstegi })
  const bekleyen = durum.bekleyen.splice(0)
  bekleyen.forEach((etki) => etki())
  return agac
}

describe('Pomodoro görev süresi ve iOS canlı sayaç', () => {
  beforeEach(() => {
    durum.yuvalar = []
    durum.etkiler.clear()
    durum.bekleyen = []
    durum.canliBaslat.mockClear()
    durum.canliDuraklat.mockClear()
    vi.useFakeTimers()
    vi.setSystemTime(T0)
    vi.stubGlobal('window', { setInterval, clearInterval })
    vi.stubGlobal('document', { body: {}, addEventListener: () => {}, removeEventListener: () => {} })
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
  })
  afterEach(() => {
    for (const etki of durum.etkiler.values()) etki.temizle?.()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('normal başlangıçta ayardaki tam süre korunur', () => {
    dugmeyeBas(ekran(), 'Başlat')
    expect(durum.canliBaslat).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      bitisZamani: T0 + ayar.calisma * 60_000, toplamSaniye: ayar.calisma * 60,
      mola: false, asama: 'Çalışma',
    }))
  })

  it('25 dk ayarı varken 10 dk görev ilk karede 10 dk toplamla başlar', () => {
    ekran({ kimlik: 'gorev-1', dakika: 10 })
    expect(durum.canliBaslat).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      bitisZamani: T0 + 600_000, toplamSaniye: 600, mola: false, asama: 'Çalışma',
    }))
  })

  it('henüz başlamamış sınav provası görev süresini etkilemez', () => {
    dugmeyeBas(ekran(), 'Deneme provası')
    expect(PROVALAR[0].dakika).toBeGreaterThan(25)
    ekran()
    ekran({ kimlik: 'gorev-2', dakika: null })
    expect(durum.canliBaslat).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      bitisZamani: T0 + ayar.calisma * 60_000, toplamSaniye: ayar.calisma * 60,
      mola: false, asama: 'Çalışma',
    }))
  })

  it('duraklatılan görev devam ederken kalan süre değil ilk tam süre köprüye gider', () => {
    const istek = { kimlik: 'gorev-3', dakika: 10 }
    ekran(istek)
    ekran(istek)
    vi.setSystemTime(T0 + 240_000)
    const sahne = bul(ekran(istek), (d) => !!d.props.onDuraklat)
    sahne!.props.onDuraklat!()
    expect(durum.canliDuraklat).toHaveBeenCalledOnce()
    const duraklamis = ekran(istek)
    vi.setSystemTime(T0 + 360_000)
    bul(duraklamis, (d) => !!d.props.onBaslat)!.props.onBaslat!()
    expect(durum.canliBaslat).toHaveBeenCalledTimes(2)
    expect(durum.canliBaslat).toHaveBeenLastCalledWith(expect.objectContaining({
      bitisZamani: T0 + 720_000, toplamSaniye: 600, mola: false,
    }))
  })
})
