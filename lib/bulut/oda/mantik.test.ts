import { describe, expect, it } from 'vitest'
import type { OdaGorunumu, OdaSayaci } from '../arayuzler/oda'
import { ODA_KODU_UZUNLUGU, ODA_OMRU_MS } from '../sozlesme/oda-yollar'
import { odaBayatMi, odaKoduGecerliMi, odaKoduUret, sahipDevralmaliMi, sayacGecisi, sayacHesapla, uyeleriSirala } from './mantik'

const sayac = (o: Partial<OdaSayaci> = {}): OdaSayaci => ({
  durum: 'calisiyor',
  asama: 'calisma',
  toplamSn: 1500,
  kalanSn: 1500,
  baslangic: 1_000_000,
  turBaslangic: 1_000_000,
  surum: 1,
  ...o,
})

describe('sayacHesapla (sunucu saati)', () => {
  it('kayıt yoksa bekliyor', () => {
    expect(sayacHesapla(null, 5).durum).toBe('bekliyor')
  })

  it('çalışırken kalan, sunucu saatindeki geçen süreyle azalır', () => {
    const g = sayacHesapla(sayac(), 1_000_000 + 600_000)
    expect(g).toMatchObject({ durum: 'calisiyor', kalanSn: 900 })
  })

  it('süre dolunca bitti; eksiye düşmez', () => {
    expect(sayacHesapla(sayac(), 1_000_000 + 1_500_000).durum).toBe('bitti')
    expect(sayacHesapla(sayac(), 1_000_000 + 9_999_000)).toMatchObject({ durum: 'bitti', kalanSn: 0 })
  })

  it('duraklamışken zaman akmaz', () => {
    const g = sayacHesapla(sayac({ durum: 'duraklatildi', kalanSn: 700 }), 1_000_000 + 99_999_000)
    expect(g).toMatchObject({ durum: 'duraklatildi', kalanSn: 700 })
  })

  it('ofset tahmini biraz geride kalsa da (şimdi < başlangıç) süre uzamaz', () => {
    expect(sayacHesapla(sayac(), 999_000).kalanSn).toBe(1500)
  })
})

describe('sayacGecisi', () => {
  it('başlat: yeni tur, sürüm +1, tam süre', () => {
    const g = sayacGecisi(sayac({ surum: 4 }), { tur: 'baslat', asama: 'mola', toplamSn: 300 }, 0)
    expect(g).toEqual({ tamam: true, deger: { durum: 'calisiyor', asama: 'mola', toplamSn: 300, kalanSn: 300, surum: 5, yeniTur: true } })
  })

  it('süre sınır dışıysa reddeder', () => {
    expect(sayacGecisi(null, { tur: 'baslat', asama: 'calisma', toplamSn: 10 }, 0).tamam).toBe(false)
    expect(sayacGecisi(null, { tur: 'baslat', asama: 'calisma', toplamSn: 99_999 }, 0).tamam).toBe(false)
    expect(sayacGecisi(null, { tur: 'baslat', asama: 'calisma', toplamSn: 90.5 }, 0).tamam).toBe(false)
  })

  it('duraklat kalanı dondurur, devam aynı tur kalır', () => {
    const d = sayacGecisi(sayac(), { tur: 'duraklat' }, 1_000_000 + 500_000)
    expect(d.tamam && d.deger).toMatchObject({ durum: 'duraklatildi', kalanSn: 1000, surum: 1, yeniTur: false })
    const onceki = sayac({ durum: 'duraklatildi', kalanSn: 1000 })
    const dv = sayacGecisi(onceki, { tur: 'devam' }, 5_000_000)
    expect(dv.tamam && dv.deger).toMatchObject({ durum: 'calisiyor', kalanSn: 1000, surum: 1, yeniTur: false })
  })

  it('bitmiş ya da duraklamış sayaç yanlış geçişi reddeder', () => {
    expect(sayacGecisi(sayac(), { tur: 'duraklat' }, 1_000_000 + 2_000_000).tamam).toBe(false)
    expect(sayacGecisi(sayac(), { tur: 'devam' }, 1_000_100).tamam).toBe(false)
    expect(sayacGecisi(null, { tur: 'duraklat' }, 0).tamam).toBe(false)
  })
})

describe('sahip devri', () => {
  const oda = (sahip: string, uyeler: Array<[string, number]>): OdaGorunumu => ({
    kod: 'AAAAAAAAAA',
    sahip,
    olusturma: 0,
    izinli: [],
    uyeler: uyeler.map(([uid, katilma]) => ({ uid, kullaniciAdi: uid, durum: 'calisiyor' as const, katilma })),
    sayac: null,
    resimler: {},
    kopuklar: {},
    atilanlar: [],
  })

  it('sahip bağlıysa kimse devralmaz', () => {
    expect(sahipDevralmaliMi(oda('a', [['a', 1], ['b', 2]]), 'b')).toBe(false)
  })

  it('sahip bağlı değilse yalnız en eski üye devralır', () => {
    const o = oda('a', [['c', 3], ['b', 2]])
    expect(sahipDevralmaliMi(o, 'b')).toBe(true)
    expect(sahipDevralmaliMi(o, 'c')).toBe(false)
  })

  it('katılma eşitse uid sırası belirler; kimse yoksa devir yok', () => {
    expect(uyeleriSirala(oda('x', [['b', 1], ['a', 1]]).uyeler).map((u) => u.uid)).toEqual(['a', 'b'])
    expect(sahipDevralmaliMi(oda('a', []), 'b')).toBe(false)
  })
})

describe('bayat oda ve kod', () => {
  it('oda ömrü dolunca bayat', () => {
    expect(odaBayatMi(0, ODA_OMRU_MS - 1)).toBe(false)
    expect(odaBayatMi(0, ODA_OMRU_MS)).toBe(true)
  })

  it('kod uzunluk ve alfabe denetimi', () => {
    const kod = odaKoduUret()
    expect(kod).toHaveLength(ODA_KODU_UZUNLUGU)
    expect(odaKoduGecerliMi(kod)).toBe(true)
    expect(odaKoduGecerliMi('AAAA')).toBe(false)
    expect(odaKoduGecerliMi('0000000000')).toBe(false)
  })
})
