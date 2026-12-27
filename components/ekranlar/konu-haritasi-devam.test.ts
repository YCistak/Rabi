import { isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { KonuHaritasiEkrani } from './konu-haritasi'
import { KartDestesi } from '@/components/konu/kart-destesi'
import { programBul } from '@/lib/konu'
import { desteAkisi } from '@/lib/konu/deste-akisi'
import { type KonuIlerlemeleri } from '@/lib/konu/ilerleme'

const durum = vi.hoisted(() => ({
  yuvalar: new Map<string, unknown[]>(),
  aktif: '',
  sira: 0,
  geri: () => {},
}))
// Gerçek ekran ve alt bileşen olayları çalışır; yalnız React'in durum yuvaları
// taklit edilir. Harita'nın gerçek açma/kapatma işleyicileri kaydı günceller.
vi.mock('react', async (asli) => ({
  ...(await asli<typeof import('react')>()),
  useState: <T,>(ilk: T | (() => T)) => {
    const yuvalar = durum.yuvalar.get(durum.aktif)!
    const sira = durum.sira++
    if (!(sira in yuvalar)) yuvalar[sira] = typeof ilk === 'function' ? (ilk as () => T)() : ilk
    return [yuvalar[sira], (yeni: T | ((o: T) => T)) => {
      yuvalar[sira] = typeof yeni === 'function'
        ? (yeni as (o: T) => T)(yuvalar[sira] as T)
        : yeni
    }]
  },
  useRef: <T,>(ilk: T) => {
    const yuvalar = durum.yuvalar.get(durum.aktif)!
    const sira = durum.sira++
    if (!(sira in yuvalar)) yuvalar[sira] = { current: ilk }
    return yuvalar[sira]
  },
  useMemo: <T,>(hesapla: () => T) => hesapla(),
  useEffect: () => {},
}))
vi.mock('@/lib/geri', () => ({
  useGeriKatmani: (_acik: boolean, geri: () => void) => { durum.geri = geri },
}))
vi.mock('@/lib/gorunurluk', () => ({ useUygulamaGorunur: () => true }))

type Dugum = ReactElement<Record<string, unknown> & { children?: ReactNode }>
function bul(agac: ReactNode, uyar: (dugum: Dugum) => boolean): Dugum | undefined {
  if (Array.isArray(agac)) return agac.map((d) => bul(d, uyar)).find(Boolean)
  if (!isValidElement<Dugum['props']>(agac)) return undefined
  if (uyar(agac)) return agac
  return bul(agac.props.children, uyar)
}
function ciz(ad: string, cizici: () => ReactNode) {
  durum.aktif = ad
  durum.sira = 0
  if (!durum.yuvalar.has(ad)) durum.yuvalar.set(ad, [])
  return cizici()
}

const konu = programBul('matematik', 9)!.temalar[0].konular[0]
const tarih = '2026-12-26'
const ilerleme = (okunan: number, bitti = false): KonuIlerlemeleri => ({
  [konu.id]: { okunan, bitti, tarih, ...(bitti ? { bitisTarihi: tarih } : {}) },
})
function haritaKur(ilk: KonuIlerlemeleri) {
  let ilerlemeler = ilk
  const harita = () => ciz('harita', () => KonuHaritasiEkrani({
    secim: { ders: 'matematik', sinif: 9 },
    setSecim: () => {}, kullaniciSinifi: 9, ilerlemeler,
    setIlerlemeler: (guncelle) => { ilerlemeler = guncelle(ilerlemeler) },
    onOkumaSeansi: () => {}, onKokluOyunuAc: () => {}, sesAcik: false,
  }))

  function ac(etiket: string) {
    const bolum = bul(harita(), (d) => Array.isArray(d.props.basamaklar))!
    const basamak = (bolum.props.basamaklar as { tur: string; konu: { id: string } }[])
      .find((b) => b.tur === 'kart' && b.konu.id === konu.id)!
    ;(bolum.props.onAc as (b: typeof basamak) => void)(basamak)
    const konuKarti = bul(harita(), (d) => !!d.props.onBasla && !!d.props.basamak)!
    const agac = ciz('konuKarti', () => (konuKarti.type as (p: Dugum['props']) => ReactNode)(konuKarti.props))
    const dugme = bul(agac, (d) => d.type === 'button' && (d.props.children === etiket ||
      (Array.isArray(d.props.children) && d.props.children.includes(etiket))))
    expect(dugme?.props.onClick).toBeTypeOf('function')
    ;(dugme!.props.onClick as () => void)()
    durum.yuvalar.delete('deste')
  }

  function deste() {
    const acik = bul(harita(), (d) => d.type === KartDestesi)!
    return ciz('deste', () => KartDestesi(acik.props as ComponentProps<typeof KartDestesi>))
  }

  return { ac, deste, harita, oku: () => ilerlemeler }
}
function kart(agac: ReactNode) {
  const gorunen = bul(agac, (d) => !!d.props.kart && typeof d.props.sira === 'number')
  expect(gorunen).toBeDefined()
  return gorunen!.props as unknown as { sira: number; onGeri: () => void; onIlerle: () => void }
}

describe('Haritada kaldığın yerden oku', () => {
  beforeEach(() => { durum.yuvalar.clear() })

  it('yarım konu kayıtlı karta açılır, ara ekranlar kart sayılmaz ve geri dönmek ilerlemeyi azaltmaz', () => {
    const akis = desteAkisi(konu.kartlar.length, konu.kontroller)
    const ilkAra = akis.findIndex((a) => a.tur !== 'kart')
    expect(ilkAra).toBeGreaterThan(0)
    const sonrakiKart = akis.slice(ilkAra + 1).find((a) => a.tur === 'kart')!
    const n = sonrakiKart.sira + 1
    expect(akis.findIndex((a) => a.tur === 'kart' && a.sira === n - 1)).toBeGreaterThan(n - 1)
    const ekran = haritaKur(ilerleme(n))
    ekran.ac('Kaldığın yerden oku')
    const gorunen = kart(ekran.deste())
    expect(gorunen.sira).toBe(n - 1)
    gorunen.onGeri()
    expect(kart(ekran.deste()).sira).toBe(n - 2)
    durum.geri()
    expect(ekran.oku()[konu.id]).toMatchObject({ okunan: n, bitti: false })
    ekran.ac('Kaldığın yerden oku')
    expect(kart(ekran.deste()).sira).toBe(n - 1)
  })

  it('son görülen karttan açıp ilerletince deste tamamlanır; yalnız açmak tamamlamaz', () => {
    const son = konu.kartlar.length
    const ekran = haritaKur(ilerleme(son))
    ekran.ac('Kaldığın yerden oku')
    const gorunen = kart(ekran.deste())
    expect(gorunen.sira).toBe(son - 1)
    expect(ekran.oku()[konu.id].bitti).toBe(false)
    gorunen.onIlerle()
    expect(ekran.oku()[konu.id]).toMatchObject({ okunan: son, bitti: true })
  })

  it('içerik kısaldığında kayıt yeni son kartı aşmaz', () => {
    const son = konu.kartlar.length
    const ekran = haritaKur(ilerleme(son + 10))
    ekran.ac('Kaldığın yerden oku')
    expect(kart(ekran.deste()).sira).toBe(son - 1)
  })

  it('bitmiş konunun tekrarı ve yeni konu ilk karttan açılır', () => {
    const eski = haritaKur(ilerleme(konu.kartlar.length, true))
    eski.ac('Anlatımı tekrar oku')
    expect(kart(eski.deste()).sira).toBe(0)
    durum.yuvalar.clear()
    const ilk = haritaKur({})
    ilk.ac('Anlatımı oku')
    expect(kart(ilk.deste()).sira).toBe(0)
  })
})
