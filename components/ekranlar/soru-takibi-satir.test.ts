import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR, VARSAYILAN_AYARLAR, paylasilanDepoyuGuncelle } from '@/lib/depo'
import type { GunlukKayit, SoruKaydi } from '@/lib/types'
import { bugun, gunKaydir } from '@/lib/utils'

const durum = vi.hoisted(() => ({ yuvalar: [] as unknown[], sira: 0 }))
vi.mock('react', async (orijinal) => ({
  ...await orijinal<typeof import('react')>(),
  useState: <T>(ilk: T | (() => T)) => {
    const i = durum.sira++
    if (!(i in durum.yuvalar)) durum.yuvalar[i] = typeof ilk === 'function' ? (ilk as () => T)() : ilk
    return [durum.yuvalar[i] as T, (yeni: T | ((o: T) => T)) => {
      durum.yuvalar[i] = typeof yeni === 'function' ? (yeni as (o: T) => T)(durum.yuvalar[i] as T) : yeni
    }]
  },
  useMemo: <T>(fn: () => T) => fn(),
  useEffect: () => {},
}))
vi.mock('@/lib/gorunurluk', async () => ({ useBugun: (await import('@/lib/utils')).bugun }))
vi.mock('@/lib/yerlesim', () => ({ useYerlesim: () => 'telefon' }))

import { SoruTakibiEkrani } from './soru-takibi'

type Oge = ReactElement<Record<string, unknown>>
function bul(dugum: ReactNode, kosul: (oge: Oge) => boolean): Oge | undefined {
  if (Array.isArray(dugum)) return dugum.map((alt) => bul(alt, kosul)).find(Boolean)
  if (!isValidElement<Record<string, unknown>>(dugum)) return undefined
  if (kosul(dugum)) return dugum
  return bul(dugum.props.children as ReactNode, kosul)
}
function metinVar(dugum: ReactNode, metin: string): boolean {
  if (typeof dugum === 'string') return dugum.includes(metin)
  if (Array.isArray(dugum)) return dugum.some((alt) => metinVar(alt, metin))
  if (isValidElement<{ children?: ReactNode }>(dugum)) return metinVar(dugum.props.children, metin)
  return false
}
const matematik: SoruKaydi = { ders: 'Matematik', toplam: 20, dogru: 15, yanlis: 3 }
const fizik: SoruKaydi = { ders: 'Fizik', toplam: 10, dogru: 8, yanlis: 1 }
const kimya: SoruKaydi = { ders: 'Kimya', toplam: 30, dogru: 20, yanlis: 5 }
let saklanan: GunlukKayit[], gorunen: GunlukKayit[], yazimEngeli: boolean
let yazmaSayisi: number
function ekran() {
  durum.sira = 0
  const proplar = {
    kayitlar: gorunen,
    ayarlar: VARSAYILAN_AYARLAR,
    // Önceki ekranın iyimser yazıcısı. Eski sürümü aynı testle sınamak için
    // tutuluyor; yeni ekran yalnızca kalıcı güncelleyiciyi kullanır.
    setKayitlar: (islem: GunlukKayit[] | ((o: GunlukKayit[]) => GunlukKayit[])) => {
      gorunen = typeof islem === 'function' ? islem(gorunen) : islem
      try { localStorage.setItem(ANAHTARLAR.gunlukKayitlar, JSON.stringify(gorunen)) } catch { /* eski davranış */ }
    },
    kaydiKalicilastir: (islem: (o: GunlukKayit[]) => GunlukKayit[]) => {
      const sonuc = paylasilanDepoyuGuncelle<GunlukKayit[]>(ANAHTARLAR.gunlukKayitlar, [], islem)
      if (sonuc.degisti) gorunen = sonuc.deger
      return sonuc.degisti
    },
  }
  return SoruTakibiEkrani(proplar)
}
function satir(ders: string) {
  return bul(ekran(), (oge) => typeof oge.type === 'function' && oge.type.name === 'DersSatiri' && (oge.props.satir as SoruKaydi).ders === ders)!
}
function degistir(oge: Oge, alan: keyof Omit<SoruKaydi, 'ders'>, deger: string) {
  ;(oge.props.onDegis as (a: string, h: string) => void)(alan, deger)
}
function sil(oge: Oge) { (oge.props.onSil as () => void)() }
function gun(kayitlar: SoruKaydi[], tarih = bugun()): GunlukKayit { return { tarih, kayitlar } }

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 27, 22))
  durum.yuvalar = []; durum.sira = 0; yazimEngeli = false; yazmaSayisi = 0
  gorunen = [gun([matematik, fizik])]; saklanan = gorunen
  vi.stubGlobal('window', { setTimeout })
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify(saklanan),
    setItem: (_: string, deger: string) => { yazmaSayisi++; if (yazimEngeli) throw new Error('kota'); saklanan = JSON.parse(deger) },
  })
})
afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals() })

describe('Soru Takibi satır kayıtları', () => {
  it('düzeltme yazılamazsa eski değeri gösterir ve yeniden denemeye izin verir', () => {
    const m = satir('Matematik')
    yazimEngeli = true
    degistir(m, 'dogru', '17')
    expect(saklanan).toEqual([gun([matematik, fizik])])
    expect((satir('Matematik').props.satir as SoruKaydi).dogru).toBe(15)
    expect(metinVar(ekran(), 'Değişiklik kaydedilemedi')).toBe(true)
    yazimEngeli = false
    degistir(satir('Matematik'), 'dogru', '17')
    expect(saklanan).toEqual([gun([{ ...matematik, dogru: 17 }, fizik])])
    expect(metinVar(ekran(), 'Değişiklik kaydedilemedi')).toBe(false)
  })
  it('silme yazılamazsa kayıt ekranda kalır; yeniden denemede yalnız o satır silinir', () => {
    yazimEngeli = true
    sil(satir('Matematik'))
    expect(satir('Matematik')).toBeDefined()
    expect(metinVar(ekran(), 'Değişiklik kaydedilemedi')).toBe(true)
    yazimEngeli = false
    sil(satir('Matematik'))
    expect(saklanan).toEqual([gun([fizik])])
  })
  it('başka sekmenin sıraladığı ve eklediği derslere dokunmadan görünen dersi düzenler', () => {
    const m = satir('Matematik')
    const dun = gun([kimya], gunKaydir(bugun(), -1))
    saklanan = [dun, gun([fizik, kimya, matematik])]
    degistir(m, 'dogru', '18')
    expect(saklanan).toEqual([dun, gun([fizik, kimya, { ...matematik, dogru: 18 }])])
  })
  it('başka sekmede silinen dersi yeniden yaratmaz ve komşu dersi silmez', () => {
    const m = satir('Matematik')
    saklanan = [gun([fizik, kimya])]
    sil(m)
    expect(saklanan).toEqual([gun([fizik, kimya])])
    expect(yazmaSayisi).toBe(0)
    expect(metinVar(ekran(), 'Değişiklik kaydedilemedi')).toBe(true)
  })
  it('gün boşalınca yalnız o günü kaldırır, diğer günün kaydını korur', () => {
    gorunen = saklanan = [gun([matematik]), gun([fizik], gunKaydir(bugun(), -1))]
    sil(satir('Matematik'))
    expect(saklanan).toEqual([gun([fizik], gunKaydir(bugun(), -1))])
  })
})
