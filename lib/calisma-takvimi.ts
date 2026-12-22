import { haftaKodu, haftalikOzetHesapla, type YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'
import type { PaylasilanDeneme } from './bulut/arayuzler/arkadas'
import { TUR_ADLARI } from './deneme-liste'
import { haftaGunleriniCikar, type HaftaGunu } from './hafta-karti'
import { denemeOzeti, netYaz, trendSerisi, yuvarla } from './hesap'
import { AY_ADLARI } from './ozet'
import type { Deneme, Sablon } from './types'
import { gunKaydir, tariheCevir } from './utils'

/**
 * Sayfam'daki çalışma takvimi ve altındaki deneme gidişatı.
 *
 * Takvim ayı değil son beş hafta: ayın başında ekran boş kalırdı. Deneme
 * gidişatı takvimden bağımsız: her hafta denemeye girmeyen öğrencinin son neti
 * takvimin dışında kalsa da görünmeli (kullanıcı istedi, 2026-12-10).
 */
export const TAKVIM_HAFTASI = 5
/** Grafikte en çok son beş deneme: çok denemede çizgi sıkışıyordu (kullanıcı istedi, 2026-12-18). */
export const GIDISAT_DENEMESI = 5

export type TakvimGunu = HaftaGunu & { iso: string; gelecek: boolean }

/**
 * Pazartesiden başlayan 35 gün, son satır bu hafta. Sayılar sıralamanın
 * özetinden (`hafta-karti.ts`teki gerekçe). `buHafta`: buluttakiyle
 * birleştirilmiş bu hafta.
 */
export function takvimGunleri(veri: YerelOzetVerisi, bugunIso: string, buHafta: readonly HaftaGunu[]): TakvimGunu[] {
  const pazartesi = haftaKodu(bugunIso)
  return Array.from({ length: TAKVIM_HAFTASI }, (_, h) => {
    const kod = gunKaydir(pazartesi, (h - TAKVIM_HAFTASI + 1) * 7)
    const gunler = kod === pazartesi ? buHafta : haftaGunleriniCikar(haftalikOzetHesapla(veri, kod, '').gunler)
    return gunler.map((g, i) => {
      const iso = gunKaydir(kod, i)
      return { ...g, iso, gelecek: iso > bugunIso }
    })
  }).flat()
}

/** Soru ya da süre kaydı olan gün. */
export const calisildiMi = (g: HaftaGunu): boolean => g.soru > 0 || g.sure > 0

export type Ton = 0 | 1 | 2 | 3

/**
 * Takvim kutularının tonu: soru çözülen günler öğrencinin kendi beş haftasına
 * göre azdan çoğa üçe bölünür. En çoğa oranlanmıyor: tek bir deneme kampı günü
 * öteki bütün günleri soluk bırakırdı. Yalnız süresi olan gün en açık ton.
 */
export function gunTonlari(gunler: readonly HaftaGunu[]): Ton[] {
  const sirali = gunler.map((g) => g.soru).filter((n) => n > 0).sort((a, b) => a - b)
  const esik = (pay: number) => sirali[Math.floor((sirali.length * pay) / 3)] ?? 0
  const [orta, cok] = [esik(1), esik(2)]
  return gunler.map((g) => {
    if (g.soru <= 0) return g.sure > 0 ? 1 : 0
    return g.soru >= cok ? 3 : g.soru >= orta ? 2 : 1
  })
}

export type DenemeGidisati = {
  sablonId: string
  /** "TYT"; aynı türde iki şablon kullanılmışsa tam adı ("AYT Sayısal"). */
  ad: string
  sonNet: number
  /** Aynı türün bir önceki denemesine göre; tek denemede `null`. */
  fark: number | null
  /** Son en çok `GIDISAT_DENEMESI` deneme, eskiden yeniye. */
  noktalar: { iso: string; net: number }[]
}

/**
 * Tür tür son netler; TYT başta, gerisi son tarihe göre. Türler karışmaz: soru
 * sayıları farklı, netleri aynı çizgiye girmez. Şablonu silinmiş denemenin
 * neti hesaplanamaz, atlanır.
 */
export function denemeGidisatlari(denemeler: readonly Deneme[], sablonlar: readonly Sablon[]): DenemeGidisati[] {
  const dolu = sablonlar.filter((s) => denemeler.some((d) => d.sablonId === s.id))
  const tyt = (s: Sablon) => Number(s.tur === 'tyt')
  return dolu
    .map((s) => {
      const seri = trendSerisi(denemeler.filter((d) => d.sablonId === s.id), s)
      const son = seri[seri.length - 1]!
      const onceki = seri[seri.length - 2]
      const kisaYeter = s.hazir && s.tur !== 'okul' && dolu.filter((x) => x.tur === s.tur).length === 1
      return {
        sablon: s,
        sonTarih: son.deneme.tarih,
        gidisat: {
          sablonId: s.id,
          ad: kisaYeter ? TUR_ADLARI[s.tur] : s.ad,
          sonNet: son.toplamNet,
          fark: onceki ? yuvarla(son.toplamNet - onceki.toplamNet) : null,
          noktalar: seri.slice(-GIDISAT_DENEMESI).map((n) => ({ iso: n.deneme.tarih, net: n.toplamNet })),
        },
      }
    })
    .sort((a, b) => tyt(b.sablon) - tyt(a.sablon) || b.sonTarih.localeCompare(a.sonTarih))
    .map((x) => x.gidisat)
}

/**
 * Arkadaşın paylaştığı netlerden kartın satırları (Sayfam'daki Denemelerim'in
 * aynısı). Fark, paylaşılan son iki denemeden.
 */
export function paylasilandanGidisat(liste: readonly PaylasilanDeneme[]): DenemeGidisati[] {
  return liste
    .filter((p) => p.noktalar.length > 0)
    .map((p) => {
      const son = p.noktalar[p.noktalar.length - 1]!
      const onceki = p.noktalar[p.noktalar.length - 2]
      return {
        sablonId: p.tur,
        ad: TUR_ADLARI[p.tur],
        sonNet: son.net,
        fark: onceki ? yuvarla(son.net - onceki.net) : null,
        noktalar: p.noktalar.slice(-GIDISAT_DENEMESI),
      }
    })
}

/** Gün → o günün denemesi. Aynı gün birden çoksa son girilen (kayıt sırası). */
export function denemeGunleri(
  denemeler: readonly Deneme[],
  sablonlar: readonly Sablon[],
): Map<string, { tur: string; net: number }> {
  const gunler = new Map<string, { tur: string; net: number }>()
  for (const d of denemeler) {
    const s = sablonlar.find((x) => x.id === d.sablonId)
    if (s) gunler.set(d.tarih, { tur: TUR_ADLARI[s.tur], net: denemeOzeti(d, s).toplamNet })
  }
  return gunler
}

/**
 * Çizginin noktaları: x eşit aralıklı, son deneme sağ uçta; y kendi en düşük ve
 * en yükseğine göre. Tek deneme ya da hiç değişmeyen net ortada durur.
 */
export function cizgiNoktalari(netler: readonly number[], en: number, boy: number, pay: number): { x: number; y: number }[] {
  const enAz = Math.min(...netler)
  const aralik = Math.max(...netler) - enAz
  return netler.map((n, i) => ({
    x: netler.length === 1 ? en - pay : pay + (i / (netler.length - 1)) * (en - 2 * pay),
    y: aralik === 0 ? boy / 2 : boy - pay - ((n - enAz) / aralik) * (boy - 2 * pay),
  }))
}

/** "78,5": dar kutuya sığsın diye sondaki sıfırlar yazılmaz. */
export const netKisa = (net: number): string => netYaz(net).replace(/,00$|(?<=,\d)0$/, '')

/** "6 Ara"; başka yıldansa "6 Ara 2025". */
export function kisaTarih(iso: string, bugunIso: string): string {
  const t = tariheCevir(iso)
  const gun = `${t.getDate()} ${AY_ADLARI[t.getMonth()]!.slice(0, 3)}`
  return iso.slice(0, 4) === bugunIso.slice(0, 4) ? gun : `${gun} ${iso.slice(0, 4)}`
}
