import { isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR, paylasilanDepoyuGuncelle, VARSAYILAN_AYARLAR } from '@/lib/depo'
import { HAZIR_SABLONLAR } from '@/lib/sablonlar'
import type { Deneme } from '@/lib/types'
import { Buton, Onay } from '@/components/ui'
import { DenemelerEkrani } from './denemeler'

const durum = vi.hoisted(() => ({ yuvalar: [] as unknown[], sira: 0 }))
vi.mock('react', async (asli) => ({
  ...(await asli<typeof import('react')>()),
  useState: <T,>(ilk: T) => {
    const sira = durum.sira++
    if (!(sira in durum.yuvalar)) durum.yuvalar[sira] = ilk
    return [durum.yuvalar[sira], (yeni: T | ((o: T) => T)) => {
      durum.yuvalar[sira] = typeof yeni === 'function'
        ? (yeni as (o: T) => T)(durum.yuvalar[sira] as T)
        : yeni
    }]
  },
  useMemo: <T,>(hesapla: () => T) => hesapla(),
  useRef: <T,>(ilk: T) => ({ current: ilk }),
  useLayoutEffect: () => {},
  useId: () => 'onay',
}))
vi.mock('@/lib/geri', () => ({ useGeriKatmani: () => {}, useGeriEylemi: () => null }))

type Dugum = ReactElement<{ children?: ReactNode; onClick?: () => void }>
function bul(agac: ReactNode, uyar: (dugum: Dugum) => boolean): Dugum | undefined {
  if (Array.isArray(agac)) return agac.map((d) => bul(d, uyar)).find(Boolean)
  if (!isValidElement<Dugum['props']>(agac)) return undefined
  if (uyar(agac)) return agac
  return bul(agac.props.children, uyar)
}
function tus(agac: ReactNode, ad: string) {
  const dugum = bul(agac, (d) => d.type === Buton && (Array.isArray(d.props.children)
    ? d.props.children.includes(ad)
    : d.props.children === ad))
  expect(dugum?.props.onClick).toBeTypeOf('function')
  dugum!.props.onClick!()
}

const tyt = HAZIR_SABLONLAR.find((s) => s.id === 'tyt')!
const kayit: Deneme = {
  id: 't1', sablonId: tyt.id, ad: 'Örnek deneme', tarih: '2026-12-25',
  sonuclar: [{ dersId: tyt.dersler[0].id, dogru: 10, yanlis: 0 }],
}
const diger: Deneme = { ...kayit, id: 't2', ad: 'Öteki deneme' }

function depoKur() {
  let ham = JSON.stringify([kayit, diger])
  let hata = true
  const yaz = vi.fn((_anahtar: string, deger: string) => {
    if (hata) throw new Error('QuotaExceededError')
    ham = deger
  })
  vi.stubGlobal('localStorage', { getItem: () => ham, setItem: yaz })
  const oku = (): Deneme[] => JSON.parse(ham)
  const sil = (id: string) => paylasilanDepoyuGuncelle<Deneme[]>(
    ANAHTARLAR.denemeler, [], (onceki) => onceki.filter((d) => d.id !== id),
  ).degisti
  return { oku, sil, yaz, izinVer: () => { hata = false } }
}
function ekran(depo: ReturnType<typeof depoKur>) {
  durum.sira = 0
  return DenemelerEkrani({
    denemeler: depo.oku(), sablonlar: [tyt], ayarlar: VARSAYILAN_AYARLAR,
    hazir: true, onSil: depo.sil, onDuzenle: () => {},
    yanlisSorulariKaydet: () => true, onYeniyeGit: () => {},
  })
}
function pencere(agac: ReactNode): ComponentProps<typeof Onay> {
  return bul(agac, (d) => d.type === Onay)!.props as ComponentProps<typeof Onay>
}
function silmeyiAc(depo: ReturnType<typeof depoKur>) {
  const kart = bul(ekran(depo), (d) => d.type === 'button' &&
    !!bul(d.props.children, (c) => c.props.children === kayit.ad))
  expect(kart?.props.onClick).toBeTypeOf('function')
  kart!.props.onClick!()
  tus(ekran(depo), 'Sil')
}

describe('Deneme silme onayı ve kalıcı kayıt', () => {
  beforeEach(() => { durum.yuvalar = [] })
  afterEach(() => vi.unstubAllGlobals())

  it('normal onaylar eskisi gibi çalışır ve pencere kapanır', () => {
    const onOnayla = vi.fn()
    const onIptal = vi.fn()
    tus(Onay({ acik: true, baslik: 'Onay', aciklama: '', onOnayla, onIptal }), 'Sil')
    expect(onOnayla).toHaveBeenCalledOnce()
    expect(onIptal).toHaveBeenCalledOnce()
  })

  it('yazılamayan deneme silinmez; gerçek düğme onayı korur, başarıyla yeniden deneme yalnız hedefi siler', () => {
    const depo = depoKur()
    silmeyiAc(depo)
    const ilk = pencere(ekran(depo))
    expect(ilk.acik).toBe(true)
    tus(Onay(ilk), 'Sil')
    expect(depo.oku()).toEqual([kayit, diger])
    const hatali = pencere(ekran(depo))
    expect(hatali.acik).toBe(true)
    expect(hatali.aciklama).toContain('Deneme silinemedi')
    depo.izinVer()
    tus(Onay(hatali), 'Sil')
    expect(depo.oku()).toEqual([diger])
    expect(pencere(ekran(depo)).acik).toBe(false)
  })

  it('başarısız silmeden vazgeçilirse kayıt kalır ve eski hata sonraki onaya taşınmaz', () => {
    const depo = depoKur()
    silmeyiAc(depo)
    tus(Onay(pencere(ekran(depo))), 'Sil')
    tus(Onay(pencere(ekran(depo))), 'Vazgeç')
    expect(depo.oku()).toEqual([kayit, diger])
    expect(pencere(ekran(depo)).acik).toBe(false)
    tus(ekran(depo), 'Sil')
    const yeniden = pencere(ekran(depo))
    expect(yeniden.aciklama).not.toContain('silinemedi')
    expect(depo.yaz).toHaveBeenCalledOnce()
  })
})
