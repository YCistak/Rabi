import type { OdaSayaci } from '../arayuzler/oda'
import { sayacHesapla } from './mantik'

/**
 * Odadaki tamamlanan çalışma turunun yerel pomodoro geçmişine nasıl yazılacağı
 * (yerel depo TEK doğru kaynak: oda yalnız tetikler, kayıt normal bir
 * `PomodoroSeans`tır). Kural saf bir işlev olarak burada, kancadan ayrı sınanır.
 *
 * Aynı tur iki kez sayılmaz (`kaydedilen`), tur ancak bu istemci turu BİTMEDEN
 * görmüşse sayılır (`izlenen`: bitmiş odaya sonradan katılan sayılmaz) ve geç
 * katılana yalnız katıldığı andan sonraki çalışma süresi yazılır.
 */
export type SeansTaslagi = { baslangic: string; dakika: number }

export function seansKarari(
  sayac: OdaSayaci | null,
  sunucuSimdi: number,
  kod: string,
  /** `kod:surum` → turu ilk görüldüğünde kalan saniye. */
  izlenen: Map<string, number>,
  kaydedilen: Set<string>,
): SeansTaslagi | null {
  if (!sayac || sayac.asama !== 'calisma') return null
  const g = sayacHesapla(sayac, sunucuSimdi)
  const anahtar = `${kod}:${g.surum}`
  if (g.durum === 'calisiyor' || g.durum === 'duraklatildi') {
    if (!izlenen.has(anahtar)) izlenen.set(anahtar, g.kalanSn)
    return null
  }
  if (g.durum !== 'bitti' || kaydedilen.has(anahtar)) return null
  const ilkKalan = izlenen.get(anahtar)
  if (ilkKalan === undefined) return null
  kaydedilen.add(anahtar)
  // Katkı = görüldüğü andan turun sonuna kalan süre (baştan izleyen için ≈ tam süre).
  const dakika = Math.round(Math.min(ilkKalan, g.toplamSn) / 60)
  if (dakika < 1) return null
  return { baslangic: new Date(sayac.turBaslangic).toISOString(), dakika }
}
