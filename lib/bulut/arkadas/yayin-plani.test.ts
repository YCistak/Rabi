import { describe, expect, it } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { DEGISIM_GECIKMESI, OZET_ANAHTARLARI, YAYIN_ARALIGI, ozeteGirerMi, yenidenDenemeGecikmesi } from './yayin-plani'

describe('özet yayın planı', () => {
  it('özete giren kayıtlar (Soru Bankası sayacı dahil) yayın planlar', () => {
    expect(ozeteGirerMi(ANAHTARLAR.soruSayaci)).toBe(true)
    expect(ozeteGirerMi(ANAHTARLAR.gunlukKayitlar)).toBe(true)
    expect(ozeteGirerMi(ANAHTARLAR.ayarlar)).toBe(true) // profil resmi ayarlarda
    expect(ozeteGirerMi(ANAHTARLAR.soruBankasi)).toBe(false) // sayaç üzerinden girer
    expect(OZET_ANAHTARLARI.size).toBe(9)
  })

  it('değişimden sonra yarım dakika içinde, yedek aralık 15 dk altında', () => {
    expect(DEGISIM_GECIKMESI).toBeLessThanOrEqual(30_000)
    expect(YAYIN_ARALIGI).toBeLessThan(15 * 60_000)
  })

  it('yeniden deneme en az 1 sn, kalan süreden sonra', () => {
    expect(yenidenDenemeGecikmesi(0)).toBe(1_000)
    expect(yenidenDenemeGecikmesi(30_000)).toBe(30_500)
  })
})
