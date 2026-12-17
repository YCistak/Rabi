import { KONU_DERSLERI, KONU_SINIFLARI, programBul, tumKonular, type HaritaSinifi } from './index'
import { konuBitti, konuTamam, type KonuIlerlemeleri } from './ilerleme'
import type { OkumaSeansi } from './okuma-suresi'
import type { Konu, KonuDersId } from './tip'

/** Ana sayfadaki "Kaldığın konu" satırının götürdüğü yer. */
export type KaldiginKonu = {
  ders: KonuDersId
  sinif: HaritaSinifi
  konu: Konu
  temaAdi: string
  /** Kartları bitmiş, soruları geçilmemiş konuda sıra sorularda. */
  tur: 'kart' | 'soru'
  /** Yarım destede en son okunan kart (1'den); hiç açılmamışsa 0. */
  okunan: number
}

type Yer = { ders: KonuDersId; sinif: HaritaSinifi }

function yeriBul(konuId: string): Yer | null {
  for (const sinif of KONU_SINIFLARI) {
    for (const { id: ders } of KONU_DERSLERI) {
      const program = programBul(ders, sinif)
      if (program && tumKonular(program).some((k) => k.id === konuId)) return { ders, sinif }
    }
  }
  return null
}

/**
 * En son çalışılan konunun kimliği. Seans saniyesi kaydedilmiş deste açılışı,
 * ilerleme kaydı ise günü biliyor; yoklama yalnız ilerlemeye yazıldığı için
 * daha yeni günlü ilerleme seansın önüne geçiyor.
 */
function sonKonu(ilerlemeler: KonuIlerlemeleri, gecmis: readonly OkumaSeansi[]): string | null {
  let son: { id: string; tarih: string } | null = null
  for (const s of gecmis) if (!son || s.tarih >= son.tarih) son = { id: s.konuId, tarih: s.tarih }
  for (const [id, k] of Object.entries(ilerlemeler)) {
    // Yalnız kilidi açılmış kayıt çalışılmış sayılmıyor.
    if (!k.okunan && !konuBitti(ilerlemeler, id)) continue
    if (!son || k.tarih > son.tarih) son = { id, tarih: k.tarih }
  }
  return son?.id ?? null
}

/**
 * Öğrencinin haritada sürdüreceği konu.
 *
 * Son çalışılan konu tamamlanmadıysa o, tamamlandıysa aynı programda ondan
 * sonraki ilk eksik konu. Hiç kayıt yoksa (ya da program bittiyse) `varsayilan`
 * programın ilk eksik konusu; o da yoksa `null`.
 */
export function kaldiginKonu(
  ilerlemeler: KonuIlerlemeleri,
  gecmis: readonly OkumaSeansi[],
  varsayilan: Yer,
): KaldiginKonu | null {
  const ara = (yer: Yer, baslangicId: string | null): KaldiginKonu | null => {
    const program = programBul(yer.ders, yer.sinif)
    if (!program) return null
    const sirali = program.temalar.flatMap((t) => t.konular.map((konu) => ({ konu, temaAdi: t.ad })))
    const bas = Math.max(0, sirali.findIndex(({ konu }) => konu.id === baslangicId))
    const bulunan = sirali.slice(bas).find(({ konu }) => !konuTamam(ilerlemeler, konu))
    if (!bulunan) return null
    const soruda = konuBitti(ilerlemeler, bulunan.konu.id)
    return {
      ...yer,
      ...bulunan,
      tur: soruda ? 'soru' : 'kart',
      okunan: Math.min(ilerlemeler[bulunan.konu.id]?.okunan ?? 0, bulunan.konu.kartlar.length),
    }
  }

  const sonId = sonKonu(ilerlemeler, gecmis)
  const yer = sonId === null ? null : yeriBul(sonId)
  return (yer && ara(yer, sonId)) ?? ara(varsayilan, null)
}
