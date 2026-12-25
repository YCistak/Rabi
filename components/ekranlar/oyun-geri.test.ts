import { isValidElement, type ReactElement, type ReactNode, type ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OyunIstatistigi } from '@/lib/types'
import type { BildirimKolu } from '@/components/hata-bildir'
import { bankayiGuncelle, anlatimdanBanka, type BankaCevabi, type BankaKaydi } from '@/lib/oyunlar/banka'
import { ANLATIM_HAVUZU } from '@/lib/oyunlar/anlatim-havuzu'

const durum = vi.hoisted(() => ({
  yuvalar: [] as unknown[],
  etkiler: new Map<number, { bagimliliklar?: readonly unknown[]; temizle?: () => void }>(),
  bekleyen: [] as (() => void)[],
  sira: 0,
  sayac: null as null | { aktif: boolean; onBitti: () => void; onTurBitti: () => void },
}))

// Ekranların gerçek olay işleyicileri ve geri yığını çalışır. Yalnız React'ın
// render/commit döngüsü ve sayaç taklit edilir (DOM ve donanım gerekmez).
vi.mock('react', async (orijinal) => {
  const gercek = await orijinal<typeof import('react')>()
  return {
    ...gercek,
    useState: <T>(ilk: T | (() => T)) => {
      const i = durum.sira++
      if (!(i in durum.yuvalar)) durum.yuvalar[i] = typeof ilk === 'function' ? (ilk as () => T)() : ilk
      return [
        durum.yuvalar[i] as T,
        (yeni: T | ((onceki: T) => T)) => {
          durum.yuvalar[i] = typeof yeni === 'function' ? (yeni as (onceki: T) => T)(durum.yuvalar[i] as T) : yeni
        },
      ]
    },
    useRef: <T>(ilk: T) => {
      const i = durum.sira++
      if (!(i in durum.yuvalar)) durum.yuvalar[i] = { current: ilk }
      return durum.yuvalar[i] as { current: T }
    },
    useCallback: <T>(fn: T) => fn,
    useMemo: <T>(fn: () => T) => fn(),
    useEffect: (etki: () => void | (() => void), bagimliliklar?: readonly unknown[]) => {
      const i = durum.sira++
      const eski = durum.etkiler.get(i)
      if (eski && bagimliliklar && eski.bagimliliklar?.length === bagimliliklar.length &&
          bagimliliklar.every((d, j) => Object.is(d, eski.bagimliliklar?.[j]))) return
      durum.bekleyen.push(() => {
        eski?.temizle?.()
        const temizle = etki()
        durum.etkiler.set(i, { bagimliliklar, temizle: temizle || undefined })
      })
    },
  }
})
vi.mock('@/lib/oyunlar/tur-sayaci', () => ({
  useTurSayaci: (sayac: typeof durum.sayac) => {
    durum.sayac = sayac
    return { kalan: 30, toplam: 30 }
  },
}))
vi.mock('@/components/tur-ayari-baglami', () => ({
  useEtkinMod: (banka: boolean) => banka ? 'rahat' : 'ani-olum',
  useUyarlananZorluk: () => ({
    zorluk: 'orta', zorlukRef: { current: 'orta' }, kaydet: () => {}, sifirla: () => {},
  }),
}))
vi.mock('@/lib/oyunlar/oyun-sesi', () => ({ oyunSesiCal: () => {} }))
vi.mock('@/lib/depo', async (orijinal) => ({
  ...await orijinal<typeof import('@/lib/depo')>(),
  usePaylasilanYerelDepo: <T>(_anahtar: string, ilk: T) => [ilk, () => {}, true],
}))

import { ustKatmaniKapat, katmanVarMi } from '@/lib/geri'
import { OyunTanitim } from '@/components/oyun-tanitim'
import { SurukleSirala } from '@/components/oyun-surukle-sirala'
import { OyunKabugu } from '@/components/oyun-kabuk'
import { KART_SAYISI, TAM_BONUS } from '@/lib/oyunlar/sirala'
import { AciOyunuEkrani } from './oyun-aci'
import { AnlatimOyunuEkrani } from './oyun-anlatim'
import { AntlasmaOyunuEkrani } from './oyun-antlasma'
import { CoktanSecmeliOyunEkrani } from './oyun-biyoloji'
import { BolunmeOyunuEkrani } from './oyun-bolunme'
import { EdebiyatOyunuEkrani } from './oyun-edebiyat'
import { FormulOyunuEkrani } from './oyun-formul'
import { HaritaOyunuEkrani } from './oyun-harita'
import { HucreOyunuEkrani } from './oyun-hucre'
import { IklimOyunuEkrani } from './oyun-iklim'
import { IzohipsOyunuEkrani } from './oyun-izohips'
import { KavramOyunuEkrani } from './oyun-kavram'
import { KokluOyunuEkrani } from './oyun-koklu'
import { OgeOyunuEkrani } from './oyun-oge'
import { PeriyodikOyunuEkrani } from './oyun-periyodik'
import { SesOyunuEkrani } from './oyun-ses'
import { SiralaOyunuEkrani } from './oyun-sirala'
import { SozOyunuEkrani } from './oyun-soz'
import { TepkimeOyunuEkrani } from './oyun-tepkime'
import { TrigonometriOyunuEkrani } from './oyun-trigonometri'
import { TuzakOyunuEkrani } from './oyun-tuzak'
import { UcgenOyunuEkrani } from './oyun-ucgen'
import { YazimOyunuEkrani } from './oyun-yazim'

type OrtakProplar = {
  istatistik: OyunIstatistigi
  sesAcik: boolean
  bankaSorulari: BankaKaydi[]
  onTurBitti: (ozet: unknown, cevaplar: BankaCevabi[], saniye: number, yarim: boolean) => void
  onCik: () => void
  bildir: BildirimKolu
  gorulenler: readonly string[]
}
const oyunlar: [string, (p: OrtakProplar) => ReactNode][] = [
  ['aci', AciOyunuEkrani],
  ['anlatim', AnlatimOyunuEkrani],
  ['antlasma', AntlasmaOyunuEkrani],
  ['ortak', (p: OrtakProplar) => CoktanSecmeliOyunEkrani({ ...p, oyunId: 'ortak' })],
  ['siniflandirma', (p: OrtakProplar) => CoktanSecmeliOyunEkrani({ ...p, oyunId: 'siniflandirma' })],
  ['cumle-turleri', (p: OrtakProplar) => CoktanSecmeliOyunEkrani({ ...p, oyunId: 'cumle-turleri' })],
  ['fiiller', (p: OrtakProplar) => CoktanSecmeliOyunEkrani({ ...p, oyunId: 'fiiller' })],
  ['isim-soylu', (p: OrtakProplar) => CoktanSecmeliOyunEkrani({ ...p, oyunId: 'isim-soylu' })],
  ['bolunme', BolunmeOyunuEkrani],
  ['edebiyat', EdebiyatOyunuEkrani],
  ['formul', FormulOyunuEkrani],
  ['harita', HaritaOyunuEkrani],
  ['hucre', HucreOyunuEkrani],
  ['iklim', IklimOyunuEkrani],
  ['izohips', IzohipsOyunuEkrani],
  ['kavram', KavramOyunuEkrani],
  ['koklu', KokluOyunuEkrani],
  ['oge', OgeOyunuEkrani],
  ['periyodik', PeriyodikOyunuEkrani],
  ['ses', SesOyunuEkrani],
  ['sirala', SiralaOyunuEkrani],
  ['soz', SozOyunuEkrani],
  ['tepkime', TepkimeOyunuEkrani],
  ['trigonometri', TrigonometriOyunuEkrani],
  ['tuzak', TuzakOyunuEkrani],
  ['ucgen', UcgenOyunuEkrani],
  ['yazim', (p: OrtakProplar) => YazimOyunuEkrani({ ...p, oyunId: 'yazim' })],
  ['noktalama', (p: OrtakProplar) => YazimOyunuEkrani({ ...p, oyunId: 'noktalama' })],
]
const istatistik: OyunIstatistigi = {
  enIyiDogru: 0, enIyiSeri: 0, oynananTur: 0, toplamDogru: 0,
  toplamYanlis: 0, hatasizTur: 0, sonTarih: '',
}
const bildir: BildirimKolu = {
  bildirimler: [], sinirda: false, izin: 'verildi',
  onBildir: () => {}, onSebep: () => {}, onIzin: () => {},
}
function tanitim(agac: ReactNode): ReactElement<{ onBasla: () => void }> | undefined {
  if (Array.isArray(agac)) return agac.map(tanitim).find(Boolean)
  if (!isValidElement<{ children?: ReactNode }>(agac)) return undefined
  if (agac.type === OyunTanitim) return agac as ReactElement<{ onBasla: () => void }>
  return tanitim(agac.props.children)
}
beforeEach(() => {
  durum.yuvalar = []
  durum.etkiler.clear()
  durum.bekleyen = []
  durum.sira = 0
  durum.sayac = null
  vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {} })
  vi.useFakeTimers()
})
afterEach(() => {
  for (const etki of durum.etkiler.values()) etki.temizle?.()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe.each(oyunlar)('%s geri tuşu', (_ad, Ekran) => {
  function kur() {
    const onTurBitti = vi.fn<OrtakProplar['onTurBitti']>()
    const onCik = vi.fn()
    const ciz = () => {
      durum.sira = 0
      const agac = Ekran({ istatistik, sesAcik: false, bankaSorulari: [], onTurBitti, onCik, bildir, gorulenler: [] })
      for (const etki of durum.bekleyen.splice(0)) etki()
      return agac
    }
    tanitim(ciz())!.props.onBasla()
    ciz()
    return { onTurBitti, onCik, ciz }
  }

  it('cevaplanmış yarım turu kaydeder; sonraki geri tuşu sonucu kapatır', () => {
    const { onTurBitti, onCik, ciz } = kur()
    // Soru süresi doldu: ekranın kendi cevap işleyicisi bir cevap kaydeder.
    expect(durum.sayac?.aktif).toBe(true)
    durum.sayac!.onBitti()
    ciz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(onTurBitti).toHaveBeenCalledTimes(1)
    const [, cevaplar, , yarim] = onTurBitti.mock.calls[0]
    expect(cevaplar.length).toBeGreaterThan(0)
    expect(yarim).toBe(true)
    expect(onCik).not.toHaveBeenCalled()
    ciz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(onCik).toHaveBeenCalledTimes(1)
    expect(onTurBitti).toHaveBeenCalledTimes(1)
    expect(katmanVarMi()).toBe(false)
  })

  it('cevap yokken boş tur kaydetmeden çıkar', () => {
    const { onTurBitti, onCik } = kur()
    expect(ustKatmaniKapat()).toBe(true)
    expect(onCik).toHaveBeenCalledTimes(1)
    expect(onTurBitti).not.toHaveBeenCalled()
  })
})

it('banka turunda geri tuşu o ana kadar doğru bilinen soruyu da teslim eder', () => {
  const soru = anlatimdanBanka(ANLATIM_HAVUZU[0])
  const bankaSorulari = bankayiGuncelle([], [{ soru, dogruMu: false }], '2026-12-25')
  const onTurBitti = vi.fn<OrtakProplar['onTurBitti']>()
  const onCik = vi.fn()
  const ciz = () => {
    durum.sira = 0
    const agac = AnlatimOyunuEkrani({ istatistik, sesAcik: false, bankaSorulari, onTurBitti, onCik, bildir, gorulenler: [] })
    for (const etki of durum.bekleyen.splice(0)) etki()
    return agac
  }
  function dogruDugme(agac: ReactNode): ReactElement<{ onSec: () => void }> | undefined {
    if (Array.isArray(agac)) return agac.map(dogruDugme).find(Boolean)
    if (!isValidElement<{ children?: ReactNode; sik?: { dogruMu: boolean }; onSec?: () => void }>(agac)) return undefined
    if (agac.props.sik?.dogruMu && agac.props.onSec) return agac as ReactElement<{ onSec: () => void }>
    return dogruDugme(agac.props.children)
  }
  tanitim(ciz())!.props.onBasla()
  dogruDugme(ciz())!.props.onSec()
  ciz()
  expect(ustKatmaniKapat()).toBe(true)
  expect(onTurBitti).toHaveBeenCalledTimes(1)
  expect(onTurBitti.mock.calls[0][1]).toEqual([{ soru, dogruMu: true }])
  expect(onTurBitti.mock.calls[0][3]).toBe(true)
})

describe('Zaman Şeridi cevap ve süre olayları', () => {
  function bul<P>(agac: ReactNode, uyar: (e: ReactElement<{ children?: ReactNode }>) => boolean): ReactElement<P> | undefined {
    if (Array.isArray(agac)) return agac.map((e) => bul<P>(e, uyar)).find(Boolean)
    if (!isValidElement<{ children?: ReactNode }>(agac)) return undefined
    return uyar(agac) ? agac as ReactElement<P> : bul<P>(agac.props.children, uyar)
  }
  function kur() {
    const onTurBitti = vi.fn<OrtakProplar['onTurBitti']>()
    const onCik = vi.fn()
    const ciz = (etkileriCalistir = true) => {
      durum.sira = 0
      const agac = SiralaOyunuEkrani({ istatistik, sesAcik: false, bankaSorulari: [], onTurBitti, onCik, bildir, gorulenler: [] })
      if (etkileriCalistir) for (const etki of durum.bekleyen.splice(0)) etki()
      return agac
    }
    const kartlar = (agac: ReactNode) => bul<ComponentProps<typeof SurukleSirala>>(agac, (e) => e.type === SurukleSirala)!.props
    const onay = (agac: ReactNode) => bul<{ onClick: () => void }>(agac, (e) => e.type === 'button' && e.props.children === 'Onayla')!.props.onClick
    const kabuk = (agac: ReactNode) => bul<ComponentProps<typeof OyunKabugu>>(agac, (e) => e.type === OyunKabugu)!.props
    tanitim(ciz())!.props.onBasla()
    return { ciz, kartlar, onay, kabuk, onTurBitti, onCik }
  }

  it('ilk çizimde, etkiler çalışmadan beş gerçek kartı gösterir ve boş cevaba puan vermez', () => {
    const { ciz, kartlar, onay, onTurBitti } = kur()
    const agac = ciz(false)
    expect(kartlar(agac).dizilim).toHaveLength(KART_SAYISI)
    onay(agac)()
    for (const etki of durum.bekleyen.splice(0)) etki()
    ciz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(onTurBitti.mock.calls[0][1]).toEqual([expect.objectContaining({ dogruMu: false })])
  })

  it('süre bitişi ile onay aynı çizimde gelirse yalnız bir cevap işler', () => {
    const { ciz, onay, onTurBitti } = kur()
    ciz()
    const agac = ciz()
    durum.sayac!.onBitti()
    onay(agac)()
    ciz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(onTurBitti.mock.calls[0][1]).toHaveLength(1)
    expect(onTurBitti.mock.calls[0][0]).toMatchObject({ dogru: 0, yanlis: 1, pas: 0 })
  })

  it('onay ardından pas aynı çizimde gelirse ikinci kayıt açmaz', () => {
    const { ciz, onay, kabuk, onTurBitti } = kur()
    ciz()
    const agac = ciz()
    onay(agac)()
    kabuk(agac).pas!.onPas()
    ciz()
    expect(ustKatmaniKapat()).toBe(true)
    expect(onTurBitti.mock.calls[0][1]).toHaveLength(1)
    expect(onTurBitti.mock.calls[0][0]).toMatchObject({ dogru: 0, yanlis: 1, pas: 0 })
  })

  it('son kart hareketini aynı çizimde onaylarsa güncel dizilim değerlendirilir', () => {
    const { ciz, kartlar, onay, kabuk, onTurBitti } = kur()
    ciz()
    const agac = ciz()
    const k = kartlar(agac)
    k.onDegis([...k.dizilim].sort((a, b) => a.yil - b.yil))
    onay(agac)()
    const sonraki = ciz()
    expect(kabuk(sonraki).sayac).toMatchObject({ dogru: 1, puan: KART_SAYISI - 1 + TAM_BONUS })
    expect(ustKatmaniKapat()).toBe(true)
    expect(onTurBitti.mock.calls[0][1]).toEqual([expect.objectContaining({ dogruMu: true })])
  })

  it('onay ile tur süresinin bitişi aynı çizimde gelirse son cevabı kaybetmez', () => {
    const { ciz, onay, onTurBitti } = kur()
    ciz()
    const agac = ciz()
    onay(agac)()
    durum.sayac!.onTurBitti()
    expect(onTurBitti).toHaveBeenCalledTimes(1)
    expect(onTurBitti.mock.calls[0][1]).toHaveLength(1)
    expect(onTurBitti.mock.calls[0][0]).toMatchObject({ dogru: 0, yanlis: 1, pas: 0 })
  })
})
