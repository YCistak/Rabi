import type { Deneme, OkulYili, OsymTest, PuanTuru, Sablon } from './types'
import { obpSonucu, osymNetleri, type ObpSonucu } from './hesap'
import { sablonBul } from './sablonlar'
import {
  SON_VERI_YILI,
  TUR_AGIRLIK,
  eksikOturumuTamamla,
  olcekliNetler,
  sinavPuani,
  yerlestirmePuani,
  type Kapsam,
  type Netler,
} from './puan'
import { siralamaTahmini, type SiralamaSonucu } from './siralama'

/**
 * Deneme(ler)den puan ve sıralama tahmini.
 *
 * Hem sıralama ekranı hem ana sayfa/hedef kartı aynı hesabı kullanıyor;
 * mantık tek yerde durmalı ki ikisi zamanla farklı sayı göstermesin.
 */

export type Tahmin = {
  /** Yalnız denemelerden gelen netler; denemesi olmayan oturumun testi yok. */
  netler: Netler
  /** Soru sayısı gerçek sınavdan farklı olduğu için oranlanan testler. */
  oranlanan: OsymTest[]
  sinavPuani: number
  yerlestirmePuani: number
  siralama: SiralamaSonucu
  /** Puan ve sıra hangi oturumlara göre; ikisi değilse ekran bunu yazmak zorunda. */
  kapsam: Kapsam
}

/**
 * Denemenin hangi tarafta seçilebileceği, şablonun **hangi ÖSYM testlerini
 * kapsadığından** belli oluyor.
 *
 * Seviye tespit sınavları (`tur: 'okul'`) hiçbir tarafa girmiyor (kullanıcı istedi,
 * 2026-12-16): gerçekte öyle bir sınav yok, dersleri AYT testlerine bağlı diye
 * sıralama çıkarmak olmayan bir AYT denemesi uydurmaktı. Netleri istatistikte ve
 * ders karşılaştırmasında sayılmaya devam ediyor.
 */
function testleriniKapsiyorMu(
  deneme: Deneme,
  sablonlar: Sablon[],
  kapsam: 'tyt' | 'ayt' | 'ydt',
  tur: PuanTuru | null = null,
): boolean {
  const sablon = sablonBul(sablonlar, deneme.sablonId)
  if (sablon.tur === 'okul') return false
  return sablon.dersler.some((ders) => {
    if (!ders.osymTesti) return false
    if (kapsam === 'tyt') return ders.osymTesti.startsWith('tyt-')
    if (kapsam === 'ydt') return ders.osymTesti === 'ydt'
    return ders.osymTesti.startsWith('ayt-')
      && (tur === null || Object.prototype.hasOwnProperty.call(TUR_AGIRLIK[tur], ders.osymTesti))
  })
}

export function tytAdaylari(denemeler: Deneme[], sablonlar: Sablon[]): Deneme[] {
  return denemeler.filter((d) => testleriniKapsiyorMu(d, sablonlar, 'tyt'))
}

/**
 * İkinci oturumun adayları: Dil öğrencisinde YDT, ötekilerde AYT denemeleri.
 *
 * Tür verilmeden ikisi tek listedeydi ve ana sayfadaki tahmin en yeniyi
 * alıyordu: sayısalcının son girdiği YDT denemesi "AYT" diye seçilip bütün
 * AYT netleri sıfır sayılıyor, puan gerçeğin çok altına iniyordu — üstelik
 * "AYT seçmedin" uyarısı da çıkmıyordu, çünkü bir deneme seçiliydi. Tür
 * bilinmiyorsa (alan seçilmemiş) ikisi birden listeleniyor.
 */
export function aytAdaylari(
  denemeler: Deneme[],
  sablonlar: Sablon[],
  tur: PuanTuru | null = null,
): Deneme[] {
  return denemeler.filter((d) =>
    tur === 'dil'
      ? testleriniKapsiyorMu(d, sablonlar, 'ydt')
      : tur !== null
        ? testleriniKapsiyorMu(d, sablonlar, 'ayt', tur)
        : testleriniKapsiyorMu(d, sablonlar, 'ayt') || testleriniKapsiyorMu(d, sablonlar, 'ydt'),
  )
}

/** Listedeki en yeni deneme; aynı tarihte son eklenen kayıt öne geçer. */
export function enYeni(denemeler: Deneme[]): Deneme | undefined {
  let son: Deneme | undefined
  for (const deneme of denemeler) {
    if (!son || deneme.tarih.localeCompare(son.tarih) >= 0) son = deneme
  }
  return son
}

/** Elle girilen OBP varsa o kullanılır; yoksa yıl notlarından tahmin edilir. */
export function obpHesapla(
  okulYillari: OkulYili[],
  elleObp: number | null = null,
): ObpSonucu | null {
  return obpSonucu(okulYillari, elleObp)
}

/**
 * Seçilen TYT ve AYT denemesinden tahmin üretir. İkisi de yoksa null döner.
 * Biri eksikse o oturum ötekiyle aynı seviyede sayılır (`eksikOturumuTamamla`).
 */
export function tahminUret({
  tytDenemesi,
  aytDenemesi,
  sablonlar,
  tur,
  obp,
  yil = SON_VERI_YILI,
}: {
  tytDenemesi: Deneme | undefined
  aytDenemesi: Deneme | undefined
  sablonlar: Sablon[]
  tur: PuanTuru
  obp: number | null
  yil?: number
}): Tahmin | null {
  if (!tytDenemesi && !aytDenemesi) return null

  const ham: Netler = {}
  const sablonSorulari: Partial<Record<OsymTest, number>> = {}
  const gorulen = new Set<string>()

  for (const deneme of [tytDenemesi, aytDenemesi]) {
    if (!deneme || gorulen.has(deneme.id)) continue
    gorulen.add(deneme.id)

    const sablon = sablonBul(sablonlar, deneme.sablonId)

    // Soru sayıları önce bu deneme içinde toplanır (TYT Sosyal gibi bloklarda
    // dört ders aynı teste bağlı), sonra birleşik haritaya **yazılır**.
    // Toplanarak yazılsaydı, aynı testi içeren iki deneme seçildiğinde soru
    // sayısı ikiye katlanır ve net yarıya düşerdi.
    const buDenemeninSorulari: Partial<Record<OsymTest, number>> = {}
    for (const ders of sablon.dersler) {
      if (!ders.osymTesti) continue
      buDenemeninSorulari[ders.osymTesti] =
        (buDenemeninSorulari[ders.osymTesti] ?? 0) + ders.soruSayisi
    }

    for (const [test, net] of Object.entries(osymNetleri(deneme, sablon)) as [
      OsymTest,
      number,
    ][]) {
      ham[test] = net
      sablonSorulari[test] = buDenemeninSorulari[test]
    }
  }

  const { netler, oranlanan } = olcekliNetler(ham, sablonSorulari)
  const tam = eksikOturumuTamamla(tur, netler, yil)
  if (tam === null) return null
  const yp = yerlestirmePuani(tur, tam.netler, obp, yil)

  return {
    netler,
    oranlanan,
    sinavPuani: sinavPuani(tur, tam.netler, yil),
    yerlestirmePuani: yp,
    siralama: siralamaTahmini(yp, tur),
    kapsam: tam.kapsam,
  }
}

/** Ana sayfa ve hedef kartı için: en yeni denemelerden otomatik tahmin. */
export function guncelTahmin(
  denemeler: Deneme[],
  sablonlar: Sablon[],
  okulYillari: OkulYili[],
  tur: PuanTuru | null,
  elleObp: number | null = null,
): Tahmin | null {
  // Alan seçilmemişse sıralama hesaplanamaz: puan türü katsayıları da,
  // yerleştirme dağılımı da türe bağlı. Bir tür varsayıp hesaplamak ana
  // sayfada kullanıcının hiç söylemediği bir sıralama gösterirdi.
  if (tur === null) return null
  return tahminUret({
    tytDenemesi: enYeni(tytAdaylari(denemeler, sablonlar)),
    aytDenemesi: enYeni(aytAdaylari(denemeler, sablonlar, tur)),
    sablonlar,
    tur,
    obp: obpHesapla(okulYillari, elleObp)?.obp ?? null,
  })
}
