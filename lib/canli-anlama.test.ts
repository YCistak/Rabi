import { describe, expect, it } from 'vitest'
import {
  CANLI_POZ_HIZASI,
  CANLI_POZLAR,
  acilisPozAdimi,
  canliAnlamaBosMu,
  canliAnlamaCikar,
  canliCozumSec,
  canliPoz,
  canliSirayiKoru,
  pozKaydirmasi,
  siraAyniMi,
  yarimKuyruguAt,
  degerEtiketi,
  degerOkunusu,
  sonSozcuguAt,
  taslakBirlestir,
  yarimCumleyiKoru,
  type CanliSatir,
} from './canli-anlama'
import { MASKOT_POZLARI } from './maskot'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliCozum } from './sesli-giris'
import type { Sablon } from './types'

const SABLONLAR: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

function soruCoz(metin: string) {
  return canliAnlamaCikar(
    sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' }),
    { kip: 'soru', sablonlar: SABLONLAR },
  )
}

function denemeCoz(metin: string) {
  return canliAnlamaCikar(
    sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' }),
    { kip: 'deneme', sablonlar: SABLONLAR },
  )
}

function etiketler(satir: CanliSatir | undefined): string[] {
  return satir ? satir.degerler.map(degerEtiketi) : []
}

describe('taslakBirlestir', () => {
  it('yeni söyleneni taslağın sonuna tek boşlukla ekler', () => {
    expect(taslakBirlestir('Türkçe 40 soru', 'matematik 30 soru')).toBe('Türkçe 40 soru matematik 30 soru')
    expect(taslakBirlestir('Türkçe 40 soru  ', '  20 yanlış ')).toBe('Türkçe 40 soru 20 yanlış')
  })

  it('boş taraf varsa ötekini olduğu gibi döndürür', () => {
    expect(taslakBirlestir('', 'fizik 10 soru')).toBe('fizik 10 soru')
    expect(taslakBirlestir('fizik 10 soru', '   ')).toBe('fizik 10 soru')
  })

  it('kullanıcının taslak içindeki satır sonlarına dokunmaz', () => {
    expect(taslakBirlestir('Türkçe 40\nmatematik 20\n', 'kimya 5')).toBe('Türkçe 40\nmatematik 20 kimya 5')
  })
})

describe('canliAnlamaCikar — soru kipi', () => {
  it('ders, toplam soru ve yanlışı satır olarak verir', () => {
    const anlama = soruCoz('Türkçe 40 soru çözdüm 20 yanlış')
    expect(anlama.satirlar).toHaveLength(1)
    const [turkce] = anlama.satirlar
    expect(turkce.ad).toBe('Türkçe')
    expect(etiketler(turkce)).toContain('40 soru')
    expect(etiketler(turkce)).toContain('20Y')
  })

  it('iki dersten sonra toplam satırı ekler', () => {
    const anlama = soruCoz('Türkçe 40 soru matematik 30 soru çözdüm')
    const toplam = anlama.satirlar.find((s) => s.ozet)
    expect(toplam?.ad).toBe('Toplam')
    expect(etiketler(toplam)).toEqual(['70 soru'])
  })

  it('boş metinde satır yoktur', () => {
    const anlama = soruCoz('')
    expect(canliAnlamaBosMu(anlama)).toBe(true)
    expect(anlama.eksikVar).toBe(false)
  })

  it('deneme cümlesinde yön notu ister, kayda bir şey koymaz', () => {
    const anlama = soruCoz('TYT denemesinde Türkçe 32 doğru 6 yanlış')
    expect(anlama.yanlisYer).toBe('deneme')
    expect(anlama.satirlar).toHaveLength(0)
  })
})

describe('canliAnlamaCikar — deneme kipi', () => {
  it('ders ders doğru/yanlış ve hesaplanan toplam net verir', () => {
    const anlama = denemeCoz('Türkçe 32 doğru 6 yanlış')
    const turkce = anlama.satirlar.find((s) => s.anahtar === 'deneme:turkce')
    expect(turkce?.ad).toBe('Türkçe')
    expect(etiketler(turkce)).toEqual(['32D', '6Y'])
    const toplam = anlama.satirlar.find((s) => s.ozet)
    expect(etiketler(toplam)).toEqual(['30,5 net'])
  })

  it('söylenmiş toplam net, hesaplanandan önce gelir', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: { sablonId: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 0 }], toplamNet: 87.25 },
      anlasilmayan: [],
    }
    const anlama = canliAnlamaCikar(cozum, { kip: 'deneme', sablonlar: SABLONLAR })
    expect(etiketler(anlama.satirlar.find((s) => s.ozet))).toEqual(['87,25 net'])
  })

  it('toplu fen/sosyal sonucu ayrı satırdır', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: { sablonId: 'tyt', dersler: [], toplu: [{ grup: 'fen', dogru: 12, yanlis: 4 }], toplamNet: null },
      anlasilmayan: [],
    }
    const anlama = canliAnlamaCikar(cozum, { kip: 'deneme', sablonlar: SABLONLAR })
    const fen = anlama.satirlar.find((s) => s.anahtar === 'toplu:fen')
    expect(fen?.ad).toBe('Fen (toplu)')
    expect(etiketler(fen)).toEqual(['12D', '4Y'])
    expect(etiketler(anlama.satirlar.find((s) => s.ozet))).toEqual(['11 net'])
  })

  it('çözülemeyen parçayı yalnız işaret eder, ham metni taşımaz', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: { sablonId: 'tyt', dersler: [], toplamNet: null },
      anlasilmayan: ['şunu bunu'],
    }
    const anlama = canliAnlamaCikar(cozum, { kip: 'deneme', sablonlar: SABLONLAR })
    expect(anlama.eksikVar).toBe(true)
    expect(JSON.stringify(anlama)).not.toContain('şunu bunu')
    expect(canliAnlamaBosMu(anlama)).toBe(true)
  })
})

describe('poz sırası', () => {
  it('her poz maskot listesinde var ve tekrar etmiyor', () => {
    for (const poz of CANLI_POZLAR) expect(MASKOT_POZLARI).toContain(poz)
    expect(new Set(CANLI_POZLAR).size).toBe(CANLI_POZLAR.length)
  })

  it('hareketli pozlar alınmadı', () => {
    for (const hareketli of ['ziplayan', 'takla', 'dans', 'sevinen', 'kahkaha', 'kitapli'] as const) {
      expect(CANLI_POZLAR).not.toContain(hareketli)
    }
  })

  it('liste bitince başa döner', () => {
    expect(canliPoz(0)).toBe(CANLI_POZLAR[0])
    expect(canliPoz(CANLI_POZLAR.length)).toBe(CANLI_POZLAR[0])
    expect(canliPoz(CANLI_POZLAR.length + 2)).toBe(CANLI_POZLAR[2])
  })

  it('başı büyük çıkan oturan/çömelen pozlar listede yok (ölçüm 2026-12-12)', () => {
    for (const oturan of ['yazan', 'laptoplu', 'abakuslu', 'buyutecli', 'cantali', 'supuren'] as const) {
      expect(CANLI_POZLAR).not.toContain(oturan)
    }
  })

  it('hiza telafisi küçük: baş tuvalde en çok 20 px kayar, ayak tabanı tuvalden taşmaz', () => {
    for (const { x, y } of CANLI_POZ_HIZASI) {
      expect(Math.abs(x)).toBeLessThanOrEqual(20)
      expect(Math.abs(y)).toBeLessThanOrEqual(20)
      // Bütün pozların tabanı y 248'de; aşağı kaydırma 8 px'i geçerse ayak kesilir.
      expect(y).toBeLessThanOrEqual(8)
    }
  })

  it('kaydırma kutu yüzdesiyle yazılır, referans poz kaydırılmaz', () => {
    expect(pozKaydirmasi('kahveli')).toBe('none')
    expect(pozKaydirmasi('bitkili')).toBe('translate(-2.73%, -4.3%)')
    expect(pozKaydirmasi('yazan')).toBe('none')
  })

  it('ardışık iki adım hep farklı poz (liste sonundan başa dönüş dahil)', () => {
    for (let adim = 0; adim < CANLI_POZLAR.length * 2; adim++) {
      expect(canliPoz(adim + 1)).not.toBe(canliPoz(adim))
    }
  })

  it('yeni dinleme, az önce görünen pozun bir sonrasıyla açılır (Duraklat → mikrofon)', () => {
    expect(acilisPozAdimi(null)).toBe(0)
    for (const son of [0, 1, CANLI_POZLAR.length - 1, 23]) {
      expect(canliPoz(acilisPozAdimi(son))).not.toBe(canliPoz(son))
    }
  })
})

describe('dinlerken yarım cümle', () => {
  const dinlerken = (metin: string) => yarimCumleyiKoru(soruCoz(metin), soruCoz(sonSozcuguAt(metin)))

  it('son sözcüğü atar, boşlukları kırpar', () => {
    expect(sonSozcuguAt('Matematik 40 soru 30 ')).toBe('Matematik 40 soru')
    expect(sonSozcuguAt('Matematik')).toBe('')
    expect(sonSozcuguAt('')).toBe('')
  })

  it('etiketi gelmemiş sayı çipi düşürmez', () => {
    // Tam metinde Matematik düşüyor (etiketsiz 30); kart onu yerinde tutar.
    expect(soruCoz('Matematik 40 soru 30').satirlar).toHaveLength(0)
    const anlama = dinlerken('Matematik 40 soru 30')
    expect(anlama.satirlar.map((s) => s.anahtar)).toEqual(['soru:Matematik'])
    expect(etiketler(anlama.satirlar[0])).toEqual(['40 soru'])

    const devam = dinlerken('Matematik 40 soru 30 doğru 5')
    expect(etiketler(devam.satirlar[0])).toEqual(['40 soru', '30D'])
  })

  it('son sözcük bir şeyi tamamladıysa tam çözüm kalır', () => {
    const anlama = dinlerken('Matematik 40 soru 30 doğru')
    expect(etiketler(anlama.satirlar[0])).toEqual(['40 soru', '30D'])
  })
})

describe('canliCozumSec — iki sözcüklü yarım kuyruk', () => {
  it('sondaki etiketsiz sayı + dolgu kuyruğunu atar', () => {
    expect(yarimKuyruguAt('Matematik 40 soru 30 tane')).toBe('Matematik 40 soru')
    expect(yarimKuyruguAt('Matematik 40 soru yirmi beş')).toBe('Matematik 40 soru')
    expect(yarimKuyruguAt('Matematik 40 soru 30 da')).toBe('Matematik 40 soru')
    expect(yarimKuyruguAt('Matematik 40 soru')).toBe('Matematik 40 soru')
  })

  it('"30 tane", "yirmi beş", "30 da" anında çip düşmez', () => {
    for (const metin of [
      'Matematik 40 soru 30 tane',
      'Matematik 40 soru yirmi beş',
      'Matematik 40 soru 30 da',
      'Matematik 40 soru 30 doğ',
    ]) {
      const satir = canliCozumSec(metin, soruCoz).satirlar.find((s) => s.ders === 'Matematik')
      expect(etiketler(satir), metin).toEqual(['40 soru'])
    }
  })

  it('etiketsiz sayı var olan dersin toplamını bir an şişirmez', () => {
    expect(etiketler(soruCoz('Matematik 40 soru. Matematik 30').satirlar[0])).toEqual(['70 soru'])
    const satir = canliCozumSec('Matematik 40 soru. Matematik 30', soruCoz).satirlar.find(
      (s) => s.ders === 'Matematik',
    )
    expect(etiketler(satir)).toEqual(['40 soru'])
  })

  it('tamamlanan sayı ve yeni ders hemen görünür', () => {
    const dogru = canliCozumSec('Matematik 40 soru 30 doğru', soruCoz).satirlar.find(
      (s) => s.ders === 'Matematik',
    )
    expect(etiketler(dogru)).toEqual(['40 soru', '30D'])
    const yeni = canliCozumSec('Matematik 40 soru Türkçe 30', soruCoz)
    expect(yeni.satirlar.some((s) => s.ders === 'Türkçe')).toBe(true)
    expect(etiketler(canliCozumSec('Matematik 40', soruCoz).satirlar[0])).toEqual(['40 soru'])
  })
})

describe('canliSirayiKoru', () => {
  it('çipler ilk görüldükleri sırada kalır, yeni ders sona eklenir', () => {
    const ilk = canliSirayiKoru([], soruCoz('kimya 30 soru'))
    expect(ilk.sira).toEqual(['soru:Kimya'])
    const ikinci = canliSirayiKoru(ilk.sira, soruCoz('kimya 30 soru matematik 40 soru'))
    // Çözücü Matematik'i öne alır; kartta Kimya yerinde kalır.
    expect(ikinci.anlama.satirlar.map((s) => s.anahtar)).toEqual([
      'soru:Kimya',
      'soru:Matematik',
      'soru:toplam',
    ])
  })

  it('dinlemiyorken (unut) silinen ders sıradan düşer, yeniden yazılınca sona eklenir', () => {
    const ilk = canliSirayiKoru([], soruCoz('Kimya 20 soru Matematik 30 soru'))
    const silindi = canliSirayiKoru(ilk.sira, soruCoz('Matematik 30 soru'), true)
    expect(silindi.sira).toEqual(['soru:Matematik'])
    const geri = canliSirayiKoru(silindi.sira, soruCoz('Matematik 30 soru Kimya 15 soru'), true)
    expect(geri.anlama.satirlar.filter((s) => !s.ozet).map((s) => s.ders)).toEqual([
      'Matematik',
      'Kimya',
    ])
  })

  it('siraAyniMi', () => {
    expect(siraAyniMi(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(siraAyniMi(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(siraAyniMi(['a'], ['a', 'b'])).toBe(false)
  })

  it('düşen ders sıradan silinmez: geri gelince eski yerine oturur', () => {
    const sira = ['soru:Kimya', 'soru:Matematik']
    const sonuc = canliSirayiKoru(sira, soruCoz('matematik 40 soru'))
    expect(sonuc.sira).toEqual(sira)
  })
})

describe('degerOkunusu', () => {
  it('D/Y kısaltmasını açar', () => {
    expect(degerOkunusu({ alan: 'dogru', sayi: 20 })).toBe('20 doğru')
    expect(degerOkunusu({ alan: 'yanlis', sayi: 6 })).toBe('6 yanlış')
    expect(degerOkunusu({ alan: 'toplam', sayi: 40 })).toBe('40 soru')
  })
})
