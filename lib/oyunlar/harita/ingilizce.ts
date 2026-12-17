import { ingilizceCumleOyunu } from './ingilizce-cumle'
import { ingilizceGramerOyunu } from './ingilizce-gramer'
import type { HaritaOyunu, HaritaTur } from './tip'

let yuklenen: Promise<readonly HaritaTur[]> | undefined

export function ingilizceKelimeHavuzu(): Promise<readonly HaritaTur[]> {
  return yuklenen ??= Promise.all([
    import('./veri/ingilizce/kelimeler-0.json'),
    import('./veri/ingilizce/kelimeler-1.json'),
    import('./veri/ingilizce/kelimeler-2.json'),
    import('./veri/ingilizce/kelimeler-3.json'),
    import('./veri/ingilizce/kelimeler-4.json'),
    import('./veri/ingilizce/kelimeler-5.json'),
    import('./veri/ingilizce/kelimeler-6.json'),
    import('./veri/ingilizce/kelimeler-7.json'),
    import('./veri/ingilizce/kelimeler-8.json'),
    import('./veri/ingilizce/kelimeler-9.json'),
  ]).then((dosyalar) => {
    const satirlar = dosyalar.flatMap(({ default: satirlar }) => satirlar) as [string, string, number, number, number][]
    return satirlar.map(([kelime, turkce, ...digerleri], sira): HaritaTur => {
      const secenekler = [satirlar[sira], ...digerleri.map((id) => satirlar[id])]
      return {
        kimlik: kelime,
        tur: 'sec',
        tekSecim: true,
        soru: 'Türkçe karşılığını seç.',
        baglam: kelime,
        aciklama: `${kelime} = ${turkce}`,
        parcalar: secenekler.map(([karsilik, ad]) => ({ id: ad, ad, karsilik })),
        dogru: [turkce],
        zorluk: sira < 1500 ? 1 : sira < 4500 ? 2 : 3,
        tersCeviri: {
          soru: 'İngilizce karşılığını seç.',
          baglam: turkce,
          parcalar: secenekler.map(([ad, karsilik]) => ({ id: ad, ad, karsilik })),
          dogru: [kelime],
        },
      }
    })
  }).catch((hata: unknown) => {
    // Geçici ağ / parça hatasında öğrenci kapanıp açmadan tekrar deneyebilir.
    yuklenen = undefined
    throw hata
  })
}

const kelimeOyunu: HaritaOyunu = {
  id: 'harita-ingilizce-kelime',
  ad: 'İngilizce Kelime Testi',
  ders: 'ingilizce',
  aciklama: 'Kelimenin karşılığına dokun, sıradaki soru otomatik gelsin. Yanlışta doğru şıkkı ve dokunduğun kelimenin karşılığını görürsün. Tur sınırı yok, istediğin an çıkabilirsin.',
  konular: [...ingilizceGramerOyunu.konular],
  turlar: [],
  havuzYukle: ingilizceKelimeHavuzu,
  kelimeTekrari: true,
  sunum: 'kelime',
  kaynak: {
    ad: 'Kelime ve çeviri kaynakları',
    url: '/lisanslar/ingilizce-kelimeler/index.html',
  },
}

export const ingilizceOyunlari: readonly HaritaOyunu[] = [kelimeOyunu, ingilizceCumleOyunu, ingilizceGramerOyunu]
