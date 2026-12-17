import { describe, expect, it } from 'vitest'
import { programBul, tumKonular } from './index'
import { kaldiginKonu } from './kaldigin-konu'

const VARSAYILAN = { ders: 'matematik', sinif: 9 } as const
const fizik = tumKonular(programBul('fizik', 10)!)
const matematik = tumKonular(programBul('matematik', 9)!)
const tam = (k: (typeof fizik)[number], tarih: string) => ({
  bitti: true,
  okunan: k.kartlar.length,
  dogru: k.sorular.length,
  tarih,
})

describe('kaldiginKonu', () => {
  it('kayıt yokken seçili programın ilk konusu', () => {
    const s = kaldiginKonu({}, [], VARSAYILAN)
    expect(s?.konu.id).toBe(matematik[0].id)
    expect(s).toMatchObject({ tur: 'kart', okunan: 0, sinif: 9 })
  })

  it('yarım kalan deste, kendi dersi ve sınıfıyla', () => {
    const s = kaldiginKonu(
      { [fizik[0].id]: { bitti: false, okunan: 3, tarih: '2026-12-17' } },
      [{ konuId: fizik[0].id, tarih: '2026-12-17', saniye: 40 }],
      VARSAYILAN,
    )
    expect(s).toMatchObject({ ders: 'fizik', sinif: 10, tur: 'kart', okunan: 3 })
  })

  it('kartlar bitti, sorular geçilmediyse sorular', () => {
    const k = fizik.find((x) => x.sorular.length > 0)!
    const s = kaldiginKonu({ [k.id]: { bitti: true, okunan: 9, tarih: '2026-12-17' } }, [], VARSAYILAN)
    expect(s?.konu.id).toBe(k.id)
    expect(s?.tur).toBe('soru')
  })

  it('tamamlanan konudan sonra sıradaki konu', () => {
    const s = kaldiginKonu({ [fizik[0].id]: tam(fizik[0], '2026-12-17') }, [], VARSAYILAN)
    expect(s?.konu.id).toBe(fizik[1].id)
  })

  it('aynı gün birden çok konuda son seans, daha yeni günde ilerleme kazanır', () => {
    const kayit = {
      [fizik[0].id]: { bitti: false, okunan: 2, tarih: '2026-12-17' },
      [matematik[0].id]: { bitti: false, okunan: 2, tarih: '2026-12-17' },
    }
    const seans = (k: (typeof fizik)[number], tarih: string) => ({ konuId: k.id, tarih, saniye: 9 })
    expect(
      kaldiginKonu(kayit, [seans(matematik[0], '2026-12-17'), seans(fizik[0], '2026-12-17')], VARSAYILAN)?.ders,
    ).toBe('fizik')
    expect(kaldiginKonu(kayit, [seans(fizik[0], '2026-12-01')], VARSAYILAN)?.konu.id).not.toBeUndefined()
  })

  it('program bittiyse varsayılana, o da bittiyse hiçe düşer', () => {
    const hepsi = Object.fromEntries(fizik.map((k) => [k.id, tam(k, '2026-12-17')]))
    expect(kaldiginKonu(hepsi, [], VARSAYILAN)?.ders).toBe('matematik')
    expect(kaldiginKonu(hepsi, [], { ders: 'fizik', sinif: 10 })).toBeNull()
  })

  it('silinmiş konu kimliği ve yalnız kilidi açılmış kayıt sayılmaz', () => {
    const s = kaldiginKonu(
      { [fizik[4].id]: { bitti: false, acildi: true, tarih: '2026-12-17' } },
      [{ konuId: 'artik-yok', tarih: '2026-12-17', saniye: 5 }],
      VARSAYILAN,
    )
    expect(s?.ders).toBe('matematik')
  })
})
