import { describe, expect, it } from 'vitest'
import { kaynaklaSuz, mevcutSoruResimleri, soruDenemesi, soruResimAnahtarlari, soruResimleriniBelirle } from './yanlis-soru-kaynak'
import type { YanlisSoru, Yedek } from './types'
import { yedekResimleriniAyir } from './yedek-icerigi'

const deneme = { id: 'd1', ad: 'TYT 1', tarih: '2026-12-17' }
const soru: YanlisSoru = { id: 's1', ders: 'Matematik', tarih: '2026-12-17', cozuldu: false, resimId: 'soru' }
const ikiFotograf = { ...soru, cozumResimId: 'cozum', deneme }

describe('yanlış soru fotoğrafları', () => {
  it('tek başına soru ya da çözüm ve aynı kayıtta iki fotoğrafı kabul eder', () => {
    expect(soruResimleriniBelirle()).toBeNull()
    expect(soruResimleriniBelirle('soru')).toEqual({ resimId: 'soru' })
    expect(soruResimleriniBelirle(undefined, 'cozum')).toEqual({ resimId: 'cozum', yalnizCozum: true })
    expect(soruResimleriniBelirle('soru', 'cozum')).toEqual({ resimId: 'soru', cozumResimId: 'cozum' })
  })

  it('yedekleme, silme ve öksüz temizliği için iki fotoğrafın çizimlerini de listeler', () => {
    expect(soruResimAnahtarlari(ikiFotograf)).toEqual(['soru', 'soru-cizim', 'cozum', 'cozum-cizim'])
  })

  it('bir fotoğraf eksikse kartın kalan fotoğrafını doğru etiketle korur', () => {
    expect(mevcutSoruResimleri(ikiFotograf, (id) => id === 'soru')).toEqual({ resimId: 'soru' })
    expect(mevcutSoruResimleri(ikiFotograf, (id) => id === 'cozum')).toEqual({ resimId: 'cozum', yalnizCozum: true })
    expect(mevcutSoruResimleri(ikiFotograf, () => false)).toBeNull()
  })

  it('yerel yedekten iki fotoğrafı, çizimleri ve deneme bağlantısını taşır', () => {
    const yedek = {
      yanlisSorular: [ikiFotograf],
      resimler: { soru: 'S', cozum: 'Ç', 'soru-cizim': 'SC', 'cozum-cizim': 'ÇC' },
    } as Yedek
    const tasinan = yedekResimleriniAyir(yedek, 'yeni')
    expect(tasinan.yanlisSorular).toEqual([{ ...ikiFotograf, resimId: 'yeni-0', cozumResimId: 'yeni-1' }])
    expect(tasinan.resimler).toEqual({ 'yeni-0': 'S', 'yeni-1': 'Ç', 'yeni-0-cizim': 'SC', 'yeni-1-cizim': 'ÇC' })
  })
})

describe('yanlış soru kaynakları', () => {
  it('eski kayıtları derslere, deneme kimliği olanları denemelere ayırır', () => {
    const sorular = [soru, ikiFotograf]
    expect(kaynaklaSuz(sorular, 'ders')).toEqual([soru])
    expect(kaynaklaSuz(sorular, 'deneme')).toEqual([ikiFotograf])
    expect(kaynaklaSuz(sorular, 'hepsi')).toEqual(sorular)
  })

  it('aynı adlı sınavları kimliğe göre ayırır ve silinen denemenin adını saklar', () => {
    const baska = { ...deneme, id: 'd2' }
    const yeni = { ...deneme, ad: 'TYT Aralık' }
    expect(soruDenemesi(ikiFotograf, [baska, yeni])).toEqual(yeni)
    expect(soruDenemesi(ikiFotograf, [baska])).toEqual(deneme)
    expect(soruDenemesi(soru, [deneme])).toBeUndefined()
  })
})
