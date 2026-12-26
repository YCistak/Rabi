import { createElement, isValidElement, type ComponentProps, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Hedef } from '@/lib/types'
import { HedefEkrani } from './hedef'

const deneme = vi.hoisted(() => ({
  durum: [] as unknown[],
  sira: 0,
  sec: vi.fn<(hedef: Hedef) => void>(),
  elle: vi.fn<() => void>(),
  sil: vi.fn<() => void>(),
  onayla: vi.fn<() => void>(),
}))
vi.mock('react', async (asli) => ({
  ...(await asli<typeof import('react')>()),
  useEffect: () => {},
  useState: <T,>(ilk: T) => {
    const i = deneme.sira++
    if (!(i in deneme.durum)) deneme.durum[i] = ilk
    return [deneme.durum[i], (deger: T | ((onceki: T) => T)) => {
      deneme.durum[i] = typeof deger === 'function'
        ? (deger as (onceki: T) => T)(deneme.durum[i] as T)
        : deger
    }]
  },
}))
vi.mock('@/lib/geri', () => ({ useGeriKatmani: () => {} }))
vi.mock('@/lib/hedef-katalog', () => ({ universiteBul: () => null }))
vi.mock('@/components/hedef/kart', () => ({ HedefKarti: () => 'Hedef kartı' }))
vi.mock('@/components/hedef/bilgi', () => ({ BilgiPenceresi: () => null }))
vi.mock('@/components/hedef/elle-giris', () => ({
  ElleGiris: ({ onSec }: { onSec: (hedef: Hedef) => void }) => {
    deneme.sec.mockImplementation(onSec)
    return 'Elle giriş'
  },
}))
vi.mock('@/components/hedef/secim', () => ({
  HedefSecimi: ({ onElle }: { onElle: () => void }) => {
    deneme.elle.mockImplementation(onElle)
    return 'Hedef seçimi'
  },
}))
vi.mock('@/components/ui', async (asli) => {
  const gercek = await asli<typeof import('@/components/ui')>()
  return {
  ...gercek,
  BaslikSatiri: () => null,
  Buton: (p: { 'aria-label'?: string; onClick: () => void }) => {
    if (p['aria-label'] === 'Hedefi sil') deneme.sil.mockImplementation(p.onClick)
    return null
  },
  Onay: (p: ComponentProps<typeof gercek.Onay>) => {
    const agac = gercek.Onay(p)
    // Gerçek ortak pencerenin düğmesine bas: yalnız onOnayla'yı taklit etmek
    // otomatik kapanmayı sınamaz ve depolama hatasını gözden kaçırır.
    const tikla = (dugum: ReactNode): (() => void) | undefined => {
      if (Array.isArray(dugum)) return dugum.map(tikla).find(Boolean)
      if (!isValidElement<{ children?: ReactNode; onClick?: () => void }>(dugum)) return undefined
      if (dugum.props.children === 'Sil') return dugum.props.onClick
      return tikla(dugum.props.children)
    }
    const sil = tikla(agac)
    if (sil) deneme.onayla.mockImplementation(sil)
    return agac
  },
  }
})

const hedef: Hedef = {
  universite: 'Örnek Üniversitesi', bolum: 'Matematik', puanTuru: 'say',
  basariSirasi: 25_000, tabanPuan: 400,
}

function ekran(kayitli: Hedef | null, hedefiKaydet: (yeni: Hedef | null) => boolean) {
  deneme.sira = 0
  const ozellikler: ComponentProps<typeof HedefEkrani> = {
    hedef: kayitli, hedefiKaydet, ad: 'Ada', sinif: 10, bugunIso: '2026-12-21',
    varsayilanTur: 'say', netDurumu: null, onDenemeEkle: () => {},
  }
  // Önceki ekranın void yazıcısı sonucu aktaramıyordu; aynı senaryo onunla da çalışır.
  const eskiYazici = { setHedef: (yeni: Hedef | null) => { hedefiKaydet(yeni) } }
  return renderToStaticMarkup(createElement(HedefEkrani, { ...ozellikler, ...eskiYazici }))
}

describe('Hedefim kalıcı kayıt', () => {
  beforeEach(() => {
    deneme.durum = []
    vi.resetAllMocks()
  })

  it('yazma başarısızsa elle girişi kapatmaz, yalnız başarıda karta döner', () => {
    const kaydet = vi.fn<(yeni: Hedef | null) => boolean>().mockReturnValueOnce(false).mockReturnValueOnce(true)
    ekran(null, kaydet)
    deneme.elle()
    expect(ekran(null, kaydet)).toContain('Elle giriş')
    deneme.sec(hedef)
    const hatali = ekran(null, kaydet)
    expect(hatali).toContain('Elle giriş')
    expect(hatali).toContain('Hedef kaydedilemedi')
    expect(hatali).not.toContain('Hedefin kaydedildi')
    deneme.sec(hedef)
    const basarili = ekran(hedef, kaydet)
    expect(basarili).toContain('Hedef kartı')
    expect(basarili).toContain('Hedefin kaydedildi')
    expect(kaydet.mock.calls).toEqual([[hedef], [hedef]])
  })

  it('silme yazılamazsa kartı ve onayı korur, yeniden denemeye izin verir', () => {
    const kaydet = vi.fn<(yeni: Hedef | null) => boolean>().mockReturnValueOnce(false).mockReturnValueOnce(true)
    ekran(hedef, kaydet)
    deneme.sil()
    ekran(hedef, kaydet)
    deneme.onayla()
    const hatali = ekran(hedef, kaydet)
    expect(hatali).toContain('Hedef kartı')
    expect(hatali).toContain('Hedef silinemedi')
    deneme.onayla()
    const basarili = ekran(null, kaydet)
    expect(basarili).toContain('Hedef seçimi')
    expect(basarili).not.toContain('Hedef silinemedi')
    expect(kaydet.mock.calls).toEqual([[null], [null]])
  })
})
