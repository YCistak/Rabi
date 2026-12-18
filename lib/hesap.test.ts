import { describe, expect, it } from 'vitest'
import {
  dersYilininKayitlari,
  devamsizlikOzeti,
  denemeOzeti,
  dersToplamlari,
  gunOzeti,
  hedefSerisi,
  ilerlemisSinif,
  sinifYiliGuncelle,
  MEZUN,
  mezunMu,
  net,
  obpBildirilen,
  elleObpKilitliMi,
  obpSonucu,
  yilNotuSonrasiElleObp,
  obpTahmini,
  okunanSiniflarinNotlari,
  osymNetleri,
  sinifAdi,
  NOT_EN_COK,
  sayiSuz,
} from './hesap'
import { HAZIR_SABLONLAR } from './sablonlar'
import type { Deneme, Devamsizlik, GunlukKayit } from './types'

const tyt = HAZIR_SABLONLAR.find((s) => s.id === 'tyt')!

describe('net', () => {
  it('dört yanlış bir doğruyu götürür', () => {
    expect(net(20, 4)).toBe(19)
    expect(net(30, 10)).toBe(27.5)
  })

  it('yanlış katsayısı 0 ise yanlış net düşürmez', () => {
    expect(net(20, 8, 0)).toBe(20)
  })

  it('kayan nokta artığı bırakmaz', () => {
    expect(net(10, 3)).toBe(9.25)
  })
})

describe('denemeOzeti', () => {
  it('boş sayısını soru sayısından hesaplar', () => {
    const deneme: Deneme = {
      id: 'd1',
      sablonId: 'tyt',
      ad: 'TYT 1',
      tarih: '2026-08-16',
      sonuclar: [
        { dersId: 'turkce', dogru: 30, yanlis: 4 },
        { dersId: 'matematik', dogru: 20, yanlis: 8 },
      ],
    }
    const ozet = denemeOzeti(deneme, tyt)

    expect(ozet.toplamSoru).toBe(120)
    expect(ozet.toplamDogru).toBe(50)
    expect(ozet.toplamYanlis).toBe(12)
    expect(ozet.toplamBos).toBe(58)
    // Türkçe 29, Matematik 18 → 47
    expect(ozet.toplamNet).toBe(47)
  })
})

describe('osymNetleri', () => {
  it('aynı ÖSYM testine bağlı dersleri toplar', () => {
    const deneme: Deneme = {
      id: 'd2',
      sablonId: 'tyt',
      ad: 'TYT 2',
      tarih: '2026-08-16',
      sonuclar: [
        { dersId: 'tarih', dogru: 4, yanlis: 0 },
        { dersId: 'cografya', dogru: 3, yanlis: 4 },
        { dersId: 'felsefe', dogru: 5, yanlis: 0 },
        { dersId: 'din', dogru: 5, yanlis: 0 },
      ],
    }
    // 4 + 2 + 5 + 5 = 16
    expect(osymNetleri(deneme, tyt)['tyt-sosyal']).toBe(16)
  })
})

describe('toplu grup girişi', () => {
  const aytSay = HAZIR_SABLONLAR.find((s) => s.id === 'ayt-say')!
  const tytToplu: Deneme = {
    id: 't1',
    sablonId: 'tyt',
    ad: 'TYT toplu',
    tarih: '2026-08-16',
    sonuclar: [
      { dersId: 'turkce', dogru: 30, yanlis: 4 },
      { dersId: 'fizik', dogru: 5, yanlis: 0 },
    ],
    toplu: [{ grup: 'sosyal', dogru: 16, yanlis: 4 }],
  }

  it('toplu TYT sosyal neti test netine aynen girer', () => {
    expect(osymNetleri(tytToplu, tyt)['tyt-sosyal']).toBe(15)
    expect(osymNetleri(tytToplu, tyt)['tyt-fen']).toBe(5)
  })

  it('toplamlar topluyu sayar, ders netine yazılmaz', () => {
    const ozet = denemeOzeti(tytToplu, tyt)
    // Türkçe 29 + Fizik 5 + Sosyal 15
    expect(ozet.toplamNet).toBe(49)
    expect(ozet.toplamDogru).toBe(51)
    expect(ozet.toplamYanlis).toBe(8)
    expect(ozet.toplamBos).toBe(120 - 51 - 8)
    expect(ozet.topluNetleri).toEqual({ sosyal: 15 })
    expect(ozet.dersNetleri.tarih).toBeUndefined()
    expect(ozet.dersNetleri.din).toBeUndefined()
    expect(ozet.dersNetleri.kimya).toBe(0)
  })

  it('AYT fen neti testlere soru sayısına orantılı dağılır', () => {
    const deneme: Deneme = {
      id: 'a1',
      sablonId: 'ayt-say',
      ad: 'AYT',
      tarih: '2026-08-16',
      sonuclar: [{ dersId: 'matematik', dogru: 30, yanlis: 0 }],
      toplu: [{ grup: 'fen', dogru: 20, yanlis: 0 }],
    }
    const netler = osymNetleri(deneme, aytSay)
    expect(netler['ayt-mat']).toBe(30)
    expect(netler['ayt-fizik']).toBe(7)
    expect(netler['ayt-kimya']).toBe(6.5)
    expect(netler['ayt-biyoloji']).toBe(6.5)
    expect(denemeOzeti(deneme, aytSay).toplamNet).toBe(50)
  })

  it('alanı olmayan eski kayıt aynı sonucu verir', () => {
    const eski: Deneme = {
      id: 'e1',
      sablonId: 'tyt',
      ad: 'Eski',
      tarih: '2026-08-16',
      sonuclar: [
        { dersId: 'turkce', dogru: 30, yanlis: 4 },
        { dersId: 'tarih', dogru: 4, yanlis: 1 },
      ],
    }
    const ozet = denemeOzeti(eski, tyt)
    expect(ozet.toplamNet).toBe(32.75)
    expect(ozet.topluNetleri).toEqual({})
    expect(ozet.dersNetleri.tarih).toBe(3.75)
    expect(osymNetleri(eski, tyt)).toEqual({
      'tyt-turkce': 29,
      'tyt-sosyal': 3.75,
      'tyt-mat': 0,
      'tyt-fen': 0,
    })
  })

  it('soru sayısını aşan toplu satır hesaba girmez', () => {
    const bozuk: Deneme = { ...tytToplu, toplu: [{ grup: 'sosyal', dogru: 18, yanlis: 5 }] }
    expect(denemeOzeti(bozuk, tyt).topluNetleri).toEqual({})
  })
})

describe('obpTahmini', () => {
  const yil = (sinif: number, ortalama: number) => ({
    id: String(sinif),
    sinif,
    ortalama,
  })

  it('diploma notunu beşle çarpar', () => {
    const sonuc = obpTahmini([yil(9, 90), yil(10, 90), yil(11, 90), yil(12, 90)])
    expect(sonuc?.diplomaNotu).toBe(90)
    expect(sonuc?.obp).toBe(450)
    expect(sonuc?.tamMi).toBe(true)
  })

  it('eksik yılda tamMi false döner', () => {
    const sonuc = obpTahmini([yil(9, 95), yil(10, 85)])
    expect(sonuc?.diplomaNotu).toBe(90)
    expect(sonuc?.tamMi).toBe(false)
    expect(sonuc?.girilenYil).toBe(2)
  })

  it('OBP alt sınırı 250', () => {
    expect(obpTahmini([yil(9, 40)])?.obp).toBe(250)
  })

  it('OBP üst sınırı 500', () => {
    expect(obpTahmini([yil(9, 100), yil(10, 100)])?.obp).toBe(500)
  })

  it('sayı olmayan ortalamalar atlanır', () => {
    const sonuc = obpTahmini([yil(9, 90), { id: 'x', sinif: 10, ortalama: NaN }])
    expect(sonuc?.diplomaNotu).toBe(90)
    expect(sonuc?.girilenYil).toBe(1)
  })

  it('veri yoksa null döner', () => {
    expect(obpTahmini([])).toBeNull()
  })
})

describe('gunOzeti', () => {
  it('boş sayısını toplamdan hesaplar', () => {
    const kayit: GunlukKayit = {
      tarih: '2026-08-16',
      kayitlar: [
        { ders: 'Matematik', toplam: 40, dogru: 30, yanlis: 6 },
        { ders: 'Fizik', toplam: 20, dogru: 15, yanlis: 4 },
      ],
    }
    const ozet = gunOzeti(kayit)
    expect(ozet.toplam).toBe(60)
    expect(ozet.bos).toBe(5)
    expect(ozet.net).toBe(42.5)
  })

  it('doğru+yanlış toplamı aşarsa boş negatife düşmez', () => {
    const kayit: GunlukKayit = {
      tarih: '2026-08-16',
      kayitlar: [{ ders: 'Matematik', toplam: 10, dogru: 8, yanlis: 5 }],
    }
    expect(gunOzeti(kayit).bos).toBe(0)
  })
})

describe('hedefSerisi', () => {
  const gun = (tarih: string, toplam: number): GunlukKayit => ({
    tarih,
    kayitlar: [{ ders: 'Matematik', toplam, dogru: toplam, yanlis: 0 }],
  })

  it('üst üste tutturulan günleri sayar', () => {
    const kayitlar = [gun('2026-08-14', 250), gun('2026-08-15', 300), gun('2026-08-16', 200)]
    expect(hedefSerisi(kayitlar, 200, '2026-08-16')).toBe(3)
  })

  it('bugün henüz tutturulmadıysa seriyi kırmaz', () => {
    const kayitlar = [gun('2026-08-14', 250), gun('2026-08-15', 300), gun('2026-08-16', 50)]
    expect(hedefSerisi(kayitlar, 200, '2026-08-16')).toBe(2)
  })

  it('araya boş gün girerse seri kopar', () => {
    const kayitlar = [gun('2026-08-13', 250), gun('2026-08-15', 300), gun('2026-08-16', 250)]
    expect(hedefSerisi(kayitlar, 200, '2026-08-16')).toBe(2)
  })
})

describe('devamsizlikOzeti', () => {
  const kayit = (tur: Devamsizlik['tur'], yarimGun = false): Devamsizlik => ({
    id: Math.random().toString(),
    tarih: '2026-08-16',
    tur,
    yarimGun,
  })

  it('yarım günü 0,5 sayar', () => {
    const ozet = devamsizlikOzeti([kayit('ozursuz'), kayit('ozursuz', true), kayit('ozurlu', true)])
    expect(ozet.ozursuz).toBe(1.5)
    expect(ozet.ozursuzKalan).toBe(8.5)
    expect(ozet.ozurlu).toBe(0.5)
    // Özürlü sınırı = 30 - 1,5 özürsüz = 28,5; kalan 28.
    expect(ozet.ozurluSinir).toBe(28.5)
    expect(ozet.ozurluKalan).toBe(28)
    expect(ozet.toplamKalan).toBe(28)
  })

  it('özürsüz 10 günü geçince asildi true olur', () => {
    const sinirda = devamsizlikOzeti(Array.from({ length: 10 }, () => kayit('ozursuz')))
    expect(sinirda.asildi).toBe(false)
    expect(sinirda.ozursuzKalan).toBe(0)
    const ozet = devamsizlikOzeti(
      Array.from({ length: 10 }, () => kayit('ozursuz')).concat(kayit('ozursuz', true)),
    )
    expect(ozet.asildi).toBe(true)
    expect(ozet.ozursuzKalan).toBe(-0.5)
    expect(ozet.uyari).toBe(false)
  })

  it('toplam 30 günü geçince asildi true olur', () => {
    const sinirda = devamsizlikOzeti(Array.from({ length: 30 }, () => kayit('ozurlu')))
    expect(sinirda.asildi).toBe(false)
    expect(sinirda.toplamKalan).toBe(0)
    expect(sinirda.ozurluKalan).toBe(0)
    const ozet = devamsizlikOzeti([
      ...Array.from({ length: 25 }, () => kayit('ozurlu')),
      ...Array.from({ length: 5 }, () => kayit('ozursuz')),
      kayit('ozurlu', true),
    ])
    expect(ozet.asildi).toBe(true)
    expect(ozet.toplamKalan).toBe(-0.5)
    expect(ozet.ozurluKalan).toBe(-0.5)
  })

  it('özürsüz kullanıldıkça özürlü sınırı düşer', () => {
    expect(devamsizlikOzeti([]).ozurluSinir).toBe(30)
    const ozet = devamsizlikOzeti([
      ...Array.from({ length: 4 }, () => kayit('ozursuz')),
      kayit('ozursuz', true),
      ...Array.from({ length: 6 }, () => kayit('ozurlu')),
    ])
    expect(ozet.ozurluSinir).toBe(25.5)
    expect(ozet.ozurluKalan).toBe(19.5)
    expect(ozet.asildi).toBe(false)
  })

  it('sınıra yaklaşınca uyarı verir', () => {
    // Özürsüz: 10 günün %70i = 7.
    const ozursuz = devamsizlikOzeti(Array.from({ length: 7 }, () => kayit('ozursuz')))
    expect(ozursuz.uyari).toBe(true)
    expect(ozursuz.asildi).toBe(false)
    expect(devamsizlikOzeti(Array.from({ length: 6 }, () => kayit('ozursuz'))).uyari).toBe(false)
    // Toplam: 30 günün %70i = 21.
    const ozurlu = devamsizlikOzeti(Array.from({ length: 21 }, () => kayit('ozurlu')))
    expect(ozurlu.uyari).toBe(true)
    expect(devamsizlikOzeti(Array.from({ length: 20 }, () => kayit('ozurlu'))).uyari).toBe(false)
  })

  it('kayıt yoksa uyarı vermez', () => {
    const ozet = devamsizlikOzeti([])
    expect(ozet.uyari).toBe(false)
    expect(ozet.ozursuzKalan).toBe(10)
    expect(ozet.ozurluKalan).toBe(30)
    expect(ozet.toplamKalan).toBe(30)
  })
})

describe('dersYilininKayitlari', () => {
  it('yalnızca verilen ders yılının kayıtlarını bırakır', () => {
    const k = (tarih: string): Devamsizlik => ({
      id: tarih,
      tarih,
      tur: 'ozursuz',
      yarimGun: false,
    })
    // 2025-2026 ders yılı eylülde başlıyor, ağustosta bitiyor.
    const kayitlar = [k('2025-05-10'), k('2025-09-15'), k('2026-03-01'), k('2026-09-02')]
    expect(dersYilininKayitlari(kayitlar, 2025).map((x) => x.tarih)).toEqual([
      '2025-09-15',
      '2026-03-01',
    ])
  })
})

describe('mezun', () => {
  it('yalnızca mezun değeri mezun sayılıyor', () => {
    expect(mezunMu(12)).toBe(false)
    expect(mezunMu(MEZUN)).toBe(true)
  })

  it('seçenek adı sınıflarda numara, mezunda yazı', () => {
    expect(sinifAdi(9)).toBe('9. sınıf')
    expect(sinifAdi(MEZUN)).toBe('Mezun')
  })

  /** Asıl tuzak: 12'ye kırpan eski kural mezunu her eylül son sınıfa düşürürdü. */
  it('mezun yıl geçse de mezun kalıyor', () => {
    expect(ilerlemisSinif(MEZUN, 2024, 2027)).toBe(MEZUN)
  })

  it('okuyan öğrenci 12’de duruyor', () => {
    expect(ilerlemisSinif(11, 2025, 2026)).toBe(12)
    expect(ilerlemisSinif(12, 2025, 2030)).toBe(12)
  })
})

describe('elle girilen OBP', () => {
  const yil = (sinif: number, ortalama: number) => ({
    id: String(sinif),
    sinif,
    ortalama,
  })

  it('girilen puan olduğu gibi geçerli, diploma notu geri türetiliyor', () => {
    const sonuc = obpBildirilen(412.5)
    expect(sonuc.obp).toBe(412.5)
    expect(sonuc.diplomaNotu).toBe(82.5)
    expect(sonuc.tamMi).toBe(true)
  })

  it('aralık dışı puanlar 250–500’e kırpılıyor', () => {
    expect(obpBildirilen(100).obp).toBe(250)
    expect(obpBildirilen(900).obp).toBe(500)
  })

  it('elle girilen puan yıl notlarının önüne geçiyor', () => {
    const yillar = [yil(9, 60), yil(10, 60), yil(11, 60), yil(12, 60)]
    expect(obpSonucu(yillar, null)?.obp).toBe(300)
    expect(obpSonucu(yillar, 480)?.obp).toBe(480)
  })

  it('elle giriş silinince yıl notlarına dönülüyor', () => {
    expect(obpSonucu([yil(9, 80)], null)?.obp).toBe(400)
    expect(obpSonucu([], null)).toBeNull()
  })
})

describe('doğrudan OBP kilidi (mezun)', () => {
  const yil = (sinif: number, ortalama: number) => ({
    id: String(sinif),
    sinif,
    ortalama,
  })

  it('hiç yıl sonu notu yokken açık', () => {
    expect(elleObpKilitliMi([], null)).toBe(false)
  })

  it('tek bir not bile girilince kilitleniyor', () => {
    expect(elleObpKilitliMi([yil(9, 80)], null)).toBe(true)
  })

  it('tüm notlar silinince kilit açılıyor', () => {
    const notlar = [yil(9, 80), yil(10, 85)]
    expect(elleObpKilitliMi(notlar, null)).toBe(true)
    expect(elleObpKilitliMi([], null)).toBe(false)
  })

  it('eski kayıtta elle sayı doluysa kilitlenmiyor (temizlenebilsin)', () => {
    expect(elleObpKilitliMi([yil(9, 80)], 450)).toBe(false)
  })

  it('not girilince elle OBP temizleniyor, geçersiz notta kalıyor', () => {
    expect(yilNotuSonrasiElleObp(450, 80)).toBeNull()
    expect(yilNotuSonrasiElleObp(450, null)).toBe(450)
    expect(yilNotuSonrasiElleObp(450, Number.NaN)).toBe(450)
    expect(yilNotuSonrasiElleObp(null, 80)).toBeNull()
  })
})

describe('okul yılı geçişi', () => {
  it('ağustostan eylüle yalnızca bir kez sınıf yükseltir', () => {
    const agustos = sinifYiliGuncelle(9, 2025, new Date(2026, 7, 31, 23, 59))
    expect(agustos).toEqual({ buYilSinif: 9, sinifYili: 2025 })
    const eylul = sinifYiliGuncelle(agustos.buYilSinif, agustos.sinifYili, new Date(2026, 8, 1))
    expect(eylul).toEqual({ buYilSinif: 10, sinifYili: 2026 })
    expect(sinifYiliGuncelle(eylul.buYilSinif, eylul.sinifYili, new Date(2026, 8, 2))).toEqual(eylul)
  })

  it('geriye alınan ve geri düzeltilen cihaz tarihi sınıfı yeniden ilerletmez', () => {
    const eskiTarih = sinifYiliGuncelle(10, 2026, new Date(2025, 9, 1))
    expect(eskiTarih).toEqual({ buYilSinif: 10, sinifYili: 2026 })
    expect(sinifYiliGuncelle(eskiTarih.buYilSinif, eskiTarih.sinifYili, new Date(2026, 9, 1))).toEqual(eskiTarih)
  })
})

it('gizlenen üst sınıf notunu OBP hesabına katmaz ama kaydı korur', () => {
  const yillar = [90, 90, 90, 50].map((ortalama, i) => ({ id: String(i), sinif: i + 9, ortalama }))
  expect(obpTahmini(okunanSiniflarinNotlari(yillar, 11))).toMatchObject({ obp: 450, girilenYil: 3, tamMi: false })
  expect(obpTahmini(okunanSiniflarinNotlari(yillar, 12))).toMatchObject({ obp: 400, girilenYil: 4, tamMi: true })
  expect(obpTahmini(okunanSiniflarinNotlari(yillar, MEZUN))?.obp).toBe(400)
  expect(yillar).toHaveLength(4)
})

describe('sayiSuz', () => {
  it('0–100 arasını ve yarım yazımı kabul eder', () => {
    for (const m of ['', '0', '100', '82,', '82,5', '99.75', '100,00']) {
      expect(sayiSuz(m, NOT_EN_COK)).toBe(m)
    }
  })

  it('100 üstünü yok sayar', () => {
    for (const m of ['101', '105', '100,01', '1000', '999,,']) {
      expect(sayiSuz(m, NOT_EN_COK)).toBeNull()
    }
  })

  it('eksiyi yok sayar, artıya çevirmez', () => {
    for (const m of ['-', '-5', '85-', '−85']) {
      expect(sayiSuz(m, NOT_EN_COK)).toBeNull()
    }
  })
})

describe('dersToplamlari', () => {
  it('aynı dersi toplar, çoktan aza dizer, boş dersi atar', () => {
    const satir = (ders: string, toplam: number) => ({ ders, toplam, dogru: 0, yanlis: 0 })
    const kayit = {
      tarih: '2026-12-17',
      kayitlar: [satir('Türkçe', 30), satir('Matematik', 20), satir('Fizik', 0), satir('Matematik', 25)],
    }
    expect(dersToplamlari(kayit)).toEqual([
      { ders: 'Matematik', toplam: 45 },
      { ders: 'Türkçe', toplam: 30 },
    ])
    expect(dersToplamlari(undefined)).toEqual([])
  })
})
