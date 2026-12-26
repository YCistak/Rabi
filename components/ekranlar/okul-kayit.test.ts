import { createElement, type ComponentProps, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Ayarlar, OkulYili } from '@/lib/types'
import { ANAHTARLAR, VARSAYILAN_AYARLAR, paylasilanDepoyuGuncelle } from '@/lib/depo'
import { OkulEkrani } from './okul'

const deneme = vi.hoisted(() => ({
  durum: [] as unknown[],
  sira: 0,
  alanlar: new Map<string, (metin: string) => void>(),
  dugmeler: new Map<string, () => void>(),
}))
vi.mock('react', async (asli) => ({
  ...(await asli<typeof import('react')>()),
  useMemo: <T,>(fn: () => T) => fn(),
  useState: <T,>(ilk: T) => {
    const i = deneme.sira++
    if (!(i in deneme.durum)) deneme.durum[i] = ilk
    return [deneme.durum[i], (deger: T | ((onceki: T) => T)) => {
      deneme.durum[i] = typeof deger === 'function'
        ? (deger as (onceki: T) => T)(deneme.durum[i] as T) : deger
    }]
  },
}))
vi.mock('@/components/ui', async (asli) => ({
  ...(await asli<typeof import('@/components/ui')>()),
  BaslikSatiri: () => null,
  Alan: ({ onChange, ...p }: ComponentProps<'input'>) => {
    deneme.alanlar.set(p['aria-label']!, (metin) =>
      onChange?.({ target: { value: metin } } as React.ChangeEvent<HTMLInputElement>))
    return createElement('input', { ...p, onChange })
  },
  Buton: ({ onClick, children, 'aria-label': etiket }: ComponentProps<'button'>) => {
    deneme.dugmeler.set(etiket!, () => onClick?.({} as React.MouseEvent<HTMLButtonElement>))
    return createElement('button', { 'aria-label': etiket }, children as ReactNode)
  },
}))

function kur(yillar0: OkulYili[] = [], elleObp: number | null = 440) {
  let yillar = yillar0
  let ayarlar: Ayarlar = { ...VARSAYILAN_AYARLAR, buYilSinif: 13, elleObp }
  const harita = new Map<string, string>([
    [ANAHTARLAR.okulYillari, JSON.stringify(yillar)],
    [ANAHTARLAR.ayarlar, JSON.stringify(ayarlar)],
  ])
  let hataAnahtari: string | null = null
  const yazilan: string[] = []
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => harita.get(k) ?? null,
    setItem: (k: string, v: string) => {
      yazilan.push(k)
      if (k === hataAnahtari) throw new Error('Depo dolu')
      harita.set(k, v)
    },
  })
  const setYillar = (islem: (o: OkulYili[]) => OkulYili[]) => {
    const s = paylasilanDepoyuGuncelle(ANAHTARLAR.okulYillari, [] as OkulYili[], islem)
    if (s.degisti) yillar = s.deger
    return s.degisti
  }
  const setAyarlar = (islem: (o: Ayarlar) => Ayarlar) => {
    const s = paylasilanDepoyuGuncelle(ANAHTARLAR.ayarlar, VARSAYILAN_AYARLAR, islem)
    if (s.degisti) ayarlar = s.deger
    return s.degisti
  }
  function ekran() {
    deneme.sira = 0
    deneme.alanlar.clear()
    deneme.dugmeler.clear()
    return renderToStaticMarkup(createElement(OkulEkrani, {
      yillar, ayarlar, hazir: true, setYillar, setAyarlar,
    }))
  }
  return {
    ekran, yazilan, harita,
    hata: (anahtar: string | null) => { hataAnahtari = anahtar },
    yillar: () => yillar, ayarlar: () => ayarlar,
  }
}

const notAlani = '9. sınıf yıl sonu notu'
const notTekrar = '9. sınıf notunu tekrar kaydet'
const obpAlani = 'Elle girilen OBP'
const obpTekrar = 'OBP değerini tekrar kaydet'

describe('Okul Notları kalıcı kayıt', () => {
  beforeEach(() => { deneme.durum = [] })
  afterEach(() => vi.unstubAllGlobals())

  it('not yazılamazsa kayıtlı elle OBP silinmez, taslakla tekrar denenir', () => {
    const k = kur()
    k.hata(ANAHTARLAR.okulYillari)
    k.ekran()
    deneme.alanlar.get(notAlani)!('90')
    expect(k.ayarlar().elleObp).toBe(440)
    expect(k.yillar()).toEqual([])
    expect(k.yazilan).toEqual([ANAHTARLAR.okulYillari])
    const html = k.ekran()
    expect(html).toContain('value="90"')
    expect(html).toContain('Değişiklik kaydedilemedi')
    k.hata(null)
    deneme.dugmeler.get(notTekrar)!()
    expect(k.yillar()).toMatchObject([{ sinif: 9, ortalama: 90 }])
    expect(k.ayarlar().elleObp).toBeNull()
    expect(k.ekran()).not.toContain('Değişiklik kaydedilemedi')
  })

  it('not yazıldı ama elle OBP temizlenemediyse yanıltıcı başarı gösterilmez', () => {
    const k = kur()
    k.hata(ANAHTARLAR.ayarlar)
    k.ekran()
    deneme.alanlar.get(notAlani)!('85,5')
    expect(k.yazilan).toEqual([ANAHTARLAR.okulYillari, ANAHTARLAR.ayarlar])
    expect(k.yillar()).toMatchObject([{ sinif: 9, ortalama: 85.5 }])
    expect(k.ayarlar().elleObp).toBe(440)
    expect(k.ekran()).toContain('Değişiklik kaydedilemedi')
    k.hata(null)
    deneme.dugmeler.get(notTekrar)!()
    expect(k.yillar()).toHaveLength(1)
    expect(k.ayarlar().elleObp).toBeNull()
    expect(k.ekran()).not.toContain('Değişiklik kaydedilemedi')
  })

  it('elle OBP yazılamazsa eski puan ve yeni giriş korunur, tekrar denenir', () => {
    const k = kur()
    k.hata(ANAHTARLAR.ayarlar)
    k.ekran()
    deneme.alanlar.get(obpAlani)!('425,5')
    expect(k.ayarlar().elleObp).toBe(440)
    const html = k.ekran()
    expect(html).toContain('value="425.5"')
    expect(html).toContain('Değişiklik kaydedilemedi')
    k.hata(null)
    deneme.dugmeler.get(obpTekrar)!()
    expect(k.ayarlar().elleObp).toBe(425.5)
    expect(k.ekran()).not.toContain('Değişiklik kaydedilemedi')
  })

  it('not silinemiyorsa boş taslak ve kayıt korunur, tekrar deneyince silinir', () => {
    const k = kur([{ id: 'y9', sinif: 9, ortalama: 90 }], null)
    k.hata(ANAHTARLAR.okulYillari)
    k.ekran()
    deneme.alanlar.get(notAlani)!('')
    expect(k.yillar()).toEqual([{ id: 'y9', sinif: 9, ortalama: 90 }])
    expect(k.ekran()).toContain('Değişiklik kaydedilemedi')
    k.hata(null)
    deneme.dugmeler.get(notTekrar)!()
    expect(k.yillar()).toEqual([])
    expect(k.ekran()).not.toContain('Değişiklik kaydedilemedi')
  })
})
