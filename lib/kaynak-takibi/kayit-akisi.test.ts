import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { KaynakTakibiEkrani } from '@/components/ekranlar/kaynak-takibi'
import { ANAHTARLAR, paylasilanDepoyuGuncelle } from '../depo'
import { kaynaklariCoz, type Kaynak } from './kaynak'
import { konuKimligi, uniteler } from './konular'

const { durumlar, yazicilar } = vi.hoisted(() => ({ durumlar: [] as unknown[], yazicilar: [] as ReturnType<typeof vi.fn>[] }))
vi.mock('react', async (asil) => ({
  ...await asil<typeof import('react')>(),
  useState: (ilk: unknown) => {
    const sira = yazicilar.length
    const yaz = vi.fn()
    yazicilar.push(yaz)
    return [sira < durumlar.length ? durumlar[sira] : ilk, yaz]
  },
  useRef: (ilk: unknown) => ({ current: ilk }),
  useEffect: () => {},
  useMemo: (hesapla: () => unknown) => hesapla(),
}))
vi.mock('@/lib/geri', () => ({ useGeriKatmani: () => {} }))
vi.mock('@/lib/asagi-kaydir', () => ({ useAsagiKaydirKapat: () => null }))
vi.mock('@/components/ekranlar/yapilacaklar', () => ({ AlanBasligi: () => null, SecimDugmesi: () => null }))
vi.mock('@/components/ui', () => ({
  BaslikSatiri: () => null, Buton: () => null, Kart: () => null,
  Onay: function Onay() { return null }, SuzgecKutusu: () => null,
  kartGirisi: () => ({}), useKapatmaOnayi: () => ({}),
}))
vi.mock('@/components/katalog-simgesi', () => ({ KatalogSimgesi: () => null }))
vi.mock('@/components/ders-renkleri', () => ({ dersVurgusu: () => ({}) }))
vi.mock('../bulut/senkron/olay', async (asil) => ({ ...await asil<typeof import('../bulut/senkron/olay')>(), depoDegisti: () => {} }))

function elemanBul(agac: ReactNode, ad: string): ReactElement<Record<string, unknown>> | undefined {
  if (Array.isArray(agac)) {
    for (const alt of agac) {
      const sonuc = elemanBul(alt, ad)
      if (sonuc) return sonuc
    }
  }
  if (!isValidElement<Record<string, unknown>>(agac)) return undefined
  if (typeof agac.type === 'function' && agac.type.name === ad) return agac
  return elemanBul(agac.props.children as ReactNode, ad)
}

const uniteler9 = uniteler(9, 'matematik')
const tumKimlikler = uniteler9.flatMap((u) => u.konular.map(konuKimligi))
const sonUnite = uniteler9[uniteler9.length - 1]
const sonKonu = tumKimlikler[tumKimlikler.length - 1]
const kitap: Kaynak = { id: 'k', ad: 'Matematik', sinif: 9, ders: 'matematik', eklenme: '2026-12-01', bitenler: tumKimlikler.slice(0, -1) }
let saklanan: string
let hata: boolean
let kaydet: ReturnType<typeof vi.fn<(islem: (kaynaklar: Kaynak[]) => Kaynak[] | null) => boolean>>

beforeEach(() => {
  durumlar.splice(0)
  yazicilar.splice(0)
  saklanan = JSON.stringify([kitap])
  hata = true
  vi.stubGlobal('localStorage', {
    getItem: () => saklanan,
    setItem: (_anahtar: string, deger: string) => {
      if (hata) throw new Error('QuotaExceededError')
      saklanan = deger
    },
  })
  vi.stubGlobal('window', { setTimeout: vi.fn(), scrollTo: vi.fn() })
  kaydet = vi.fn((islem) => paylasilanDepoyuGuncelle<Kaynak[]>(ANAHTARLAR.kaynakTakibi, [], (ham) => islem(kaynaklariCoz(ham)) ?? ham).degisti)
})
afterEach(() => vi.unstubAllGlobals())

function ekran(durum: unknown[]) {
  durumlar.splice(0, durumlar.length, ...durum)
  yazicilar.splice(0)
  const props = { kaynaklar: JSON.parse(saklanan) as Kaynak[], sinif: 9, kaynakKaydet: kaydet }
  return KaynakTakibiEkrani(props)
}

describe('Kaynak Takibi kalıcı kayıt', () => {
  it('son konu yazılamazsa tamamlandı mesajı vermez, tekrar işaretleyince kaydeder', () => {
    let ici = elemanBul(ekran(['k']), 'KaynakIci')!
    ;(ici.props.onIsaretle as (id: string) => void)(sonKonu)
    expect(kaydet).toHaveBeenCalledOnce()
    expect(yazicilar[6]).toHaveBeenCalledWith('Kaynak kaydedilemedi. Tekrar dene.')
    expect(JSON.parse(saklanan)[0].bitenler).not.toContain(sonKonu)
    hata = false
    ici = elemanBul(ekran(['k']), 'KaynakIci')!
    ;(ici.props.onIsaretle as (id: string) => void)(sonKonu)
    expect(JSON.parse(saklanan)[0].bitenler).toContain(sonKonu)
    expect(yazicilar[6]).toHaveBeenCalledWith('Tebrikler, bu kaynağı bitirdin!')
  })
  it('ünite işaretlemesinde yazım başarısızsa tik ve kutlama saklanmaz', () => {
    const ici = elemanBul(ekran(['k']), 'KaynakIci')!
    ;(ici.props.onUnite as (u: typeof sonUnite) => void)(sonUnite)
    expect(kaydet).toHaveBeenCalledOnce()
    expect(yazicilar[6]).toHaveBeenCalledWith('Kaynak kaydedilemedi. Tekrar dene.')
    expect(JSON.parse(saklanan)[0].bitenler).not.toContain(sonKonu)
    hata = false
    const tekrar = elemanBul(ekran(['k']), 'KaynakIci')!
    ;(tekrar.props.onUnite as (u: typeof sonUnite) => void)(sonUnite)
    expect(JSON.parse(saklanan)[0].bitenler).toContain(sonKonu)
    expect(yazicilar[6]).toHaveBeenCalledWith('Tebrikler, bu kaynağı bitirdin!')
  })
  it('güncel kayıt başka yerde tamamlanmışsa eski görüntüye bakarak kutlamaz', () => {
    const ici = elemanBul(ekran(['k']), 'KaynakIci')!
    saklanan = JSON.stringify([{ ...kitap, bitenler: tumKimlikler }])
    hata = false
    ;(ici.props.onIsaretle as (id: string) => void)(sonKonu)
    expect(JSON.parse(saklanan)[0].bitenler).not.toContain(sonKonu)
    expect(yazicilar[6]).not.toHaveBeenCalled()
  })
  it('ad değişikliği yazılamazsa form kapanmaz, yeniden denemeye izin verir', () => {
    let sayfa = elemanBul(ekran([null, { kaynak: kitap }]), 'KaynakSayfasi')!
    expect((sayfa.props.onAdlandir as (ad: string) => unknown)('Yeni kitap')).toBe('Kaynak kaydedilemedi. Tekrar dene.')
    expect(yazicilar[1]).not.toHaveBeenCalled()
    expect(JSON.parse(saklanan)[0].ad).toBe(kitap.ad)
    hata = false
    sayfa = elemanBul(ekran([null, { kaynak: kitap }]), 'KaynakSayfasi')!
    expect((sayfa.props.onAdlandir as (ad: string) => unknown)('Yeni kitap')).toBeNull()
    expect(yazicilar[1]).toHaveBeenCalledWith(null)
    expect(JSON.parse(saklanan)[0]).toMatchObject({ ad: 'Yeni kitap', bitenler: kitap.bitenler })
  })
  it('silme başarısızsa onay penceresi kapanmaz ve eski kayıt kalır', () => {
    let onay = elemanBul(ekran(['k', null, null, kitap]), 'Onay')!
    ;(onay.props.onOnayla as () => void)()
    expect(kaydet).toHaveBeenCalledOnce()
    expect(yazicilar[0]).not.toHaveBeenCalled()
    expect(yazicilar[3]).not.toHaveBeenCalled()
    expect(yazicilar[7]).toHaveBeenCalledWith(true)
    expect(JSON.parse(saklanan)).toHaveLength(1)
    hata = false
    onay = elemanBul(ekran(['k', null, null, kitap]), 'Onay')!
    ;(onay.props.onOnayla as () => void)()
    expect(yazicilar[3]).toHaveBeenCalledWith(null)
    expect(JSON.parse(saklanan)).toEqual([])
  })
})
