import { describe, expect, it } from 'vitest'
import { VARSAYILAN_AYARLAR, yedegiDogrula, yedekOlustur } from './depo'
import { ayarlariSuz, yedekResimTuru } from './yedek-sema'
import type { Yedek } from './types'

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
  ayarlar: { ...VARSAYILAN_AYARLAR },
}

function coz(ek: Record<string, unknown>) {
  const sonuc = yedegiDogrula(JSON.stringify({ ...yedekOlustur(bos), ...ek }))
  if ('hata' in sonuc) throw new Error(sonuc.hata)
  return sonuc.yedek
}

describe('yedek alan doğrulaması', () => {
  it('konu ilerlemesindeki null değeri atar (ana ekranı düşüren yedek)', () => {
    const yedek = coz({
      konuIlerleme: { x: null, y: 3, z: { bitti: true, tarih: '2026-10-01', bitisTarihi: 5 } },
    })
    expect(yedek.konuIlerleme).toEqual({ z: { bitti: true, tarih: '2026-10-01' } })
  })

  it('konu ilerlemesi null ise kaydı yok sayar (mevcut ilerlemenin üstüne boş yazılmasın)', () => {
    expect(coz({ konuIlerleme: null }).konuIlerleme).toBeUndefined()
  })

  it('null gelen kaynak ve soru bankası bölümlerini yok sayar', () => {
    const yedek = coz({ kaynakTakibi: null, soruBankasi: null, soruBankasiTestleri: null })
    expect(yedek.kaynakTakibi).toBeUndefined()
    expect(yedek.soruBankasi).toBeUndefined()
    expect(yedek.soruBankasiTestleri).toBeUndefined()
  })

  it('yanlış katsayısı 0 olan şablonu korur', () => {
    const yedek = coz({ sablonlar: [{ id: 's', ad: 'Cezasız', dersler: [], yanlisKatsayi: 0 }] })
    expect(yedek.sablonlar[0]?.yanlisKatsayi).toBe(0)
  })

  it('__proto__ anahtarını almaz', () => {
    // JSON.parse `__proto__`'yu kendi alanı olarak okur; ham metinle veriliyor.
    const ham = JSON.stringify(yedekOlustur(bos)).replace(
      /}$/,
      ',"konuIlerleme":{"__proto__":{"bitti":true,"tarih":"x"}}}',
    )
    const sonuc = yedegiDogrula(ham)
    if ('hata' in sonuc) throw new Error(sonuc.hata)
    expect(Object.keys(sonuc.yedek.konuIlerleme ?? {})).toEqual([])
    expect(Object.getPrototypeOf(sonuc.yedek.konuIlerleme)).toBe(Object.prototype)
  })

  it('tarihi metin olmayan denemeyi ve bozuk ders satırını atar', () => {
    const yedek = coz({
      denemeler: [
        { id: 'a', sablonId: 's', ad: 'TYT', tarih: 20261001, sonuclar: [] },
        { id: 'b', sablonId: 's', ad: 'TYT', tarih: '2026-10-02', sonuclar: [{ dersId: 'mat', dogru: 'x', yanlis: 0 }, { dersId: 'tr', dogru: 30, yanlis: 2 }] },
      ],
    })
    expect(yedek.denemeler).toEqual([
      { id: 'b', sablonId: 's', ad: 'TYT', tarih: '2026-10-02', sonuclar: [{ dersId: 'tr', dogru: 30, yanlis: 2 }] },
    ])
  })

  it('eski kayıtta olmayan isteğe bağlı alanları zorlamaz', () => {
    const yedek = coz({
      yanlisSorular: [{ id: 'y', ders: 'mat', tarih: '2026-10-01', resimId: 'r', cozuldu: false }],
      devamsizlik: [{ id: 'd', tarih: '2026-10-01', tur: 'ozurlu', yarimGun: false }],
    })
    expect(yedek.yanlisSorular).toEqual([{ id: 'y', ders: 'mat', tarih: '2026-10-01', resimId: 'r', cozuldu: false }])
    expect(yedek.devamsizlik).toEqual([{ id: 'd', tarih: '2026-10-01', tur: 'ozurlu', yarimGun: false }])
  })

  it('geçersiz hedefi boşa çeker', () => {
    expect(coz({ hedef: { universite: 1, bolum: 'x', puanTuru: 'say' } }).hedef).toBeNull()
    expect(coz({ hedef: { universite: 'A', bolum: 'B', puanTuru: 'say', tabanPuan: 'x', basariSirasi: 1000 } }).hedef)
      .toEqual({ universite: 'A', bolum: 'B', puanTuru: 'say', tabanPuan: null, basariSirasi: 1000 })
  })

  it('ayarlarda tipi tutmayan alanı varsayılana bırakır', () => {
    const yedek = coz({ ayarlar: { ...VARSAYILAN_AYARLAR, ad: { kotu: true }, bildirimAcik: 'evet', puanTuru: 'hepsi', bilinmeyen: 1 } })
    expect(yedek.ayarlar.ad).toBe('')
    expect(yedek.ayarlar.bildirimAcik).toBe(false)
    expect(yedek.ayarlar.puanTuru).toBeNull()
    expect('bilinmeyen' in yedek.ayarlar).toBe(false)
    expect(ayarlariSuz({ elleObp: 85.5 }, VARSAYILAN_AYARLAR)).toEqual({ elleObp: 85.5 })
  })

  it('şekli tutmayan aylık özeti atar (kayıtlardan yeniden hesaplanır)', () => {
    const iyi = {
      ay: { anahtar: '2026-09', yil: 2026, ay: 9, baslangic: '2026-09-01' },
      calisilanGun: 10, toplamSoru: 300, okunanKonu: 2, denemeSayisi: 1,
      haftalar: [], enCokOynananlar: [], ilkUcDers: [], enIyiTyt: null,
    }
    const yedek = coz({ aylikOzetler: { '2026-09': iyi, '2026-08': { ...iyi, toplamSoru: null }, kotu: iyi } })
    expect(Object.keys(yedek.aylikOzetler ?? {})).toEqual(['2026-09'])
  })

  it('bilinmeyen kartlarda eksik alanlı kaydı atar', () => {
    const kart = { id: 'k', konuId: 'c', konuAdi: 'K', ders: 'mat', sinif: 9, baslik: 'B', metin: 'M', tarih: '2026-10-01' }
    expect(coz({ bilinmeyenKartlar: [kart, { ...kart, metin: null }] }).bilinmeyenKartlar).toEqual([kart])
  })
})

describe('güncel tam yedeğin gidiş-dönüşü', () => {
  const tam: Yedek = {
    ...yedekOlustur(bos),
    yanlisSorular: [{
      id: 'y1', ders: 'mat', tarih: '2026-12-01', resimId: 'r1', cozumResimId: 'r2',
      deneme: { id: 'd1', ad: 'Deneme 1', tarih: '2026-11-30' }, konu: 'Sayılar', not: 'n', cozuldu: true, cozulmeTarihi: '2026-12-02',
    }, {
      id: 'y2', ders: 'fiz', tarih: '2026-12-01', resimId: 'r3', yalnizCozum: true, cozuldu: false,
    }],
    pomodoroGecmis: [{ id: 'p1', baslangic: '2026-12-01T10:00:00.000Z', dakika: 25, ders: 'mat', kisi: 3, kilitli: true }],
    rozetler: [{ rozetId: 'davetci-1', tarih: '2026-12-01' }],
    oyunlar: { fiiller: { enIyiDogru: 5, enIyiSeri: 3, oynananTur: 2, toplamDogru: 9, toplamYanlis: 1, hatasizTur: 1, sonTarih: '2026-12-01' } },
    oyunGecmisi: [{ tarih: '2026-12-01', oyun: 'isim-soylu', saniye: 40, dogru: 8, yanlis: 2, hatasiz: false }],
    hedef: { universite: 'ODTÜ', bolum: 'Bilgisayar', puanTuru: 'say', tabanPuan: 500.5, basariSirasi: 1200 },
    ayarlar: { ...VARSAYILAN_AYARLAR, profilResmi: 'rabi-13', davetKodu: 'ABCDEFGH23', denemePaylas: false },
  }

  it('yeni alanlar geri yüklemede silinmez', () => {
    const sonuc = yedegiDogrula(JSON.stringify(tam))
    if ('hata' in sonuc) throw new Error(sonuc.hata)
    const y = sonuc.yedek
    expect(y.yanlisSorular).toEqual(tam.yanlisSorular)
    expect(y.pomodoroGecmis).toEqual(tam.pomodoroGecmis)
    expect(y.rozetler).toEqual(tam.rozetler)
    expect(y.oyunlar.fiiller).toEqual(tam.oyunlar.fiiller)
    expect(y.oyunGecmisi).toEqual(tam.oyunGecmisi)
    expect(y.hedef).toEqual(tam.hedef)
    expect(y.ayarlar.profilResmi).toBe('rabi-13')
    expect(y.ayarlar.denemePaylas).toBe(false)
    expect(y.ayarlar.davetKodu).toBe('ABCDEFGH23')
  })

  it('bu alanların hiçbiri olmayan eski sürüm yedeği de kabul edilir', () => {
    const eski = yedekOlustur(bos) as Record<string, unknown>
    const { profilResmi: _p, denemePaylas: _d, davetKodu: _k, ...eskiAyarlar } = VARSAYILAN_AYARLAR
    eski.ayarlar = eskiAyarlar
    eski.yanlisSorular = [{ id: 'e', ders: 'mat', tarih: '2026-01-01', resimId: 'r', cozuldu: false }]
    const sonuc = yedegiDogrula(JSON.stringify(eski))
    expect('hata' in sonuc).toBe(false)
  })
})

describe('yedekResimTuru', () => {
  it('türü içerikten bulur', () => {
    expect(yedekResimTuru('data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQ')).toBe('image/jpeg')
    expect(yedekResimTuru('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA')).toBe('image/png')
    // Türü boş yazılmış blob: içerik PNG ise alınır.
    expect(yedekResimTuru('data:application/octet-stream;base64,iVBORw0KGgoAAAANSUhEUgAA')).toBe('image/png')
  })

  it('betik taşıyabilen ya da tanınmayan içeriği reddeder', () => {
    expect(yedekResimTuru('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=')).toBeNull()
    expect(yedekResimTuru('data:text/html;base64,iVBORw0KGgoAAAANSUhEUgAA')).toBeNull()
    expect(yedekResimTuru('data:image/png;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==')).toBeNull()
    expect(yedekResimTuru(42)).toBeNull()
  })
})
