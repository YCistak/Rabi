import { sadelestir } from './dersler'
import type { GunlukKayit, SoruKaydi } from './types'

/**
 * Yeni soru girişlerini günün mevcut satırlarına ekler; aynı ders varsa
 * sayıları üstüne toplar. Hem "Soru ekle" hem "Rabi'ye anlat" kaydı aynı
 * birleştirme kuralını kullanır; ana sayfadaki sohbet de buradan geçer.
 */
export function soruGirisleriniBirlestir(
  mevcut: SoruKaydi[],
  eklenenler: readonly SoruKaydi[],
): SoruKaydi[] {
  let sonuc = mevcut
  for (const giris of eklenenler) {
    const i = sonuc.findIndex((s) => sadelestir(s.ders) === sadelestir(giris.ders))
    if (i === -1) {
      sonuc = [
        ...sonuc,
        { ders: giris.ders, toplam: giris.toplam, dogru: giris.dogru, yanlis: giris.yanlis },
      ]
    } else {
      sonuc = sonuc.map((s, j) =>
        j === i
          ? {
              ...s,
              toplam: s.toplam + giris.toplam,
              dogru: s.dogru + giris.dogru,
              yanlis: s.yanlis + giris.yanlis,
            }
          : s,
      )
    }
  }
  return sonuc
}

/** Girişleri verilen günün kaydına ekler; gün yoksa açar. Kayıtlar tarihe göre sıralı kalır. */
export function guneSoruEkle(
  kayitlar: readonly GunlukKayit[],
  tarih: string,
  eklenenler: readonly SoruKaydi[],
): GunlukKayit[] {
  const mevcut = kayitlar.find((k) => k.tarih === tarih)?.kayitlar ?? []
  return [
    ...kayitlar.filter((k) => k.tarih !== tarih),
    { tarih, kayitlar: soruGirisleriniBirlestir(mevcut, eklenenler) },
  ].sort((a, b) => a.tarih.localeCompare(b.tarih))
}
