import type { HaftalikOzet, OzetGirdisi } from '../arayuzler/arkadas'
import { ozetleriBirlestir } from './ozet-hesap'

/**
 * Arkadaşlar ve Sayfam'daki canlı verinin saf kararları (SDK'sız).
 *
 * Arkadaş listesi ve bu haftanın özetleri artık anlık dinleniyor
 * (`firebase/arkadas-dinle.ts`): kabul edilen istek, engelleme ve arkadaşın
 * yeni sayısı elle yenilemeden düşer. Kendi satırım buluttan değil yerelden
 * gelir (bulutla `max` birleşir): kendi girdiğim soru yayını beklemez.
 */

/**
 * Kendi satırım: buluttaki özetim ile yerelden hesaplanan özetin gün gün
 * `max` birleşimi (öbür cihazımın sayısı düşmesin, bu cihazdaki yeni sayı
 * yayını beklemesin). Haftalar farklıysa yerel geçer.
 */
export function kendiSatiriniBirlestir(bulut: HaftalikOzet | undefined, yerel: OzetGirdisi, kullaniciAdi: string): HaftalikOzet {
  const eski: OzetGirdisi | null = bulut
    ? {
        uid: bulut.uid,
        haftaKodu: bulut.haftaKodu,
        baslangic: bulut.baslangic,
        gunler: bulut.gunler,
        rozetSayisi: bulut.rozetSayisi,
        seri: bulut.seri,
        rekorlar: bulut.rekorlar,
      }
    : null
  const b = ozetleriBirlestir(eski, yerel)
  return { ...b, kullaniciAdi, guncelleme: bulut?.guncelleme ?? 0 }
}

/**
 * Özet listesinde kendi satırımı yerel birleşimle değiştirir (yoksa ekler).
 * `yerel` yoksa (geçen hafta) liste olduğu gibi döner.
 */
export function kendiSatirimiKoy(liste: readonly HaftalikOzet[], uid: string, yerel: OzetGirdisi | null, kullaniciAdi: string): HaftalikOzet[] {
  if (!yerel || yerel.uid !== uid) return [...liste]
  const bulut = liste.find((o) => o.uid === uid && o.haftaKodu === yerel.haftaKodu)
  return [...liste.filter((o) => o.uid !== uid), kendiSatiriniBirlestir(bulut, yerel, kullaniciAdi)]
}

/**
 * Dinlenen özet haritasını günceller: `null` (belge yok ya da erişim kalktı,
 * ör. engellendim) satırı siler; listede olmayan uid'ler de atılır.
 */
export function ozetHaritasiniGuncelle(
  harita: ReadonlyMap<string, HaftalikOzet>,
  uid: string,
  ozet: HaftalikOzet | null,
  gecerli: ReadonlySet<string>,
): Map<string, HaftalikOzet> {
  const yeni = new Map([...harita].filter(([u]) => gecerli.has(u)))
  if (ozet && gecerli.has(uid)) yeni.set(uid, ozet)
  else yeni.delete(uid)
  return yeni
}

/** Dinlenecek uid kümesinin kararlı anahtarı (sıra değişince yeniden abone olunmasın). */
export function uidAnahtari(uidler: readonly string[]): string {
  return [...new Set(uidler)].sort().join(',')
}
