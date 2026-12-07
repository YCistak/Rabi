import { denemeSatirlari } from './deneme-liste'
import type { Deneme, Sablon } from './types'
import { kaynakIlerlemesi, type Kaynak } from './kaynak-takibi/kaynak'

export function panoDenemeSerileri(denemeler: Deneme[], sablonlar: Sablon[]) {
  const seriler = new Map<string, { sablon: Sablon; kayitlar: { id: string; tarih: string; ad: string; net: number; fark: number | null }[] }>()
  for (const { deneme, sablon, ozet, degisim } of denemeSatirlari(denemeler, sablonlar)) {
    if (!sablon || !ozet || !Number.isFinite(ozet.toplamNet)) continue
    const seri = seriler.get(sablon.id) ?? { sablon, kayitlar: [] }
    seri.kayitlar.push({ id: deneme.id, tarih: deneme.tarih, ad: deneme.ad, net: ozet.toplamNet, fark: degisim })
    if (seri.kayitlar.length > 4) seri.kayitlar.shift()
    // Aynı gün girilen iki kayıt için Denemeler ekranındaki kayıt sırasını koru.
    seriler.delete(sablon.id)
    seriler.set(sablon.id, seri)
  }
  return [...seriler.values()].reverse()
}

export function panoKaynagi(kaynaklar: readonly Kaynak[], tarih: string) {
  const devamEden = kaynaklar.flatMap((kaynak) => {
    const ilerleme = kaynakIlerlemesi(kaynak)
    return ilerleme.biten > 0 && ilerleme.biten < ilerleme.toplam ? [{ kaynak, ...ilerleme }] : []
  })
  if (!devamEden.length) return null
  // UTC yalnızca takvim günlerini saymak için; gün zaten cihazın yerel tarihi.
  const gun = Math.floor(Date.parse(tarih + 'T00:00:00Z') / 86400000)
  return devamEden[Number.isFinite(gun) ? ((gun % devamEden.length) + devamEden.length) % devamEden.length : 0]
}
