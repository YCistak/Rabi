import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OyunIstatistigi } from '@/lib/types'
import type { BildirimKolu } from '@/components/hata-bildir'

const durum = vi.hoisted(() => ({
  yuvalar: [] as unknown[],
  sira: 0,
  mod: 'ani-olum' as 'ani-olum' | 'siradan',
  sayac: null as null | { aktif: boolean; onBitti: () => void; onTurBitti: () => void },
}))

// Dört ekranın gerçek olay işleyicilerini, React DOM gerektirmeden yeniden
// render eder. Sayaç çağrısını ve 800 ms'lik gecikmeyi test belirler.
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
    useEffect: () => {},
  }
})
vi.mock('@/lib/oyunlar/tur-sayaci', () => ({
  useTurSayaci: (sayac: typeof durum.sayac) => {
    durum.sayac = sayac
    return { kalan: 0, toplam: 45 }
  },
}))
vi.mock('@/components/tur-ayari-baglami', () => ({
  useEtkinMod: () => durum.mod,
  useUyarlananZorluk: () => ({ zorlukRef: { current: 'orta' }, kaydet: () => {}, sifirla: () => {} }),
}))
vi.mock('@/lib/oyunlar/oyun-sesi', () => ({ oyunSesiCal: () => {} }))
vi.mock('@/lib/geri', () => ({ useGeriKatmani: () => {} }))

import { AntlasmaOyunuEkrani } from './oyun-antlasma'
import { KavramOyunuEkrani } from './oyun-kavram'
import { EdebiyatOyunuEkrani } from './oyun-edebiyat'
import { FormulOyunuEkrani } from './oyun-formul'
import { OyunTanitim } from '@/components/oyun-tanitim'
import { EslestirmeDugmesi } from '@/components/oyun-eslestirme'

type Dugme = ReactElement<{ onSec: () => void; children: ReactNode }>
function dugmeler(agac: ReactNode): Dugme[] {
  if (Array.isArray(agac)) return agac.flatMap(dugmeler)
  if (!isValidElement<{ children?: ReactNode }>(agac)) return []
  if (agac.type === EslestirmeDugmesi) return [agac as Dugme]
  if (typeof agac.type === 'function' && agac.type.name === 'Bolum') {
    return dugmeler((agac.type as (props: unknown) => ReactNode)(agac.props))
  }
  return dugmeler(agac.props.children)
}
function tanitim(agac: ReactNode): ReactElement<{ onBasla: () => void }> | undefined {
  if (Array.isArray(agac)) return agac.map(tanitim).find(Boolean)
  if (!isValidElement<{ children?: ReactNode }>(agac)) return undefined
  if (agac.type === OyunTanitim) return agac as ReactElement<{ onBasla: () => void }>
  return tanitim(agac.props.children)
}
const istatistik: OyunIstatistigi = {
  enIyiDogru: 0, enIyiSeri: 0, oynananTur: 0, toplamDogru: 0,
  toplamYanlis: 0, hatasizTur: 0, sonTarih: '',
}

const bildir: BildirimKolu = { bildirimler: [], sinirda: false, izin: 'verildi', onBildir: () => {}, onSebep: () => {}, onIzin: () => {} }

const oyunlar = [
  ['Antlaşma', AntlasmaOyunuEkrani, 4, 'madde', 'antlasma'],
  ['Kavram', KavramOyunuEkrani, 3, 'kavram', 'tanim'],
  ['Edebiyat', EdebiyatOyunuEkrani, 6, 'eser', 'yazar'],
  ['Formül', FormulOyunuEkrani, 6, 'formul', 'ad'],
] as const

beforeEach(() => {
  durum.yuvalar = []
  durum.sira = 0
  durum.mod = 'ani-olum'
  durum.sayac = null
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe.each(oyunlar)('%s eşleştirme süresi', (_ad, Ekran, esSayisi, solAlan, sagAlan) => {
  it('yanlış çift gösterilirken sürenin dolması ikinci ceza yazmaz', () => {
    const onTurBitti = vi.fn()
    const ciz = () => {
      durum.sira = 0
      return Ekran({ istatistik, sesAcik: false, bankaSorulari: [], onTurBitti, onCik: () => {}, bildir })
    }
    tanitim(ciz())!.props.onBasla()
    const ilk = dugmeler(ciz())
    const tahta = durum.yuvalar.find((v): v is { esler: Record<string, string>[] } =>
      typeof v === 'object' && v !== null && 'esler' in v && Array.isArray(v.esler),
    )!
    const metin = (d: Dugme) => {
      const c = d.props.children
      return isValidElement<{ formul: string }>(c) ? c.props.formul : c
    }
    const dogru = tahta.esler.find((e) => e[solAlan] === metin(ilk[0]))!
    const gecikmisSure = durum.sayac!.onBitti
    ilk[0].props.onSec()
    const ikinci = dugmeler(ciz())
    ikinci.slice(esSayisi).find((d) => metin(d) !== dogru[sagAlan])!.props.onSec()
    ciz()
    const aktif = durum.sayac?.aktif
    // Yanlış çiftin kırmızı gösterildiği anda sıraya girmiş sayaç çağrısı.
    gecikmisSure()
    ciz()
    vi.advanceTimersByTime(800)
    ciz()
    expect(onTurBitti).toHaveBeenCalledTimes(1)
    const [ozet, cevaplar] = onTurBitti.mock.calls[0]
    expect(ozet.yanlis).toBe(1)
    expect(cevaplar).toHaveLength(1)
    expect(aktif).toBe(false)
  })

  it('sıradan modda geri bildirim bitince sayaç ve doğru eşleştirme devam eder', () => {
    durum.mod = 'siradan'
    const onTurBitti = vi.fn()
    const ciz = () => {
      durum.sira = 0
      return Ekran({ istatistik, sesAcik: false, bankaSorulari: [], onTurBitti, onCik: () => {}, bildir })
    }
    tanitim(ciz())!.props.onBasla()
    const ilk = dugmeler(ciz())
    const tahta = durum.yuvalar.find((v): v is { esler: Record<string, string>[] } =>
      typeof v === 'object' && v !== null && 'esler' in v && Array.isArray(v.esler),
    )!
    const metin = (d: Dugme) => {
      const c = d.props.children
      return isValidElement<{ formul: string }>(c) ? c.props.formul : c
    }
    const dogru = tahta.esler.find((e) => e[solAlan] === metin(ilk[0]))!
    ilk[0].props.onSec()
    dugmeler(ciz()).slice(esSayisi).find((d) => metin(d) !== dogru[sagAlan])!.props.onSec()
    ciz()
    expect(durum.sayac?.aktif).toBe(false)
    vi.advanceTimersByTime(800)
    const tekrar = dugmeler(ciz())
    expect(durum.sayac?.aktif).toBe(true)
    expect(onTurBitti).not.toHaveBeenCalled()
    tekrar[0].props.onSec()
    dugmeler(ciz()).slice(esSayisi).find((d) => metin(d) === dogru[sagAlan])!.props.onSec()
    ciz()
    durum.sayac!.onTurBitti()
    ciz()
    const [ozet, cevaplar] = onTurBitti.mock.calls[0]
    expect(ozet.dogru).toBe(1)
    expect(ozet.yanlis).toBe(1)
    expect(cevaplar).toHaveLength(2)
  })

  it('süre dolduktan sonraki dokunuşlar cevaba dönüşmez', () => {
    const onTurBitti = vi.fn()
    const ciz = () => {
      durum.sira = 0
      return Ekran({
        istatistik, sesAcik: false, bankaSorulari: [], onTurBitti,
        onCik: () => {}, bildir,
      })
    }
    tanitim(ciz())!.props.onBasla()
    const once = ciz()
    expect(durum.sayac?.aktif).toBe(true)
    const esler = dugmeler(once)
    expect(esler.length).toBeGreaterThan(esSayisi)
    durum.sayac!.onBitti()
    // Süre dolma işleyicisi ile aynı renderdan gelen son dokunuş.
    esler[0].props.onSec()
    const sonra = dugmeler(ciz())
    sonra[esSayisi].props.onSec()
    ciz()
    const aktif = durum.sayac?.aktif
    vi.advanceTimersByTime(800)
    ciz()
    expect(onTurBitti).toHaveBeenCalledTimes(1)
    const [ozet, cevaplar] = onTurBitti.mock.calls[0]
    expect(ozet.dogru).toBe(0)
    expect(ozet.yanlis).toBe(esSayisi)
    expect(cevaplar).toHaveLength(esSayisi)
    expect(aktif).toBe(false)
  })
})
