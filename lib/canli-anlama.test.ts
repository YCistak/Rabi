import { describe, expect, it } from 'vitest'
import {
  CANLI_POZLAR,
  canliAnlamaBosMu,
  canliAnlamaCikar,
  canliPoz,
  degerEtiketi,
  taslakBirlestir,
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
})
