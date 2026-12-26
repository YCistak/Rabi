import { describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR, paylasilanDepoyuGuncelle } from '../depo'
import { testleriCoz, testSonucunuKaydet } from './testler'
import type { SoruBankasiTestleri } from './tip'

const eski = { sure: 120, dogru: 7, yanlis: 3, bos: 2, tarih: '2026-12-25T10:00:00.000Z' }
const yeni = { sure: 180, dogru: 10, yanlis: 2, bos: 0, tarih: '2026-12-26T10:00:00.000Z' }

describe('testi bitirirken kalıcı sonuç kaydı', () => {
  it('yazım başarısızsa eski sonuç ve yarım oturum durur; yeniden deneyince sonuç önce yazılır', () => {
    const oturum = JSON.stringify({ 'konu#1': { secimler: { 0: 1 }, sureler: [120000] } })
    const bellek = new Map<string, string>([
      [ANAHTARLAR.soruBankasiTestleri, JSON.stringify({ konu: { '1': eski, '2': eski } })],
      [ANAHTARLAR.soruBankasiOturumlari, oturum],
    ])
    let yazimEngelli = true
    const cizimleriSil = vi.fn()
    const tamamla = vi.fn(() => {
      expect(JSON.parse(bellek.get(ANAHTARLAR.soruBankasiTestleri)!)).toEqual({ konu: { '1': yeni, '2': eski } })
      bellek.delete(ANAHTARLAR.soruBankasiOturumlari)
      cizimleriSil()
    })
    vi.stubGlobal('localStorage', {
      getItem: (anahtar: string) => bellek.get(anahtar) ?? null,
      setItem: (anahtar: string, deger: string) => {
        if (yazimEngelli) throw new Error('QuotaExceededError')
        bellek.set(anahtar, deger)
      },
    })
    const yaz = (guncelle: (onceki: SoruBankasiTestleri) => SoruBankasiTestleri) =>
      paylasilanDepoyuGuncelle<SoruBankasiTestleri>(ANAHTARLAR.soruBankasiTestleri, {}, (ham) => guncelle(testleriCoz(ham))).degisti
    const bitir = () => testSonucunuKaydet(yaz, 'konu', 0, yeni, tamamla)
    try {
      expect(bitir()).toBe(false)
      expect(JSON.parse(bellek.get(ANAHTARLAR.soruBankasiTestleri)!)).toEqual({ konu: { '1': eski, '2': eski } })
      expect(bellek.get(ANAHTARLAR.soruBankasiOturumlari)).toBe(oturum)
      expect(tamamla).not.toHaveBeenCalled()
      expect(cizimleriSil).not.toHaveBeenCalled()

      yazimEngelli = false
      expect(bitir()).toBe(true)
      expect(tamamla).toHaveBeenCalledTimes(1)
      expect(bellek.has(ANAHTARLAR.soruBankasiOturumlari)).toBe(false)
      expect(cizimleriSil).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('okunamayan bir sonuç kaydı üzerine yazılmaz ve oturum kapatılmaz', () => {
    const setItem = vi.fn()
    const tamamla = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => '{bozuk', setItem })
    const yaz = (guncelle: (onceki: SoruBankasiTestleri) => SoruBankasiTestleri) =>
      paylasilanDepoyuGuncelle<SoruBankasiTestleri>(ANAHTARLAR.soruBankasiTestleri, {}, (ham) => guncelle(testleriCoz(ham))).degisti
    try {
      expect(testSonucunuKaydet(yaz, 'konu', 0, yeni, tamamla)).toBe(false)
      expect(setItem).not.toHaveBeenCalled()
      expect(tamamla).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
