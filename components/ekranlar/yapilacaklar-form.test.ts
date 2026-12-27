import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Gorev, GorevDuzeni } from '@/lib/yapilacaklar'

const durum = vi.hoisted(() => ({ yuvalar: [] as unknown[], sira: 0 }))
vi.mock('react', async (orijinal) => ({
  ...await orijinal<typeof import('react')>(),
  useState: <T>(ilk: T | (() => T)) => {
    const i = durum.sira++
    if (!(i in durum.yuvalar)) durum.yuvalar[i] = typeof ilk === 'function' ? (ilk as () => T)() : ilk
    return [durum.yuvalar[i] as T, (yeni: T | ((onceki: T) => T)) => {
      durum.yuvalar[i] = typeof yeni === 'function' ? (yeni as (onceki: T) => T)(durum.yuvalar[i] as T) : yeni
    }]
  },
  useMemo: <T>(fn: () => T) => fn(),
}))

import { EklemeSayfasi, YapilacaklarEkrani } from './yapilacaklar'
import { ANAHTARLAR, paylasilanDepoyuGuncelle } from '@/lib/depo'
import { gorevleriNotlariKoruyarakGuncelle } from '@/lib/yapilacaklar'

type Oge = ReactElement<Record<string, unknown>>
function bul(dugum: ReactNode, kosul: (oge: Oge) => boolean): Oge | undefined {
  if (Array.isArray(dugum)) {
    for (const alt of dugum) { const oge = bul(alt, kosul); if (oge) return oge }
  } else if (isValidElement<Record<string, unknown>>(dugum)) {
    if (kosul(dugum)) return dugum
    return bul(dugum.props.children as ReactNode, kosul)
  }
}
const duzen: GorevDuzeni = { metin: 'Kimya tekrarı', kategori: 'tekrar', renk: 'mavi', saat: null, sure: 30 }
const kayit: Gorev = { ...duzen, id: '1', gun: '2026-12-27', bitti: false, yildiz: false }
let saklanan: Gorev[]
let yazimEngelli: boolean
function ekran() {
  durum.sira = 0
  return YapilacaklarEkrani({
    gorevler: saklanan,
    setGorevler: (islem) => paylasilanDepoyuGuncelle<Gorev[]>(ANAHTARLAR.notlar, [], (ham) =>
      gorevleriNotlariKoruyarakGuncelle(ham, islem) as Gorev[]).degisti,
  })
}
function form() {
  return bul(ekran(), (o) => o.type === EklemeSayfasi)
}
function formAc() {
  const dugme = bul(ekran(), (o) => o.props['aria-label'] === 'Görev ekle')!
  ;(dugme.props.onClick as () => void)()
  return form()!
}
function kaydet(oge: Oge, veri = duzen) { (oge.props.onKaydet as (d: GorevDuzeni) => void)(veri) }
beforeEach(() => {
  durum.yuvalar = []; durum.sira = 0; saklanan = []; yazimEngelli = false
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 27, 23, 59))
  vi.stubGlobal('window', { setTimeout })
  vi.stubGlobal('localStorage', {
    getItem: () => JSON.stringify(saklanan),
    setItem: (_: string, deger: string) => { if (yazimEngelli) throw new Error('kota'); saklanan = JSON.parse(deger) },
  })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('Yapılacaklar açık formunun kalıcı yazımı', () => {
  it('gece yarısından önce açılmış form geçmiş güne yazmaz, taslak açık kalır', () => {
    const acik = formAc()
    vi.setSystemTime(new Date(2026, 11, 28, 0, 1))
    kaydet(acik)
    expect(saklanan).toEqual([])
    expect(form()?.props.kayitHatasi).toContain('artık düzenlenemiyor')
  })
  it('yazım engelinde açık formda hata gösterir, yeniden deneme yalnız bir kayıt ekler', () => {
    const acik = formAc()
    yazimEngelli = true
    kaydet(acik)
    expect(saklanan).toEqual([])
    expect(form()?.props.kayitHatasi).toContain('Görev eklenemedi')
    yazimEngelli = false
    kaydet(form()!)
    expect(saklanan).toMatchObject([{ ...duzen, gun: '2026-12-27' }])
    expect(form()).toBeUndefined()
    expect(formAc().props.kayitHatasi).toBe('')
  })
  it('açık düzenleme formu gece yarısından sonra geçmiş görevi değiştirmez', () => {
    saklanan = [kayit]
    const satir = bul(ekran(), (o) => typeof o.type === 'function' && o.type.name === 'GorevSatiri')!
    ;(satir.props.onEylemler as () => void)()
    const menu = bul(ekran(), (o) => typeof o.type === 'function' && o.type.name === 'GorevEylemleri')!
    ;(menu.props.onDuzenle as () => void)()
    const acik = form()!
    vi.setSystemTime(new Date(2026, 11, 28, 0, 1))
    kaydet(acik, { ...duzen, metin: 'Yeni metin' })
    expect(saklanan).toEqual([kayit])
    expect(form()?.props.kayitHatasi).toContain('artık düzenlenemiyor')
  })
  it('başka sekmede ertelenmiş görevi eski günün düzenleme formundan değiştirmez', () => {
    saklanan = [kayit]
    const satir = bul(ekran(), (o) => typeof o.type === 'function' && o.type.name === 'GorevSatiri')!
    ;(satir.props.onEylemler as () => void)()
    const menu = bul(ekran(), (o) => typeof o.type === 'function' && o.type.name === 'GorevEylemleri')!
    ;(menu.props.onDuzenle as () => void)()
    const acik = form()!
    saklanan = [{ ...kayit, gun: '2026-12-28' }]
    kaydet(acik, { ...duzen, metin: 'Yeni metin' })
    expect(saklanan).toEqual([{ ...kayit, gun: '2026-12-28' }])
    expect(form()?.props.kayitHatasi).toContain('Görev güncellenemedi')
  })

})
