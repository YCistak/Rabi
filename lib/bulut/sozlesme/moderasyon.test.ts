import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  MODERASYON_ALANLARI,
  MODERASYON_BELGESI,
  MODERASYON_KOLEKSIYONU,
  adDegistirmeZorunluMu,
  bosModerasyon,
  cevrimiciEngelliMi,
  moderasyonuCoz,
  uyariGosterilsinMi,
  type ModerasyonDurumu,
} from './moderasyon'

/** Test için zaman çevirici: `{ ms }` nesnesi zaman damgası sayılır. */
const zamanMs = (v: unknown) => (typeof v === 'object' && v !== null && 'ms' in v ? Number((v as { ms: number }).ms) : null)
const T = (ms: number) => ({ ms })

describe('moderasyonuCoz', () => {
  it('belge yoksa ya da boşsa hiçbir şey yok', () => {
    expect(moderasyonuCoz(undefined, zamanMs)).toEqual(bosModerasyon)
    expect(moderasyonuCoz({}, zamanMs)).toEqual(bosModerasyon)
  })

  it('uyarı metni ve tarihi birlikte okunur', () => {
    const m = moderasyonuCoz({ uyari: '  Kullanıcı adın uygunsuz.  ', uyari_tarihi: T(1000) }, zamanMs)
    expect(m.uyari).toEqual({ metin: 'Kullanıcı adın uygunsuz.', tarih: 1000 })
  })

  it('tarihsiz ya da metinsiz uyarı gösterilmez', () => {
    expect(moderasyonuCoz({ uyari: 'metin' }, zamanMs).uyari).toBeNull()
    expect(moderasyonuCoz({ uyari_tarihi: T(5) }, zamanMs).uyari).toBeNull()
    expect(moderasyonuCoz({ uyari: '   ', uyari_tarihi: T(5) }, zamanMs).uyari).toBeNull()
  })

  it('çok uzun uyarı yok sayılır (konsolda yanlış yapıştırma çökertmez)', () => {
    expect(moderasyonuCoz({ uyari: 'a'.repeat(1001), uyari_tarihi: T(5) }, zamanMs).uyari).toBeNull()
  })

  it('askı yalnız tam true ile; neden yalnız askıdayken', () => {
    expect(moderasyonuCoz({ askida: true, askida_nedeni: 'Sahte hesap' }, zamanMs)).toMatchObject({ askida: true, askidaNedeni: 'Sahte hesap' })
    expect(moderasyonuCoz({ askida: 'evet' }, zamanMs).askida).toBe(false)
    expect(moderasyonuCoz({ askida: 1 }, zamanMs).askida).toBe(false)
    expect(moderasyonuCoz({ askida: false, askida_nedeni: 'x' }, zamanMs).askidaNedeni).toBeNull()
    expect(moderasyonuCoz({ askida: true }, zamanMs).askidaNedeni).toBeNull()
  })

  it('ad değişimi tarihi zaman damgası olmalı', () => {
    expect(moderasyonuCoz({ ad_degistir_tarihi: T(42) }, zamanMs).adDegistirTarihi).toBe(42)
    expect(moderasyonuCoz({ ad_degistir_tarihi: true }, zamanMs).adDegistirTarihi).toBeNull()
  })
})

describe('uyariGosterilsinMi', () => {
  const m: ModerasyonDurumu = { ...bosModerasyon, uyari: { metin: 'x', tarih: 100 } }
  it('hiç görülmediyse gösterilir', () => expect(uyariGosterilsinMi(m, null)).toBe(true))
  it('aynı tarih bir daha gösterilmez', () => expect(uyariGosterilsinMi(m, 100)).toBe(false))
  it('daha yeni uyarı yeniden gösterilir', () => expect(uyariGosterilsinMi(m, 99)).toBe(true))
  it('daha eski görülmüş sayılan tarih yeni uyarıyı gizlemez, yenisi eskiyi gizler', () => {
    expect(uyariGosterilsinMi({ ...m, uyari: { metin: 'x', tarih: 50 } }, 100)).toBe(false)
  })
  it('uyarı yoksa gösterilmez', () => expect(uyariGosterilsinMi(bosModerasyon, null)).toBe(false))
})

describe('adDegistirmeZorunluMu / cevrimiciEngelliMi', () => {
  const istek: ModerasyonDurumu = { ...bosModerasyon, adDegistirTarihi: 1000 }

  it('profildeki son ad değişimi yönetici tarihinden önceyse zorunlu', () => {
    expect(adDegistirmeZorunluMu(istek, 999)).toBe(true)
    expect(adDegistirmeZorunluMu(istek, 1000)).toBe(false)
    expect(adDegistirmeZorunluMu(istek, 5000)).toBe(false)
  })

  it('istek yoksa ya da profil bilinmiyorsa zorunlu değil', () => {
    expect(adDegistirmeZorunluMu(bosModerasyon, 1)).toBe(false)
    expect(adDegistirmeZorunluMu(istek, null)).toBe(false)
  })

  it('askı ya da zorunlu ad değişimi çevrimiçiyi kapatır; yalnız uyarı kapatmaz', () => {
    expect(cevrimiciEngelliMi({ ...bosModerasyon, askida: true }, null)).toBe(true)
    expect(cevrimiciEngelliMi(istek, 10)).toBe(true)
    expect(cevrimiciEngelliMi(istek, 2000)).toBe(false)
    expect(cevrimiciEngelliMi({ ...bosModerasyon, uyari: { metin: 'x', tarih: 1 } }, null)).toBe(false)
    expect(cevrimiciEngelliMi(bosModerasyon, null)).toBe(false)
  })
})

describe('firestore.rules ile aynı adlar', () => {
  const kurallar = readFileSync('firestore.rules', 'utf8')

  it('belge yolu ve alan adları kural dosyasında geçer', () => {
    expect(kurallar).toContain(`/moderasyon/${MODERASYON_BELGESI}`)
    expect(kurallar).toContain(`match /kullanicilar/{uid}/${MODERASYON_KOLEKSIYONU}/{belge}`)
    for (const alan of ['askida', 'ad_degistir_tarihi', 'askida_nedeni', 'uyari', 'uyari_tarihi']) {
      expect(MODERASYON_ALANLARI).toContain(alan)
    }
    expect(kurallar).toContain(".get('askida', false)")
    expect(kurallar).toContain(".get('ad_degistir_tarihi', null)")
  })

  it('istemci yazma yolu kapalı: kural dosyası moderasyon belgesine yazma vermez', () => {
    const blok = kurallar.match(/match \/kullanicilar\/\{uid\}\/moderasyon\/\{belge\} \{[^}]*\}/)?.[0] ?? ''
    expect(blok).toContain('allow list, create, update, delete: if false;')
    expect(blok).toContain('allow get: if sahibi(uid)')
  })
})
