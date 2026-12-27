import { isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AnaSayfa } from './ana-sayfa'
import { SesliGirisSayfasi } from '@/components/sesli-giris'
import { AnlatCubugu } from '@/components/anlat-cubugu'
import { ANAHTARLAR, paylasilanDepoyuGuncelle, VARSAYILAN_AYARLAR } from '@/lib/depo'
import { HAZIR_SABLONLAR } from '@/lib/sablonlar'
import { guneSoruEkle } from '@/lib/soru-girisi'
import { bugun } from '@/lib/utils'
import type { GunlukKayit, SoruKaydi } from '@/lib/types'

const durum = vi.hoisted(() => ({
  yuvalar: new Map<string, unknown[]>(),
  aktif: '',
  sira: 0,
}))
// Ana sayfanın açma işleyicisi, sohbetin gerçek mesaj çözümü ve Kaydet
// düğmesi çalışır. React durum yuvaları ve zamanlayıcılar taklit edilir.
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
  useCallback: <T,>(fn: T) => fn,
  useContext: () => null,
  useEffect: () => {},
  useLayoutEffect: () => {},
}))
vi.mock('@/lib/geri', () => ({ useGeriKatmani: () => {} }))
vi.mock('@/lib/titresim', () => ({ titret: () => {} }))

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
function tikla(agac: ReactNode, uyar: (dugum: Dugum) => boolean) {
  const dugme = bul(agac, uyar)
  expect(dugme?.props.onClick).toBeTypeOf('function')
  ;(dugme!.props.onClick as () => void)()
}

function depoKur() {
  const ilk = [{ tarih: bugun(), kayitlar: [{ ders: 'Matematik', toplam: 20, dogru: 15, yanlis: 5 }] }]
  let ham = JSON.stringify(ilk)
  let hata = true
  const yaz = vi.fn((_anahtar: string, deger: string) => {
    if (hata) throw new Error('QuotaExceededError')
    ham = deger
  })
  vi.stubGlobal('localStorage', { getItem: () => ham, setItem: yaz })
  const oku = (): GunlukKayit[] => JSON.parse(ham)
  // AppShell'in kalıcı yazıcısının kullandığı gerçek depo işleyicisi.
  const kaydet = (sorular: SoruKaydi[]) => paylasilanDepoyuGuncelle<GunlukKayit[]>(
    ANAHTARLAR.gunlukKayitlar, [], (onceki) => guneSoruEkle(onceki, bugun(), sorular),
  ).degisti
  return { ilk, oku, kaydet, yaz, izinVer: () => { hata = false } }
}
function ekranKur(depo: ReturnType<typeof depoKur>) {
  const ana = () => ciz('ana', () => AnaSayfa({
    ayarlar: VARSAYILAN_AYARLAR, gunlukKayitlar: depo.oku(), hedef: null,
    guncelSiralama: null, siralamaNotu: null, bekleyenYanlis: 0, sonDenemeTarihi: null,
    ozetHazir: false, ozetYetersiz: false, sonrakiOzet: '2027-01-10', onOzetAc: () => {},
    sonAraclar: [], sonOyunlar: [], onKartAc: () => {}, onDahaGit: () => {},
    onOyunlaraGit: () => {}, sablonlar: HAZIR_SABLONLAR, onSoruEkle: depo.kaydet,
    gorevler: [], pomodoro: null, konuBitti: false, gorevlerBitti: false,
  }))
  const sohbetProp = () => bul(ana(), (d) => d.type === SesliGirisSayfasi)
  function ac(konus = false) {
    const cubuk = bul(ana(), (d) => d.type === AnlatCubugu)!
    ;(cubuk.props[konus ? 'onKonus' : 'onYaz'] as () => void)()
    durum.yuvalar.delete('sohbet')
  }
  function sohbet() {
    const pencere = sohbetProp()
    expect(pencere).toBeDefined()
    return ciz('sohbet', () => SesliGirisSayfasi(pencere!.props as ComponentProps<typeof SesliGirisSayfasi>))
  }
  function anlat() {
    const mesaj = bul(sohbet(), (d) => d.type === 'textarea' && d.props['aria-label'] === 'Mesaj')!
    ;(mesaj.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: 'Matematikten 10 soru çözdüm 2 yanlış' },
    })
    tikla(sohbet(), (d) => d.props['aria-label'] === 'Gönder')
    vi.runOnlyPendingTimers()
  }
  const kaydet = () => tikla(sohbet(), (d) => d.props.children === 'Kaydet')
  return { ac, sohbet, sohbetProp, anlat, kaydet }
}

describe('Ana sayfadan Rabi’ye anlat: kalıcı kayıt', () => {
  beforeEach(() => {
    durum.yuvalar.clear()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-27T10:00:00Z'))
    vi.stubGlobal('window', { setTimeout, clearTimeout })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('yazım başarısızsa gerçek Kaydet düğmesi sohbeti ve çözülen soru birikimini korur, tekrar başarıda bir kez ekler', () => {
    const depo = depoKur()
    const ekran = ekranKur(depo)
    ekran.ac()
    ekran.anlat()
    ekran.kaydet()
    expect(depo.oku()).toEqual(depo.ilk)
    expect(bul(ekran.sohbet(), (d) => d.props.role === 'alert')?.props.children).toContain('kaydedilemedi')
    expect(bul(ekran.sohbet(), (d) => d.props.children === 'Kaydet')).toBeDefined()
    depo.izinVer()
    ekran.kaydet()
    expect(ekran.sohbetProp()).toBeUndefined()
    expect(depo.oku()[0].kayitlar).toEqual([{ ders: 'Matematik', toplam: 30, dogru: 23, yanlis: 7 }])
    expect(depo.yaz).toHaveBeenCalledTimes(2)
    ekran.ac()
    expect(ekran.sohbetProp()?.props.kayitHatasi).toBe('')
  })

  it('ses çubuğu da aynı sonucu döndürür; vazgeçip yeni sohbet açılınca eski kayıt hatası görünmez', () => {
    const depo = depoKur()
    const ekran = ekranKur(depo)
    ekran.ac(true)
    const ilk = ekran.sohbetProp()!
    expect(ilk.props.hemenDinle).toBe(true)
    expect((ilk.props.onSorulariKaydet as (s: SoruKaydi[]) => boolean)([
      { ders: 'Matematik', toplam: 10, dogru: 8, yanlis: 2 },
    ])).toBe(false)
    expect(ekran.sohbetProp()?.props.kayitHatasi).toContain('kaydedilemedi')
    ;(ekran.sohbetProp()!.props.onKapat as () => void)()
    expect(depo.oku()).toEqual(depo.ilk)
    ekran.ac()
    expect(ekran.sohbetProp()?.props.kayitHatasi).toBe('')
  })
})
