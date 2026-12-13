import type { OdaDavetiKaydi, OdaGorunumu } from '../arayuzler/oda'
import type { SayacGorunumu } from './mantik'
import { odaBayatMi } from './mantik'

/**
 * Üstten inen oda davetinin kararları (SDK'sız, saf).
 */

/**
 * Gösterilecek davet: en yeni, süresi geçmemiş, bu oturumda yanıtlanmamış
 * olan. Odadayken hiçbiri gösterilmez: Katıl, öğrenciyi içinde çalıştığı
 * odadan çıkarırdı. Davet silinmiyor, odadan çıkınca iniyor.
 */
export function gosterilecekDavet(
  davetler: readonly OdaDavetiKaydi[],
  durum: { simdi: number; odada: boolean; yanitlanan: ReadonlySet<string> },
): OdaDavetiKaydi | null {
  if (durum.odada) return null
  let secilen: OdaDavetiKaydi | null = null
  for (const d of davetler) {
    if (durum.yanitlanan.has(davetAnahtari(d)) || odaBayatMi(d.zaman, durum.simdi)) continue
    if (!secilen || d.zaman > secilen.zaman) secilen = d
  }
  return secilen
}

/** Aynı odaya yeniden davet edilmek yeni bir davettir; bu yüzden zaman da anahtarda. */
export const davetAnahtari = (d: OdaDavetiKaydi): string => `${d.odaKodu}:${d.zaman}`

export type KatilmaSorusu = { baslik: string; aciklama: string; onayMetni: string }

/**
 * Katıl'a basınca kaybolacak bir şey varsa önce sorulur; yoksa `null`.
 * Vazgeçince davet yerinde kalır.
 */
export function katilmaSorusu(d: { turCanli: boolean; formAcik: boolean; testAcik: boolean }): KatilmaSorusu | null {
  if (d.formAcik) return { baslik: 'Deneme kaydından çıkılsın mı?', aciklama: 'Kaydetmediğin bilgiler silinir.', onayMetni: 'Çık ve katıl' }
  if (d.testAcik) return { baslik: 'Test bitirilsin mi?', aciklama: 'Test burada biter.', onayMetni: 'Bitir ve katıl' }
  if (d.turCanli) return { baslik: 'Kendi turun bitirilsin mi?', aciklama: 'Sayaç sıfırlanır, bu tur kaydedilmez.', onayMetni: 'Bitir ve katıl' }
  return null
}

/**
 * Ekrandan çıkınca oda sürmeli mi. Tek başına, kimse davet edilmeden ve sayaç
 * işlemeden duran oda kapanır: unutulan oda bağlantı tutardı (Spark: 100).
 */
export function odaSurmeliMi(oda: OdaGorunumu, sayac: Pick<SayacGorunumu, 'durum'>): boolean {
  return oda.izinli.length > 1 || oda.uyeler.length > 1 || sayac.durum === 'calisiyor' || sayac.durum === 'duraklatildi'
}
