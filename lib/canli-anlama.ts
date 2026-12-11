/**
 * "Rabi'ye anlat" sohbetinde canlı anlama kartının saf mantığı.
 *
 * Kullanıcı dikte ederken ham metin gösterilmez (kullanıcı kararı, 2026-12-11);
 * onun yerine yazı kutusundaki taslak + o anki ara metin birlikte çözülür ve
 * Rabi'nin anladıkları satır satır görünür. Bu dosya çözümden gösterilecek
 * satırları çıkarır (her satırın kararlı bir anahtarı var: kart yalnız yeni
 * çipi ve değişen sayıyı canlandırır) ve dinlerken dönen poz sırasını tutar. Kart yalnız önizlemedir:
 * birikime ya da depoya hiçbir şey yazmaz.
 */

import { net, netYaz } from './hesap'
import type { MaskotPozu } from './maskot'
import type { SesliCozum, SesliKip } from './sesli-giris'
import { soyleyisSec } from './sesli-acilis-havuzu'
import { TOPLU_GRUP_ADI } from './toplu-grup'
import type { Sablon } from './types'

export type CanliAlan = 'toplam' | 'dogru' | 'yanlis' | 'net'

export type CanliDeger = { alan: CanliAlan; sayi: number }

export type CanliSatir = {
  /** Kart içinde kararlı kimlik: aynı ders her çözümde aynı anahtarı alır, çip yeniden girmez. */
  anahtar: string
  ad: string
  /** Ders rengi için kanonik ders adı; toplu grup ve toplam satırında `null`. */
  ders: string | null
  degerler: CanliDeger[]
  /** Toplam satırı (toplam soru ya da toplam net); kartta ayrı, sakin durur. */
  ozet?: boolean
}

export type CanliAnlama = {
  satirlar: CanliSatir[]
  /** Çözülemeyen parça var: kart ham metni değil, küçük bir ipucu gösterir. */
  eksikVar: boolean
  /** Anlatılan şey öteki ekranın işi (`SesliCozum.yanlisYer`). */
  yanlisYer: 'deneme' | 'soru' | null
}

/** Satırlardaki her sayı; boş cümlede ders satırı yok demektir. */
export function canliAnlamaBosMu(anlama: CanliAnlama): boolean {
  return anlama.satirlar.length === 0
}

/**
 * Yazı kutusundaki taslağa yeni söyleneni ekler. Taslağın içi (kullanıcının
 * klavyeyle düzelttiği satır sonları dahil) olduğu gibi kalır; ek yalnız bir
 * boşlukla sona gelir.
 */
export function taslakBirlestir(taslak: string, ek: string): string {
  const bas = taslak.replace(/\s+$/u, '')
  const son = ek.trim()
  if (!bas) return son
  if (!son) return bas
  return `${bas} ${son}`
}

function dersAdi(sablonlar: Sablon[], sablonId: string, dersId: string): string {
  const sablon = sablonlar.find((s) => s.id === sablonId)
  return sablon?.dersler.find((d) => d.id === dersId)?.ad ?? dersId
}

/** Çözümden kartta gösterilecek satırlar. Kip sınırı çözücüde; burada yalnız çizilecek liste kurulur. */
export function canliAnlamaCikar(
  cozum: SesliCozum,
  secenek: { kip: SesliKip; sablonlar: Sablon[] },
): CanliAnlama {
  const satirlar: CanliSatir[] = []

  if (secenek.kip !== 'deneme') {
    for (const s of cozum.sorular) {
      const degerler: CanliDeger[] = []
      if (s.toplam > 0) degerler.push({ alan: 'toplam', sayi: s.toplam })
      if (s.dogru > 0) degerler.push({ alan: 'dogru', sayi: s.dogru })
      if (s.yanlis > 0) degerler.push({ alan: 'yanlis', sayi: s.yanlis })
      satirlar.push({ anahtar: `soru:${s.ders}`, ad: s.ders, ders: s.ders, degerler })
    }
    if (cozum.sorular.length > 1) {
      const toplam = cozum.sorular.reduce((t, s) => t + s.toplam, 0)
      if (toplam > 0) {
        satirlar.push({
          anahtar: 'soru:toplam',
          ad: 'Toplam',
          ders: null,
          degerler: [{ alan: 'toplam', sayi: toplam }],
          ozet: true,
        })
      }
    }
  }

  const deneme = cozum.deneme
  if (secenek.kip !== 'soru' && deneme) {
    const sablon = secenek.sablonlar.find((s) => s.id === deneme.sablonId)
    const katsayi = sablon?.yanlisKatsayi ?? 4
    let hesaplananNet = 0
    for (const d of deneme.dersler) {
      const ad = dersAdi(secenek.sablonlar, deneme.sablonId, d.dersId)
      satirlar.push({
        anahtar: `deneme:${d.dersId}`,
        ad,
        ders: ad,
        degerler: [
          { alan: 'dogru', sayi: d.dogru },
          { alan: 'yanlis', sayi: d.yanlis },
        ],
      })
      hesaplananNet += net(d.dogru, d.yanlis, katsayi)
    }
    for (const t of deneme.toplu ?? []) {
      satirlar.push({
        anahtar: `toplu:${t.grup}`,
        ad: `${TOPLU_GRUP_ADI[t.grup]} (toplu)`,
        ders: null,
        degerler: [
          { alan: 'dogru', sayi: t.dogru },
          { alan: 'yanlis', sayi: t.yanlis },
        ],
      })
      hesaplananNet += net(t.dogru, t.yanlis, katsayi)
    }
    const dersVar = deneme.dersler.length > 0 || (deneme.toplu?.length ?? 0) > 0
    // Söylenen toplam net önce gelir; söylenmediyse ders ders hesaplanan net gösterilir.
    const toplamNet = deneme.toplamNet ?? (dersVar ? Math.round(hesaplananNet * 100) / 100 : null)
    if (toplamNet !== null) {
      satirlar.push({
        anahtar: 'deneme:net',
        ad: 'Toplam net',
        ders: null,
        degerler: [{ alan: 'net', sayi: toplamNet }],
        ozet: true,
      })
    }
  }

  const eksikVar =
    cozum.anlasilmayan.length > 0 ||
    (cozum.denemedeYok?.length ?? 0) > 0 ||
    (cozum.fazlaSoru?.length ?? 0) > 0

  return { satirlar, eksikVar, yanlisYer: cozum.yanlisYer ?? null }
}

/**
 * Metnin son sözcüğü atılmış hâli. Dinlerken cümle yarımdır: "Matematik 40
 * soru 30" derken "doğru" henüz gelmemiştir ve etiketsiz `30` bütün satırı
 * düşürür; bir sonraki ara metinde çip yeniden doğar (kart zıplıyordu).
 */
export function sonSozcuguAt(metin: string): string {
  return metin.trimEnd().replace(/\s*\S+$/u, '')
}

/**
 * Dinlerken yarım cümle koruması: tam metnin çözümü, son sözcük atılınca
 * görünen bir ders satırını düşürüyorsa yarım sözcük yüzündendir; o anlık son
 * sözcüksüz çözüm gösterilir. Satır düşmüyorsa (yeni sayı bir şeyi tamamladı)
 * tam çözüm kalır. Yalnız dinlerken kullanılır: duraklayınca kart, gönderimde
 * çözülecek metnin kendisini gösterir.
 */
export function yarimCumleyiKoru(tam: CanliAnlama, sonSozcuksuz: CanliAnlama): CanliAnlama {
  const tamdakiler = new Set(tam.satirlar.map((s) => s.anahtar))
  const dustu = sonSozcuksuz.satirlar.some((s) => !s.ozet && !tamdakiler.has(s.anahtar))
  return dustu ? sonSozcuksuz : tam
}

/**
 * Çipler ilk görüldükleri sırada kalır: çözücü dersleri katalog sırasına
 * dizer; "Kimya… Matematik…" anlatılınca Matematik öne geçip duran çipleri
 * itiyordu. Yeni ders sona eklenir, toplam satırları en sonda durur. Dönen
 * `sira` bir sonraki çözümde `oncekiSira` olarak verilir.
 */
export function canliSirayiKoru(
  oncekiSira: readonly string[],
  anlama: CanliAnlama,
): { anlama: CanliAnlama; sira: string[] } {
  const dersler = anlama.satirlar.filter((s) => !s.ozet)
  const ozetler = anlama.satirlar.filter((s) => s.ozet)
  const yer = (anahtar: string) => {
    const i = oncekiSira.indexOf(anahtar)
    return i === -1 ? Number.POSITIVE_INFINITY : i
  }
  // `sort` kararlı: yeni gelenler çözücünün kendi sırasıyla sona dizilir.
  const sirali = [...dersler].sort((a, b) => yer(a.anahtar) - yer(b.anahtar))
  const sira = [...oncekiSira]
  for (const s of sirali) if (!sira.includes(s.anahtar)) sira.push(s.anahtar)
  return { anlama: { ...anlama, satirlar: [...sirali, ...ozetler] }, sira }
}

/** Ekran okuyucu için tam okunuş: "20D" "20 de" diye okunmasın. */
export function degerOkunusu(deger: CanliDeger): string {
  switch (deger.alan) {
    case 'dogru':
      return `${deger.sayi} doğru`
    case 'yanlis':
      return `${deger.sayi} yanlış`
    default:
      return degerEtiketi(deger)
  }
}

/** Kartta bir sayının yazılışı: "40 soru", "20D", "6Y", "87,5 net". */
export function degerEtiketi(deger: CanliDeger): string {
  switch (deger.alan) {
    case 'toplam':
      return `${deger.sayi} soru`
    case 'dogru':
      return `${deger.sayi}D`
    case 'yanlis':
      return `${deger.sayi}Y`
    case 'net':
      return `${netYaz(deger.sayi, ondalikBasamak(deger.sayi))} net`
  }
}

/** "87", "87,5", "87,25": gereksiz sıfır yazılmasın. */
function ondalikBasamak(sayi: number): number {
  if (Number.isInteger(sayi)) return 0
  return Number.isInteger(Math.round(sayi * 100) / 10) ? 1 : 2
}

/*
  Davet ve ipucu metinleri tek cümle değil, `sesli-acilis-havuzu.ts`teki
  havuzdan pencerenin tohumuyla seçilir (Rabi tek düze konuşmasın, kullanıcı
  istedi 2026-12-11). Tohum sohbet boyunca sabit: kart render'da titremez.
*/

/** Hiçbir şey anlaşılmamışken kartta Rabi'nin kısa daveti. */
export function bosDavet(kip: SesliKip | undefined, tohum = 0): string {
  return soyleyisSec(kip === 'deneme' ? 'denemeDavet' : 'soruDavet', tohum)
}

/** Yazarken kutudan henüz ders ve sayı çıkmadıysa. */
export function yaziBosNotu(tohum = 0): string {
  return soyleyisSec('yaziBos', tohum)
}

/** Çözülemeyen parça varken: ham metni değil, sakin bir not. */
export function eksikIpucu(tohum = 0): string {
  return soyleyisSec('eksik', tohum)
}

/** Anlatılan şey öteki ekranın işiyse kartta küçük yön notu. */
export function yanlisYerIpucu(yanlisYer: 'deneme' | 'soru' | null, tohum = 0): string | null {
  if (yanlisYer === 'deneme') return soyleyisSec('yanlisYerDeneme', tohum)
  if (yanlisYer === 'soru') return soyleyisSec('yanlisYerSoru', tohum)
  return null
}

/**
 * Dinlerken dönen sakin pozlar. Hepsi aynı 256'lık tuvalde, aynı boyda ve
 * tabanda (y 8–248) duruyor; kutuda alttan hizalı çapraz solmayla geçince Rabi
 * yerinden oynamaz. Zıplayan, dans eden, kupa kaldıran gibi hareketliler ve
 * kadrajı yatay olan `kitapli` alınmadı.
 */
export const CANLI_POZLAR: readonly MaskotPozu[] = [
  'kahveli',
  'dusunen',
  'yazan',
  'defterli',
  'laptoplu',
  'okuyan',
  'abakuslu',
  'saatli',
  'buyutecli',
  'bitkili',
]

/** Bir pozun ekranda kalma süresi. */
export const POZ_SURESI_MS = 3600

/** Canlı anlama en çok bu aralıkla yeniden çözülür (ara metin saniyede birkaç kez akıyor). */
export const CANLI_COZUM_ARALIGI_MS = 200

/** `adim`'ıncı poz; liste bitince başa döner. */
export function canliPoz(adim: number): MaskotPozu {
  const n = CANLI_POZLAR.length
  return CANLI_POZLAR[((adim % n) + n) % n]
}
