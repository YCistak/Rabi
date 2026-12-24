import { describe, expect, it } from 'vitest'
import { kaynaklaSuz, mevcutSoruResimleri, soruDenemesi, soruResimAnahtarlari, soruResimleriniBelirle, soruSilmeSonrasiResimler } from './yanlis-soru-kaynak'
import type { YanlisSoru } from './types'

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

describe('yanlış soru silme', () => {
  it('kalıcı yazım başarısızsa fotoğraf silinmesine izin vermez', () => {
    let yazilmakIstenen: YanlisSoru[] | undefined
    const silinecek = soruSilmeSonrasiResimler(soru.id, (guncelle) => {
      yazilmakIstenen = guncelle([ikiFotograf])
      return false
    })
    expect(yazilmakIstenen).toEqual([])
    expect(silinecek).toBeNull()
  })

  it('yalnız başarılı yazımdan sonra başka kartın kullanmadığı fotoğraf ve çizimi verir', () => {
    const baska = { ...soru, id: 's2' }
    const silinecek = soruSilmeSonrasiResimler(soru.id, (guncelle) => {
      expect(guncelle([ikiFotograf, baska])).toEqual([baska])
      return true
    })
    expect(silinecek).toEqual(['cozum', 'cozum-cizim'])
  })
})
