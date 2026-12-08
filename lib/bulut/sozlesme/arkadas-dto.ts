import type { GunOzeti } from '../arayuzler/arkadas'
import { GUN_ALANLARI, GUN_TAVANLARI } from './arkadas-yollar'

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
