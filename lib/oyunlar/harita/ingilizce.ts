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
  ]).then((dosyalar) => dosyalar.flatMap(({ default: satirlar }) => satirlar)
    .map(([kelime, ipucu, ...digerleri], sira): HaritaTur => ({
      kimlik: kelime,
      tur: 'sec',
      tekSecim: true,
      soru: 'Tanıma uyan İngilizce kelimeyi bul.',
      baglam: ipucu,
      aciklama: `Doğru kelime: ${kelime}. Tanımı bir kez daha oku ve kelimeyi sesli söyle.`,
      parcalar: [kelime, ...digerleri].map((ad) => ({ id: ad, ad })),
      dogru: [kelime],
      zorluk: sira < 1500 ? 1 : sira < 4500 ? 2 : 3,
    }))).catch((hata: unknown) => {
    // Geçici ağ / parça hatasında öğrenci kapanıp açmadan tekrar deneyebilir.
    yuklenen = undefined
    throw hata
  })
}

const kelimeOyunu: HaritaOyunu = {
  id: 'harita-ingilizce-kelime',
  ad: 'İngilizce Kelime',
  ders: 'ingilizce',
  aciklama: 'İngilizce tanımı oku, doğru kelimeyi bul. 10.000 kelimelik havuzda sık kelimelerden başla; yanlışlarını daha erken, doğrularını daha seyrek gör.',
  konular: [...ingilizceGramerOyunu.konular],
  turlar: [],
  havuzYukle: ingilizceKelimeHavuzu,
  kelimeTekrari: true,
  kaynak: {
    ad: 'Kelime ve tanım kaynakları',
    url: '/lisanslar/ingilizce-kelimeler/index.html',
  },
}

export const ingilizceOyunlari: readonly HaritaOyunu[] = [kelimeOyunu, ingilizceGramerOyunu]
