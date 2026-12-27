import { describe, expect, it, vi } from 'vitest'
import {
  ANAHTARLAR,
  VARSAYILAN_POMODORO,
  ayarlariNormalize,
  denemeleriNormalize,
  elenenSoruSayisi,
  paylasilanDepoyuGuncelle,
  tumVeriyiSil,
  yedegiDogrula,
  yedegiUygula,
  yedegiDenetimliUygula,
  yedekOlustur,
} from './depo'
import { ANA_TUR_SURUM_ANAHTARI, TUR_ANAHTARLARI } from './tanitim'
import { CEVAPSIZ_COKME_ANAHTARI } from './cokme-karari'
import { ANIMASYON_ANAHTARI } from './tanitim-animasyonu'
import { yedekResimleriniAyir } from './yedek-icerigi'
import type { Yedek } from './types'
import { BITKI_BESLENME_SORUSU, ESKI_BITKI_BESLENME_METNI } from './oyunlar/siniflandirma-havuzu'
import { eskiNotlariAyir, gorevEkle, gorevleriNormalize, gorevleriNotlariKoruyarakGuncelle, gorevleriTarihtenItibaren, gorevSil, type EskiNot, type Gorev, type YapilacakKaydi } from './yapilacaklar'

const bos: Omit<Yedek, 'uygulama' | 'surum' | 'tarih'> = {
  denemeler: [],
  sablonlar: [],
  okulYillari: [],
  gunlukKayitlar: [],
  devamsizlik: [],
  yanlisSorular: [],
  rozetler: [],
  oyunlar: {},
  oyunGecmisi: [],
  pomodoroGecmis: [],
  hedef: null,
  ayarlar: {
    varsayilanSablonId: 'okul',
    ad: 'Emre',
    buYilSinif: 12,
    elleObp: null,
    sinifYili: 2026,
    puanTuru: 'ea',
    gunlukHedef: 200,
    hatirlatmaSaati: 20,
    hatirlatmaDakikasi: 0,
    bildirimAcik: false,
    gorevHatirlatma: true,
    denemePaylas: true,
    profilResmi: null,
    sergilenenRozetler: [],
    davetKodu: '',
    oyunSesi: true,
    oyunMuzigi: true,
  oyunMuzikTuru: 'mod' as const,
    kurulumTamamlandi: true,
    tema: 'sistem' as const,
  },
}

function coz(veri: unknown) {
  const sonuc = yedegiDogrula(JSON.stringify(veri))
  if ('hata' in sonuc) throw new Error(sonuc.hata)
  return sonuc.yedek
}

describe('yedegiDogrula', () => {
  it('eski oyun bankası yedeğindeki bitki sorusunu kimliğiyle birlikte koruyup düzeltir', () => {
    const kayit = {
      id: `siniflandirma:${ESKI_BITKI_BESLENME_METNI}`,
      soru: { oyun: 'siniflandirma', biyoloji: {
        ...BITKI_BESLENME_SORUSU, soru: ESKI_BITKI_BESLENME_METNI,
        aciklama: 'Bitkilerin hepsi klorofil taşır ve fotosentez yapar.',
      } },
      kacKez: 2, eklenme: '2026-09-01', sonYanlis: '2026-09-02',
    }
    expect(coz({ ...yedekOlustur(bos), oyunBankasi: [kayit] }).oyunBankasi).toEqual([
      { ...kayit, soru: { oyun: 'siniflandirma', biyoloji: BITKI_BESLENME_SORUSU } },
    ])
  })

  it('Soru Bankası kaydındaki bozuk dizileri atar', () => {
    expect(coz({ ...yedekOlustur(bos), soruBankasi: { iyi: 'dy-', bozuk: 'dx' } }).soruBankasi).toEqual({ iyi: 'dy-' })
  })
  it('Soru Bankası test sonuçlarındaki bozuk değeri atar, eski yedekte alan yok kalır', () => {
    const iyi = { sure: 480, dogru: 10, yanlis: 2, bos: 0, tarih: '2026-11-12T10:00:00.000Z' }
    expect(coz({ ...yedekOlustur(bos), soruBankasiTestleri: { k: { '1': iyi, '2': { sure: 'x' } } } }).soruBankasiTestleri).toEqual({ k: { '1': iyi } })
    expect(coz(yedekOlustur(bos)).soruBankasiTestleri).toBeUndefined()
  })
  it('Rabi yedeği olmayan dosyayı reddeder', () => {
    expect(yedegiDogrula(JSON.stringify({ uygulama: 'ortala' }))).toEqual({
      hata: 'Bu dosya Rabi yedeği değil.',
    })
  })

  it('eksik veya biçimi bozuk temel alanları reddeder', () => {
    expect(yedegiDogrula(JSON.stringify({ uygulama: 'rabi', surum: 1 }))).toHaveProperty('hata')
    for (const bozuk of [
      { denemeler: null }, { sablonlar: [null] }, { devamsizlik: {} },
      { denemeler: [{}] }, { sablonlar: [{ dersler: [null] }] }, { gunlukKayitlar: [{ tarih: '2026-08-05' }] },
      { ayarlar: [] }, { hedef: undefined }, { tarih: 'geçersiz' }, { surum: 2 }, { yanlisSorular: [null] },
    ]) {
      expect(yedegiDogrula(JSON.stringify({ ...yedekOlustur(bos), ...bozuk }))).toHaveProperty('hata')
    }
  })

  it('sonradan eklenen alanları içermeyen eski v1 yedeğini kabul eder', () => {
    const eski = coz({
      uygulama: 'rabi', surum: 1, tarih: '2026-08-05T12:00:00.000Z',
      denemeler: [], sablonlar: [], gunlukKayitlar: [], devamsizlik: [],
      rozetler: [], ayarlar: {}, hedef: null, gecmisYillar: [{ sinif: 9, ortalama: 90 }],
    })
    expect(eski.okulYillari[0]).toMatchObject({ sinif: 9, ortalama: 90 })
    expect(eski.resimler).toBeUndefined()
  })

  it('bozuk JSON’u reddeder', () => {
    expect(yedegiDogrula('{ bu json değil')).toEqual({
      hata: 'Dosya geçerli bir JSON değil.',
    })
  })

  /**
   * Gerileme koruması: kimlik yalnızca liste anahtarı değil, silme ölçütü de.
   * Elle düzenlenmiş bir yedekte kimlikler boş kalsaydı, bir yılı silmek
   * hepsini birden silerdi.
   */
  it('kimliksiz okul yıllarına kimlik verir', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      okulYillari: [
        { sinif: 9, ortalama: 93.2 },
        { sinif: 10, ortalama: 94.1 },
      ],
    })

    const kimlikler = yedek.okulYillari.map((y) => y.id)
    expect(kimlikler.every(Boolean)).toBe(true)
    expect(new Set(kimlikler).size).toBe(2)
  })

  it('mini oyun istatistiklerini taşır', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      oyunlar: {
        yazim: {
          enIyiDogru: 23,
          oynananTur: 4,
          toplamDogru: 61,
          toplamYanlis: 9,
          hatasizTur: 1,
          sonTarih: '2026-08-17',
        },
      },
    })
    expect(yedek.oyunlar.yazim?.enIyiDogru).toBe(23)
    expect(yedek.oyunlar.yazim?.sonTarih).toBe('2026-08-17')
  })

  it('mini oyunları olmayan eski yedeği kabul eder', () => {
    const { oyunlar: _atilan, ...oyunsuz } = yedekOlustur(bos)
    expect(coz(oyunsuz).oyunlar).toEqual({})
  })

  /**
   * Bozuk sayı sessizce NaN'a dönüşseydi rozet eşiği hiç sağlanmaz, kullanıcı
   * kazandığı rozeti bir daha göremezdi.
   */
  it('bozuk mini oyun sayılarını sıfırlar', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      oyunlar: { yazim: { enIyiDogru: 'çok', oynananTur: -3, toplamDogru: null } },
    })
    expect(yedek.oyunlar.yazim).toEqual({
      enIyiDogru: 0,
      enIyiSeri: 0,
      oynananTur: 0,
      toplamDogru: 0,
      toplamYanlis: 0,
      hatasizTur: 0,
      sonTarih: '',
    })
  })

  it('var olan kimliği korur', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      okulYillari: [{ id: 'abc', sinif: 9, ortalama: 90 }],
    })
    expect(yedek.okulYillari[0].id).toBe('abc')
  })

  /**
   * Eski yedeklerde alan `gecmisYillar` adındaydı. Kullanıcı okul notlarını
   * yeniden girmek zorunda kalmasın diye o ad da okunuyor.
   */
  it('eski gecmisYillar alanını da okur', () => {
    const eski = { ...yedekOlustur(bos) } as Record<string, unknown>
    delete eski.okulYillari
    eski.gecmisYillar = [{ id: 'y9', sinif: 9, ortalama: 91 }]

    expect(coz(eski).okulYillari).toEqual([{ id: 'y9', sinif: 9, ortalama: 91 }])
  })

  /**
   * Dilim dönemindeki yedeklerde görevlerin `dilim`i var, `saat`i yok.
   * Görevler kaybolmadan saatsiz geri yükleniyor; dilimden saat uydurulmuyor.
   */
  it('dilimli eski görevleri saatsiz okur', () => {
    const eski = {
      ...yedekOlustur(bos),
      notlar: [
        { id: 'g1', gun: '2026-10-05', dilim: 'aksam', metin: 'etüt', kategori: 'tekrar', renk: 'mavi', sure: 60, bitti: false, yildiz: false },
      ],
    }
    const notlar = coz(eski).notlar!
    expect(notlar).toHaveLength(1)
    expect(notlar[0]).toMatchObject({ id: 'g1', metin: 'etüt', saat: null, sure: 60 })
    expect(notlar[0]).not.toHaveProperty('dilim')
  })

  it('sınıfı veya notu olmayan yıl kaydını atar', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      okulYillari: [
        { id: 'a', sinif: 9, ortalama: 90 },
        { id: 'b', sinif: 10 },
        { id: 'c', ortalama: 80 },
      ],
    })
    expect(yedek.okulYillari.map((y) => y.id)).toEqual(['a'])
  })

  it('kurulum tamamlanmış sayılır', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      ayarlar: { ...bos.ayarlar, kurulumTamamlandi: false },
    })
    expect(yedek.ayarlar.kurulumTamamlandi).toBe(true)
  })

  it('data: olmayan ve içeriği resim olmayan değerleri atar', () => {
    const jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ'
    const yedek = coz({
      ...yedekOlustur(bos),
      resimler: {
        a: jpeg,
        b: 'https://kotu.example/x.jpg',
        c: 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
        d: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=',
        e: 'data:image/jpeg;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      },
    })
    expect(Object.keys(yedek.resimler ?? {})).toEqual(['a'])
  })

  it('resim alanı yoksa undefined kalır', () => {
    expect(coz(yedekOlustur(bos)).resimler).toBeUndefined()
  })

  it('kaldırılan Konu Takibi verisini eski yedekte olduğu gibi taşır', () => {
    const yedek = coz({
      ...yedekOlustur(bos),
      yksKonuTakibi: {
        surum: 1,
        konular: {
          'tyt-mat-uslu': { okul: '2026-10-01', bitti: '2026-10-04' },
          'tyt-mat-koklu': { soru: 'bozuk' },
        },
      },
    })
    expect(yedek.yksKonuTakibi).toEqual({
      surum: 1,
      konular: {
        'tyt-mat-uslu': { okul: '2026-10-01', bitti: '2026-10-04' },
        'tyt-mat-koklu': { soru: 'bozuk' },
      },
    })
  })

  it('konu takibi olmayan eski yedekte alan undefined kalır', () => {
    expect(coz(yedekOlustur(bos)).yksKonuTakibi).toBeUndefined()
  })
})

describe('yedegiUygula — kaldırılan Konu Takibi', () => {
  function sahteDepo() {
    const depo = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => depo.get(k) ?? null,
      setItem: (k: string, v: string) => void depo.set(k, v),
      removeItem: (k: string) => void depo.delete(k),
      key: (i: number) => [...depo.keys()][i] ?? null,
      get length() { return depo.size },
    })
    return depo
  }

  it('yedekteki takibi yok sayar', () => {
    const depo = sahteDepo()
    const takip = { surum: 2 as const, konular: { 'tyt-mat-uslu': { bitti: '2026-10-04' } } }
    yedegiUygula({ ...yedekOlustur(bos), yksKonuTakibi: takip })
    vi.unstubAllGlobals()
    expect(depo.get('rabi-yks-konu-takibi')).toBeUndefined()
  })

  it('eski yedek mevcut takibe dokunmaz', () => {
    const depo = sahteDepo()
    depo.set('rabi-yks-konu-takibi', '{"surum":1,"konular":{"a":{"okul":"2026-10-01"}}}')
    yedegiUygula(yedekOlustur(bos))
    vi.unstubAllGlobals()
    expect(depo.get('rabi-yks-konu-takibi')).toBe('{"surum":1,"konular":{"a":{"okul":"2026-10-01"}}}')
  })

  it('Soru Bankası test sonuçlarını yazar; eski yedek mevcut sonuçlara dokunmaz', () => {
    const depo = sahteDepo()
    const sonuc = { k: { '3': { sure: 480, dogru: 10, yanlis: 2, bos: 0, tarih: '2026-11-12T10:00:00.000Z' } } }
    yedegiUygula({ ...yedekOlustur(bos), soruBankasiTestleri: sonuc })
    expect(JSON.parse(depo.get(ANAHTARLAR.soruBankasiTestleri)!)).toEqual(sonuc)
    yedegiUygula(yedekOlustur(bos))
    vi.unstubAllGlobals()
    expect(JSON.parse(depo.get(ANAHTARLAR.soruBankasiTestleri)!)).toEqual(sonuc)
  })
})

describe('elenenSoruSayisi', () => {
  const soru = (id: string, resimId: string) => ({
    id,
    ders: 'Matematik',
    tarih: '2026-08-16',
    resimId,
    cozuldu: false,
  })

  it('fotoğrafsız yedekte hepsi elenir', () => {
    const yedek = yedekOlustur({ ...bos, yanlisSorular: [soru('1', 'r1'), soru('2', 'r2')] })
    expect(elenenSoruSayisi(yedek)).toBe(2)
  })

  it('fotoğrafı olanlar elenmez', () => {
    const yedek = yedekOlustur({
      ...bos,
      yanlisSorular: [soru('1', 'r1'), soru('2', 'r2')],
      resimler: { r1: 'data:image/jpeg;base64,AAA' },
    })
    expect(elenenSoruSayisi(yedek)).toBe(1)
  })
})

describe('ayarlariNormalize', () => {
  it('bozuk sınıfı (null/NaN) son sınıfa düşürür, sayıyı korur', () => {
    // NaN JSON'a `null` olarak yazılıyor; eski bir hata bunu kayda geçirmişti.
    expect(ayarlariNormalize({ buYilSinif: null as unknown as number }).buYilSinif).toBe(12)
    expect(ayarlariNormalize({ buYilSinif: Number.NaN }).buYilSinif).toBe(12)
    expect(ayarlariNormalize({ buYilSinif: 11 }).buYilSinif).toBe(11)
  })

  it('görev hatırlatması eski kurulumda açık, yalnız açıkça kapatılınca kapalı', () => {
    expect(ayarlariNormalize({}).gorevHatirlatma).toBe(true)
    expect(ayarlariNormalize({ gorevHatirlatma: null as unknown as boolean }).gorevHatirlatma).toBe(true)
    expect(ayarlariNormalize({ gorevHatirlatma: false }).gorevHatirlatma).toBe(false)
  })
})

describe('tumVeriyiSil', () => {
  it('tanıtım tur bayraklarını ve animasyon ayarını da siler', () => {
    const depo = new Map<string, string>()
    for (const k of [...Object.values(TUR_ANAHTARLARI), ANA_TUR_SURUM_ANAHTARI, CEVAPSIZ_COKME_ANAHTARI, ANIMASYON_ANAHTARI, 'rabi-ayarlar']) depo.set(k, 'true')
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => depo.get(k) ?? null,
      setItem: (k: string, v: string) => void depo.set(k, v),
      removeItem: (k: string) => void depo.delete(k),
      key: (i: number) => [...depo.keys()][i] ?? null,
      get length() { return depo.size },
    })
    tumVeriyiSil()
    vi.unstubAllGlobals()
    expect(depo.size).toBe(0)
  })
})

describe('denemeleriNormalize — toplu grup', () => {
  const taban = { id: 'd', sablonId: 'tyt', ad: 'TYT', tarih: '2026-05-01' }

  it('alanı olmayan eski kayıt aynen kalır', () => {
    const eski = { ...taban, sonuclar: [{ dersId: 'turkce', dogru: 30, yanlis: 2 }] }
    expect(denemeleriNormalize([eski], [])[0]).toBe(eski)
  })

  it('geçerli toplu satır kalır, grubun ders satırları çıkar', () => {
    const [d] = denemeleriNormalize(
      [
        {
          ...taban,
          sonuclar: [
            { dersId: 'turkce', dogru: 30, yanlis: 2 },
            { dersId: 'tarih', dogru: 3, yanlis: 0 },
          ],
          toplu: [{ grup: 'sosyal', dogru: 15, yanlis: 3 }],
        },
      ],
      [],
    )
    expect(d.toplu).toEqual([{ grup: 'sosyal', dogru: 15, yanlis: 3 }])
    expect(d.sonuclar.map((s) => s.dersId)).toEqual(['turkce'])
  })

  it('bozuk satırlar atılır, hiçbiri kalmazsa alan silinir', () => {
    const [d] = denemeleriNormalize(
      [
        {
          ...taban,
          sonuclar: [],
          toplu: [
            { grup: 'sosyal', dogru: 18, yanlis: 5 },
            { grup: 'fen', dogru: -1, yanlis: 0 },
            { grup: 'edebiyat' as never, dogru: 1, yanlis: 0 },
          ],
        },
      ],
      [],
    )
    expect('toplu' in d).toBe(false)
  })

  it('yedekten geri yüklemede toplu alan kaybolmaz', () => {
    const deneme = {
      ...taban,
      sonuclar: [{ dersId: 'turkce', dogru: 30, yanlis: 2 }],
      toplu: [{ grup: 'fen' as const, dogru: 12, yanlis: 4 }],
    }
    const yedek = coz({ ...yedekOlustur({ ...bos, denemeler: [deneme] }) })
    expect(yedek.denemeler[0]).toEqual(deneme)
  })
})

/*
  Ana sayfa eşya özelliği bu sürümde yok (kod `ozellik/rabi-giydir-sonraki-surum`
  dalında). Önceki sürümün yedeklerinde `giydir` alanı, cihazlarında
  `rabi-giydir` kaydı olabilir; ikisi de sorunsuz yok sayılmalı.
*/
describe('kaldırılan eşya kaydıyla geri uyum', () => {
  const eskiKayit = { bas: 'kep', boyun: 'atki', tam: 'astronot' }

  function sahteDepo() {
    const depo = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => depo.get(k) ?? null,
      setItem: (k: string, v: string) => void depo.set(k, v),
      removeItem: (k: string) => void depo.delete(k),
      key: (i: number) => [...depo.keys()][i] ?? null,
      get length() { return depo.size },
    })
    return depo
  }

  it('yedekteki giydir alanı hata vermeden atılır', () => {
    const sonuc = yedegiDogrula(JSON.stringify({ ...yedekOlustur(bos), giydir: eskiKayit }))
    expect('hata' in sonuc).toBe(false)
    if ('hata' in sonuc) return
    expect('giydir' in sonuc.yedek).toBe(false)
  })

  it('bozuk giydir alanı da hata vermez', () => {
    for (const bozuk of [null, 'kep', 42, ['x'], { bas: { yanlis: true } }]) {
      expect('hata' in yedegiDogrula(JSON.stringify({ ...yedekOlustur(bos), giydir: bozuk }))).toBe(false)
    }
  })

  it('geri yüklemede giydir kaydı yazılmaz, cihazdaki eski kayda dokunulmaz', () => {
    const depo = sahteDepo()
    depo.set('rabi-giydir', '{"bas":"tac"}')
    const yedek = coz({ ...yedekOlustur(bos), giydir: eskiKayit })
    expect(() => yedegiUygula(yedek)).not.toThrow()
    vi.unstubAllGlobals()
    expect(depo.get('rabi-giydir')).toBe('{"bas":"tac"}')
  })

  it('ANAHTARLAR artık giydir anahtarı taşımıyor', () => {
    expect(Object.values(ANAHTARLAR)).not.toContain('rabi-giydir')
  })

  it('tüm veriyi sil eski giydir kaydını da temizler', () => {
    const depo = sahteDepo()
    depo.set('rabi-giydir', '{"bas":"kep"}')
    tumVeriyiSil()
    vi.unstubAllGlobals()
    expect(depo.has('rabi-giydir')).toBe(false)
  })
})


describe('kontrollü yedek yükleme', () => {
  const oncekiSoru = { id: 'onceki', ders: 'matematik', tarih: '2026-11-01', resimId: 'foto', cozuldu: false }
  const oncekiHam = JSON.stringify([oncekiSoru])
  const gelen = { ...oncekiSoru, id: 'gelen' }

  it('fotoğraf kimlik çakışmasını ayırır, çizim yeni fotoğrafı izler', () => {
    const orijinal = yedekOlustur({
      ...bos,
      yanlisSorular: [gelen, { ...gelen, id: 'ikinci' }, { ...gelen, id: 'eksik', resimId: 'yok' }],
      resimler: { foto: 'data:image/png;base64,AAAA', 'foto-cizim': 'data:image/png;base64,BBBB' },
    })
    const hazir = yedekResimleriniAyir(orijinal, 'yedek-test')
    expect(hazir.yanlisSorular.map((s) => s.resimId)).toEqual(['yedek-test-0', 'yedek-test-0'])
    expect(hazir.resimler).toEqual({
      'yedek-test-0': 'data:image/png;base64,AAAA',
      'yedek-test-0-cizim': 'data:image/png;base64,BBBB',
    })
    expect(orijinal.yanlisSorular[0].resimId).toBe('foto')
  })

  it('kota hatasında eski soru başvurularını tutar ve önceki yazımları geri alır', () => {
    const gelenHam = yedekOlustur({ ...bos, yanlisSorular: [gelen], resimler: { foto: 'data:image/png;base64,AAAA' } })
    const hazir = yedekResimleriniAyir(gelenHam, 'yedek-test')
    const oncekiDenemeler = JSON.stringify([{ id: 'onceki-deneme' }])
    const veri = new Map<string, string>([
      [ANAHTARLAR.yanlisSorular, oncekiHam],
      [ANAHTARLAR.denemeler, oncekiDenemeler],
    ])
    let hataVar = true
    const saklama = {
      getItem: (k: string) => veri.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (hataVar && k === ANAHTARLAR.yanlisSorular) throw new Error('QuotaExceededError')
        veri.set(k, v)
      },
      removeItem: (k: string) => { veri.delete(k) },
    }
    expect(() => yedegiDenetimliUygula(hazir, saklama)).toThrow('QuotaExceededError')
    expect(veri.get(ANAHTARLAR.yanlisSorular)).toBe(oncekiHam)
    expect(veri.get(ANAHTARLAR.denemeler)).toBe(oncekiDenemeler)
    expect(veri.size).toBe(2)
    hataVar = false
    yedegiDenetimliUygula(hazir, saklama)
    expect(JSON.parse(veri.get(ANAHTARLAR.yanlisSorular)!)[0].resimId).toBe('yedek-test-0')
  })
})

describe('paylaşılan görev deposu', () => {
  it('ikinci sekme kendi eski görünümünden işlem yapsa da ilk yazımı korur', () => {
    const bellek = new Map<string, string>([[ANAHTARLAR.hedef, '"koru"']])
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', {
      getItem: (anahtar: string) => bellek.get(anahtar) ?? null,
      setItem: (anahtar: string, deger: string) => bellek.set(anahtar, deger),
    })
    try {
      const ilkSekme: Gorev[] = []
      const ikinciSekme: Gorev[] = []
      const ekle = (sekme: Gorev[], id: string) =>
        paylasilanDepoyuGuncelle(ANAHTARLAR.notlar, sekme, (guncel) =>
          gorevEkle(guncel, {
            id, metin: id, gun: '2026-12-06', saat: null,
            kategori: 'diger', renk: 'gri', sure: null,
          }) ?? guncel,
        )
      expect(ekle(ilkSekme, 'ilk').degisti).toBe(true)
      expect(ekle(ikinciSekme, 'ikinci').deger.map((g) => g.id)).toEqual(['ilk', 'ikinci'])
      expect(ikinciSekme).toEqual([])

      const kalan = paylasilanDepoyuGuncelle(ANAHTARLAR.notlar, ilkSekme, (guncel) =>
        gorevSil(guncel, 'ilk'),
      )
      expect(kalan.deger.map((g) => g.id)).toEqual(['ikinci'])
      expect(JSON.parse(bellek.get(ANAHTARLAR.notlar) ?? '[]')).toEqual(kalan.deger)
      expect(bellek.get(ANAHTARLAR.hedef)).toBe('"koru"')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('mevcut kayıt okunamadığında yeni listeyle üzerine yazmaz', () => {
    const setItem = vi.fn()
    const degistir = vi.fn((o: string[]) => [...o, 'yeni'])
    vi.stubGlobal('localStorage', { getItem: () => '[yarım', setItem })
    try {
      expect(paylasilanDepoyuGuncelle(ANAHTARLAR.notlar, [], degistir))
        .toEqual({ deger: [], degisti: false, okumaHatasi: true })
      expect(degistir).not.toHaveBeenCalled()
      expect(setItem).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('yazım başarısız olduğunda önceki değeri ve başarısız sonucu döndürür', () => {
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', {
      getItem: () => '["önceki"]',
      setItem: () => { throw new Error('disk dolu') },
    })
    try {
      const sonuc = paylasilanDepoyuGuncelle(ANAHTARLAR.notlar, [] as string[], (o) => [...o, 'yeni'])
      expect(sonuc).toEqual({ deger: ['önceki'], degisti: false })
    } finally {
      vi.unstubAllGlobals()
    }
  })
})


describe('deneme için denetimli cihaz yazımı', () => {
  it('ilk yazma başarısızsa eski denemeyi korur, tekrar denemede yalnız bir kayıt ekler', () => {
    const eski = { id: 'eski', tarih: '2026-11-03' }
    const yeni = { id: 'taslak', tarih: '2026-12-07' }
    let ham = JSON.stringify([eski])
    let hata = true
    vi.stubGlobal('localStorage', {
      getItem: () => ham,
      setItem: (_anahtar: string, deger: string) => {
        if (hata) throw new Error('QuotaExceededError')
        ham = deger
      },
    })
    const kaydet = () => paylasilanDepoyuGuncelle(ANAHTARLAR.denemeler, [] as typeof eski[], (o) =>
      o.some((d) => d.id === yeni.id) ? o.map((d) => d.id === yeni.id ? yeni : d) : [...o, yeni],
    )
    try {
      expect(kaydet().degisti).toBe(false)
      expect(JSON.parse(ham)).toEqual([eski])
      hata = false
      expect(kaydet().degisti).toBe(true)
      expect(kaydet().degisti).toBe(true)
      expect(JSON.parse(ham)).toEqual([eski, yeni])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('eski Yapılacaklar notları', () => {
  const eski: EskiNot = {
    id: 'tahta-1', metin: 'Uzun çalışma notu: ' + 'tam metin korunmalı. '.repeat(8) + '\nİkinci satır',
    renk: 'pembe', x: 0.25, y: 0.75, bitti: true, gun: '2025-02-06',
  }
  const gorev: Gorev = {
    id: 'guncel', metin: 'Tekrar', gun: '2026-12-06', saat: null,
    kategori: 'tekrar', renk: 'gri', sure: null, bitti: false, yildiz: false,
  }

  it('görev temizliği, düzenleme ve silme tahta notunun tam metnini korur', () => {
    const ham = [eski, { ...gorev, id: 'gecmis', gun: '2026-11-01' }, gorev]
    const temiz = gorevleriNotlariKoruyarakGuncelle(ham, (g) =>
      gorevleriTarihtenItibaren(g, '2026-12-03'),
    )
    const yeniden = JSON.parse(JSON.stringify(temiz)) as YapilacakKaydi[]
    const degisti = gorevleriNotlariKoruyarakGuncelle(yeniden, (g) =>
      [...gorevSil(g, gorev.id), { ...gorev, id: 'yeni' }],
    )
    expect(gorevleriNormalize(degisti).map((g) => g.id)).toEqual(['yeni'])
    expect(eskiNotlariAyir(degisti)).toEqual([eski])
    expect(eskiNotlariAyir([{ ...eski, gun: '' }])).toHaveLength(1)
    expect(gorevleriNormalize([{ ...eski, gun: '' }])).toEqual([])
    expect(gorevleriNotlariKoruyarakGuncelle(degisti, (g) => g)).toBe(degisti)
  })

  it('tarihsiz notu eski ve yeni yedeklerden tam metinle okur', () => {
    const eskiYedek = coz({ ...yedekOlustur(bos), notlar: [eski] })
    expect(eskiYedek.notlar).toBeUndefined()
    expect(eskiYedek.eskiNotlar).toEqual([eski])
    const yeniYedek = coz(yedekOlustur({ ...bos, notlar: [gorev], eskiNotlar: [eski] }))
    expect(yeniYedek.notlar).toEqual([gorev])
    expect(yeniYedek.eskiNotlar).toEqual([eski])
    expect(coz({ ...yedekOlustur(bos), notlar: [{ anlamsiz: true }] }).notlar).toBeUndefined()
  })

  it('eksik görev alanı ile boş listeyi ayırır; saklama hatasında eski kayıt değişmez', () => {
    const bellek = new Map<string, string>([[ANAHTARLAR.notlar, JSON.stringify([gorev, eski])]])
    let yazimEngelli = false
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => bellek.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (yazimEngelli) throw new Error('depo dolu')
        bellek.set(k, v)
      },
    })
    try {
      const yedektenNot = { ...eski, id: 'yedekten' }
      const oku = () => JSON.parse(bellek.get(ANAHTARLAR.notlar)!)
      yedegiUygula(coz({ ...yedekOlustur(bos), notlar: [yedektenNot] }))
      expect(oku()).toEqual([gorev, eski, yedektenNot])
      yedegiUygula(coz(yedekOlustur(bos)))
      expect(oku()).toEqual([gorev, eski, yedektenNot])
      yazimEngelli = true
      const sonuc = paylasilanDepoyuGuncelle(ANAHTARLAR.notlar, [] as YapilacakKaydi[], (ham) =>
        gorevleriNotlariKoruyarakGuncelle(ham, (g) => gorevSil(g, gorev.id)),
      )
      expect(sonuc.degisti).toBe(false)
      expect(oku()).toEqual([gorev, eski, yedektenNot])
      yazimEngelli = false
      yedegiUygula(coz({ ...yedekOlustur(bos), notlar: [], eskiNotlar: [eski] }))
      expect(oku()).toEqual([eski, yedektenNot])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

it('arşivli not geri yüklemesi yazılamazsa önceki kayıtları geri alır', () => {
  const anahtar = ANAHTARLAR.notlar
  const eskiNot = { id: 'n1', metin: 'Tam not', renk: 'sari' as const, x: .2, y: .3, bitti: false, gun: '2025-01-01' }
  const eski = new Map<string, string>([[anahtar, JSON.stringify([eskiNot])], [ANAHTARLAR.denemeler, '[{"id":"eski"}]']])
  const saklama = new Map(eski)
  const yedek = { ...yedekOlustur(bos), eskiNotlar: [{ ...eskiNot, metin: 'Yedekteki sürüm' }] }
  let hata = true
  const depo = {
    getItem: (k: string) => saklama.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (k === anahtar && hata) throw new Error('Yazılamadı')
      saklama.set(k, v)
    },
    removeItem: (k: string) => { saklama.delete(k) },
  }
  expect(() => yedegiDenetimliUygula(yedek, depo)).toThrow('Yazılamadı')
  expect(saklama).toEqual(eski)
  hata = false
  yedegiDenetimliUygula(yedek, depo)
  yedegiDenetimliUygula(yedek, depo)
  expect(JSON.parse(saklama.get(anahtar)!)).toEqual([eskiNot, ...yedek.eskiNotlar])
  saklama.set(anahtar, '{bozuk')
  expect(() => yedegiDenetimliUygula(yedek, depo)).toThrow()
  expect(saklama.get(anahtar)).toBe('{bozuk')
})


describe('kısmi Pomodoro yedeğini denetimli geri yükleme', () => {
  const anahtar = ANAHTARLAR.pomodoroAyar
  const eski = JSON.stringify({
    ...VARSAYILAN_POMODORO, calisma: 45, rahatsizEtme: true, provaSuresi: 65,
    kilitliUygulamalar: ['ornek.uygulama'],
  })

  it('yalnız gelen geçerli alanları uygular; false ve boş listeyi korur', () => {
    const bellek = new Map<string, string>([[anahtar, eski]])
    const depo = {
      getItem: (k: string) => bellek.get(k) ?? null,
      setItem: (k: string, v: string) => { bellek.set(k, v) },
      removeItem: (k: string) => { bellek.delete(k) },
    }
    const yedek = coz({
      ...yedekOlustur(bos),
      pomodoroAyar: { calisma: 30, kisaMola: -1, kilitliUygulamalar: [123] },
    })
    expect(yedek.pomodoroAyar).toEqual({ calisma: 30 })
    yedegiDenetimliUygula(yedek, depo)
    expect(JSON.parse(bellek.get(anahtar)!)).toMatchObject({
      calisma: 30, kisaMola: VARSAYILAN_POMODORO.kisaMola, rahatsizEtme: true,
      provaSuresi: 65, kilitliUygulamalar: ['ornek.uygulama'],
    })
    yedegiDenetimliUygula(coz(yedekOlustur(bos)), depo)
    expect(JSON.parse(bellek.get(anahtar)!)).toMatchObject({ calisma: 30, rahatsizEtme: true })
    yedegiDenetimliUygula(coz({
      ...yedekOlustur(bos), pomodoroAyar: { rahatsizEtme: false, kilitliUygulamalar: [] },
    }), depo)
    expect(JSON.parse(bellek.get(anahtar)!)).toMatchObject({
      calisma: 30, rahatsizEtme: false, kilitliUygulamalar: [],
    })
  })

  it('Pomodoro yazılamazsa önceki kayıtları geri alır ve hatayı bildirir', () => {
    const bellek = new Map<string, string>([[anahtar, eski], [ANAHTARLAR.denemeler, '[]']])
    const onceki = new Map(bellek)
    const depo = {
      getItem: (k: string) => bellek.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (k === anahtar) throw new Error('kota')
        bellek.set(k, v)
      },
      removeItem: (k: string) => { bellek.delete(k) },
    }
    expect(() => yedegiDenetimliUygula(coz({
      ...yedekOlustur(bos), pomodoroAyar: { calisma: 30 },
    }), depo)).toThrow('kota')
    expect(bellek).toEqual(onceki)
  })
})

it('yanlış sorunun iki fotoğrafını, çizimlerini ve deneme bağlantısını yedekten taşır', () => {
  const soru = {
    id: 's1', ders: 'Matematik', tarih: '2026-12-17', cozuldu: false,
    resimId: 'soru', cozumResimId: 'cozum',
    deneme: { id: 'd1', ad: 'TYT 1', tarih: '2026-12-17' },
  }
  const yedek = yedekOlustur({
    ...bos, yanlisSorular: [soru],
    resimler: { soru: 'S', cozum: 'Ç', 'soru-cizim': 'SC', 'cozum-cizim': 'ÇC' },
  })
  const tasinan = yedekResimleriniAyir(yedek, 'yeni')
  expect(tasinan.yanlisSorular).toEqual([{ ...soru, resimId: 'yeni-0', cozumResimId: 'yeni-1' }])
  expect(tasinan.resimler).toEqual({ 'yeni-0': 'S', 'yeni-1': 'Ç', 'yeni-0-cizim': 'SC', 'yeni-1-cizim': 'ÇC' })
})

it('antlaşma sorusunun eski yedeğini güncel maddeyle ve aynı kimlikle yükler', () => {
  const kayit = {
    id: 'antlasma:Belgrad ve Azak Kalesi geri alındı; Rusya Karadeniz’de savaş ve ticaret gemisi bulunduramayacaktı.',
    soru: { oyun: 'antlasma', madde: 'Belgrad ve Azak Kalesi geri alındı; Rusya Karadeniz’de savaş ve ticaret gemisi bulunduramayacaktı.', antlasma: 'Belgrad Antlaşması (1739)' },
    kacKez: 2, eklenme: '2026-09-01', sonYanlis: '2026-09-02',
  }
  expect(coz({ ...yedekOlustur(bos), oyunBankasi: [kayit] }).oyunBankasi).toEqual([
    { ...kayit, soru: { ...kayit.soru, madde: 'Belgrad geri alındı; Azak, kalesi yıkılmak üzere Rusya’ya bırakıldı; Karadeniz Rus gemilerine kapalı kaldı.' } },
  ])
})
