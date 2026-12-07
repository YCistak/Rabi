import type { Gider } from '../sozlesme/kayit-defteri'

/**
 * Yıla bölme (plan §3.3): büyüyen listeler `anahtar-yıl` belgelerine ayrılır;
 * eski yıllar donar, günlük yazma yalnız güncel yıla gider.
 */

export type Parca = { yil?: number; veri: unknown }

/** Tarih dizgisinin ilk dört hanesi; okunamazsa 0 (tarihsiz kova). */
export function yilBul(tarih: unknown): number {
  if (typeof tarih !== 'string') return 0
  const m = /^(\d{4})-/.exec(tarih)
  return m ? Number(m[1]) : 0
}

/**
 * Değeri belgelere böler. Bölünmeyen anahtar tek parça (yıl yok). Bölünen
 * anahtarda değer dizi değilse `null` (bozuk yerel kayıt gönderilmez: boş dizi
 * gibi gönderilseydi buluttaki yıllar silinirdi).
 */
export function parcalara(kayit: Gider, deger: unknown): Parca[] | null {
  if (!kayit.tarih) return [{ veri: deger }]
  if (!Array.isArray(deger)) return null
  const yillar = new Map<number, unknown[]>()
  for (const k of deger) {
    const yil = yilBul(kayit.tarih(k))
    const liste = yillar.get(yil)
    if (liste) liste.push(k)
    else yillar.set(yil, [k])
  }
  return [...yillar.entries()].sort(([a], [b]) => a - b).map(([yil, veri]) => ({ yil, veri }))
}

/** Parçaları tek değere çevirir: bölünende yıllar sırasıyla art arda eklenir. */
export function parcalardan(kayit: Gider, parcalar: Parca[]): unknown {
  if (!kayit.tarih) return parcalar[0]?.veri ?? null
  return [...parcalar]
    .sort((a, b) => (a.yil ?? 0) - (b.yil ?? 0))
    .flatMap((p) => (Array.isArray(p.veri) ? p.veri : []))
}
