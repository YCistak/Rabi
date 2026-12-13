import type { GunOzeti, PaylasilanDeneme } from '../arayuzler/arkadas'
import { DENEME_NET_EN_COK, DENEME_NOKTA_EN_COK, DENEMELER_EN_UZUN, GUN_ALANLARI, GUN_TAVANLARI } from './arkadas-yollar'

/**
 * Özet belgesinde yedi günün sayıları TEK dizgidir: "st,sb,oy,pdk,pad,tur,osn"
 * yedi kez, aralarında `;`. Neden dizgi: Firestore Rules bir istekte en çok
 * 1000 ifade değerlendirir; yedi günlük yedi alanı tek tek (49 alan) denetlemek
 * bu sınırı aşıyor. Dizgiyi tek bir `matches` ile (tavanları da içeren) bir
 * düzenli ifade denetler. Aynı düzenli ifade `gunlerDeseni()` ile buradan
 * üretilir; `firestore.rules` onu birebir tekrarlar (`arkadas-sozlesme.test.ts`).
 */

/** 0..`en` arası, baştaki sıfırsız tamsayıları (tam) eşleyen düzenli ifade gövdesi. */
export function sayiDeseni(en: number): string {
  const s = String(en)
  const n = s.length
  const alt: string[] = ['0']
  if (n > 1) alt.push(`[1-9][0-9]{0,${n - 2}}`)
  for (let i = 0; i < n; i++) {
    const d = Number(s[i])
    const alt_sinir = i === 0 ? 1 : 0
    if (d > alt_sinir) {
      const aralik = d - 1 === alt_sinir ? `${alt_sinir}` : `[${alt_sinir}-${d - 1}]`
      alt.push(`${s.slice(0, i)}${aralik}${n - i - 1 > 0 ? `[0-9]{${n - i - 1}}` : ''}`)
    }
  }
  alt.push(s)
  return alt.join('|')
}

/** Tek gün: yedi alan, her biri kendi tavanıyla. */
function gunDeseni(): string {
  return GUN_ALANLARI.map((a) => `(?:${sayiDeseni(GUN_TAVANLARI[a])})`).join(',')
}

/** `gunler` alanının tam düzenli ifadesi (Rules `matches` ile aynı, `^…$` dahil). */
export function gunlerDeseni(): string {
  const g = gunDeseni()
  return `^(?:${g})(?:;(?:${g})){6}$`
}

export function gunlerYaz(gunler: GunOzeti[]): string {
  return gunler.map((g) => GUN_ALANLARI.map((a) => g[a]).join(',')).join(';')
}

/** Bozuk dizgide eksik alanlar 0; her zaman 7 gün döner. */
export function gunlerOku(ham: unknown): GunOzeti[] {
  const gunler = typeof ham === 'string' ? ham.split(';') : []
  return Array.from({ length: 7 }, (_, i) => {
    const alanlar = (gunler[i] ?? '').split(',')
    const g = {} as GunOzeti
    GUN_ALANLARI.forEach((a, j) => {
      const n = Number(alanlar[j])
      g[a] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
    })
    return g
  })
}

// --- Paylaşılan deneme netleri ----------------------------------------------
/**
 * `denemeler` dizgisi: tür başına bir parça, aralarında `;`. Parça: tür harfi
 * (`T`/`A`), sonra en çok 6 kez `,YYYYAAGG:net` (eskiden yeniye). Net en çok
 * iki ondalık, eksi olabilir. Örnek: `T,20261115:52.5,20261206:56.5;A,20261206:28.25`.
 * Rules aynı düzenli ifadeyi taşır (`arkadas-sozlesme.test.ts` denetler).
 */
export function denemelerDeseni(): string {
  const net = `-?(?:${sayiDeseni(DENEME_NET_EN_COK)})(?:[.][0-9]{1,2})?`
  const nokta = `,20[0-9]{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12][0-9]|3[01]):${net}`
  const parca = `[TA](?:${nokta}){1,${DENEME_NOKTA_EN_COK}}`
  return `^${parca}(?:;${parca})?$`
}

const netYazi = (n: number): string => String(Math.round(n * 100) / 100)

export function denemelerYaz(liste: readonly PaylasilanDeneme[]): string {
  const harf = (tur: PaylasilanDeneme['tur']) => (tur === 'tyt' ? 'T' : 'A')
  return liste
    .map((d) => harf(d.tur) + d.noktalar.map((n) => `,${n.iso.replaceAll('-', '')}:${netYazi(n.net)}`).join(''))
    .join(';')
}

/** Bozuk ya da desene uymayan dizgide boş liste (kartta bölüm görünmez). */
export function denemelerOku(ham: unknown): PaylasilanDeneme[] {
  if (typeof ham !== 'string' || ham.length > DENEMELER_EN_UZUN || !new RegExp(denemelerDeseni()).test(ham)) return []
  return ham.split(';').map((parca) => ({
    tur: parca[0] === 'T' ? 'tyt' : 'ayt',
    noktalar: parca
      .slice(2)
      .split(',')
      .map((n) => {
        const [g, net] = n.split(':') as [string, string]
        return { iso: `${g.slice(0, 4)}-${g.slice(4, 6)}-${g.slice(6, 8)}`, net: Number(net) }
      }),
  }))
}
