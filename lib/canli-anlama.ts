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
 * tam çözüm kalır. `degisenDe` açıkken var olan satırın sayısı değişse de
 * kesik çözüm seçilir: metin etiketsiz sayıyla bitiyorsa o sayı hiçbir şeyi
 * tamamlamamıştır ("Matematik 40 soru. Matematik 30" bir an 70 soru oluyordu).
 * Yalnız dinlerken kullanılır: duraklayınca kart, gönderimde çözülecek metnin
 * kendisini gösterir.
 */
export function yarimCumleyiKoru(
  tam: CanliAnlama,
  sonSozcuksuz: CanliAnlama,
  degisenDe = false,
): CanliAnlama {
  const tamdakiler = new Map(tam.satirlar.map((s) => [s.anahtar, s]))
  const dustu = sonSozcuksuz.satirlar.some((s) => {
    if (s.ozet) return false
    const karsi = tamdakiler.get(s.anahtar)
    if (!karsi) return true
    return degisenDe && JSON.stringify(karsi.degerler) !== JSON.stringify(s.degerler)
  })
  return dustu ? sonSozcuksuz : tam
}

/** Etiketsiz sayı ya da dolgu: tek başına hiçbir satırı tamamlamaz. */
const SAYI_SOZCUKLERI = new Set([
  'sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz',
  'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan', 'yüz',
  'buçuk',
])
const DOLGU_SOZCUKLERI = new Set(['tane', 'da', 'de', 'ta', 'te', 've', 'ile'])

function kuyrukSozcuguMu(sozcuk: string): boolean {
  const s = sozcuk.toLocaleLowerCase('tr-TR').replace(/[.,;:!?]+$/u, '')
  return /^\d+([.,]\d+)?$/u.test(s) || SAYI_SOZCUKLERI.has(s) || DOLGU_SOZCUKLERI.has(s)
}

/**
 * Metnin sonundaki etiketsiz sayı + dolgu kuyruğu atılmış hâli: "Matematik 40
 * soru 30 tane" → "Matematik 40 soru", "… yirmi beş" → "…". Tek sözcük atmak
 * yetmiyordu: "30 tane" ya da "yirmi beş" iki sözcük, ilki kalınca çip yine
 * düşüyordu.
 */
export function yarimKuyruguAt(metin: string): string {
  const sozcukler = metin.trim().split(/\s+/u).filter(Boolean)
  while (sozcukler.length > 0 && kuyrukSozcuguMu(sozcukler[sozcukler.length - 1])) sozcukler.pop()
  return sozcukler.join(' ')
}

/**
 * Dinlerken gösterilecek çözüm. Metin etiketsiz sayı/dolguyla bitiyorsa kuyruk
 * atılır ve kuyruk var olan bir satırı düşürüyor ya da sayısını değiştiriyorsa
 * kesik çözüm gösterilir (yeni ders ekliyorsa tam çözüm: "Türkçe 30" hemen
 * görünür). Son sözcük başka bir şeyse yarım sözcük olabilir: o atılır, kalan
 * kuyruk da atılır ve yalnız satır düşüyorsa kesik çözüm seçilir. Kesik metin
 * tamla aynıysa ikinci çözüm yapılmaz.
 */
export function canliCozumSec(metin: string, coz: (metin: string) => CanliAnlama): CanliAnlama {
  const tam = coz(metin)
  const sozcukler = metin.trim().split(/\s+/u).filter(Boolean)
  if (sozcukler.length === 0) return tam
  const kuyrukla = kuyrukSozcuguMu(sozcukler[sozcukler.length - 1])
  const kesik = kuyrukla ? yarimKuyruguAt(metin) : yarimKuyruguAt(sonSozcuguAt(metin))
  if (kesik === metin.trim()) return tam
  return yarimCumleyiKoru(tam, coz(kesik), kuyrukla)
}

/**
 * Çipler ilk görüldükleri sırada kalır: çözücü dersleri katalog sırasına
 * dizer; "Kimya… Matematik…" anlatılınca Matematik öne geçip duran çipleri
 * itiyordu. Yeni ders sona eklenir, toplam satırları en sonda durur. Dönen
 * `sira` bir sonraki çözümde `oncekiSira` olarak verilir. `unut` açıkken
 * (yazarken, duraklatılmışken) artık görünmeyen ders sıradan düşer: kutudan
 * silinip sonra yeniden yazılan ders eski yerine, öne zıplamasın. Dinlerken
 * unutulmaz: yarım cümlede bir an düşen çip sona kaçmasın.
 */
export function canliSirayiKoru(
  oncekiSira: readonly string[],
  anlama: CanliAnlama,
  unut = false,
): { anlama: CanliAnlama; sira: string[] } {
  const dersler = anlama.satirlar.filter((s) => !s.ozet)
  const ozetler = anlama.satirlar.filter((s) => s.ozet)
  const gorunen = new Set(dersler.map((s) => s.anahtar))
  const temel = unut ? oncekiSira.filter((a) => gorunen.has(a)) : [...oncekiSira]
  const yer = (anahtar: string) => {
    const i = temel.indexOf(anahtar)
    return i === -1 ? Number.POSITIVE_INFINITY : i
  }
  // `sort` kararlı: yeni gelenler çözücünün kendi sırasıyla sona dizilir.
  const sirali = [...dersler].sort((a, b) => yer(a.anahtar) - yer(b.anahtar))
  const sira = [...temel]
  for (const s of sirali) if (!sira.includes(s.anahtar)) sira.push(s.anahtar)
  return { anlama: { ...anlama, satirlar: [...sirali, ...ozetler] }, sira }
}

/** İki sıra aynı mı (gereksiz state güncellemesi olmasın). */
export function siraAyniMi(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i])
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
 * Dinlerken dönen sakin pozlar ve her birinin hiza telafisi (256'lık tuval
 * pikseli; kutuda yüzdeye çevrilir).
 *
 * Neden telafi: üretici (`scripts/maskot-uret.mjs`) her pozu tavşan + nesne
 * kutusuyla aynı boya sığdırıp ortalıyor; tavşanın kendisi ortalanmıyor. Yan
 * nesneli pozda (bitki, harita) baş yana kayar, öne eğilen pozda aşağı iner.
 * Değerler görsellerden ölçüldü (2026-12-12, alfa sınırı + göz bebekleri):
 * baş merkezi (yanak hizasında alfa koşusunun ortası, göz bebeklerinin dikey
 * ortası) `kahveli`deki (128, 104) noktasına taşınır. Ölçek hep 1: bu pozların
 * hepsi ayakta, aynı tuval boyunda, baş genişliği referansın en çok %8 fazlası (yanak hizasında; dönük başta ölçüm şişer, bindirmede aynı boy).
 *
 * Alınmayanlar ve sebebi (ölçüm): oturan/çömelen `yazan`, `laptoplu`,
 * `abakuslu`, `buyutecli`, `cantali` aynı boya büyütüldüğü için başı %10–22
 * büyük; küçültülünce gövdesi 30–45 px havada kalıyor. `supuren` başı 19 px
 * aşağıda ve süpürgeyle hareketli. Zıplayan, dans eden, kupa kaldıran gibi
 * hareketliler, selam veren el sallamalar ve yatay kadrajlı `kitapli` de yok.
 * Görseller elle düzeltilmez (maskot kuralı); hiza yalnız burada.
 */
export const CANLI_POZ_HIZASI = [
  { poz: 'kahveli', x: 0, y: 0 },
  { poz: 'dusunen', x: -6.5, y: 3.5 },
  { poz: 'defterli', x: 0.5, y: 0 },
  { poz: 'bitkili', x: -7, y: -11 },
  { poz: 'okuyan', x: 0, y: -3 },
  { poz: 'elleri-belde', x: -6, y: 7 },
  { poz: 'saatli', x: -8.5, y: -14 },
  { poz: 'basparmak', x: 0.5, y: 0 },
  { poz: 'haritali', x: 18.5, y: -13 },
] as const satisfies readonly { poz: MaskotPozu; x: number; y: number }[]

/** Dönen pozların sırası (ardışık ikisi hep farklı: liste tekrarsız). */
export const CANLI_POZLAR: readonly MaskotPozu[] = CANLI_POZ_HIZASI.map((h) => h.poz)

/**
 * Pozun kutudaki kaydırması (CSS `translate`, kutu boyunun yüzdesi). Görsel
 * kutuyu tam doldurduğu için tuval pikseli / 256 × 100.
 */
export function pozKaydirmasi(poz: MaskotPozu): string {
  const hiza = CANLI_POZ_HIZASI.find((h) => h.poz === poz)
  if (!hiza || (hiza.x === 0 && hiza.y === 0)) return 'none'
  const yuzde = (px: number) => `${Math.round((px / 256) * 10000) / 100}%`
  return `translate(${yuzde(hiza.x)}, ${yuzde(hiza.y)})`
}

/**
 * Yeni dinlemede ilk poz: az önce ekranda kalanın bir sonrası. Duraklat →
 * mikrofon art arda geldiğinde Rabi aynı pozla açılmasın. İlk açılışta baştan.
 */
export function acilisPozAdimi(sonGorunenAdim: number | null): number {
  return sonGorunenAdim === null ? 0 : sonGorunenAdim + 1
}

/** Bir pozun ekranda kalma süresi. */
export const POZ_SURESI_MS = 3600

/** Canlı anlama en çok bu aralıkla yeniden çözülür (ara metin saniyede birkaç kez akıyor). */
export const CANLI_COZUM_ARALIGI_MS = 200

/** `adim`'ıncı poz; liste bitince başa döner. */
export function canliPoz(adim: number): MaskotPozu {
  const n = CANLI_POZLAR.length
  return CANLI_POZLAR[((adim % n) + n) % n]
}
