/**
 * Ortak turun bitiş bildirimi ve zili: tek başına Pomodoro'nun bildirimi
 * (`pomodoroPlanla`/`pomodoroIptal`, aynı kimlik) tur işlerken kurulu durur,
 * duraklatınca ve odadan çıkınca kalkar. İki sayaç birden işlemediği için
 * kimlik çakışmaz.
 */

export type IsleyenTur = {
  /** `kod:surum` */
  anahtar: string
  /** Bu telefonun saatine göre. */
  bitis: number
  mola: boolean
}

/** Sunucu saati tahmini oynayınca bildirim her seferinde yeniden kurulmasın. */
const SAPMA_MS = 2000

export class TurBildirimi {
  private kurulu: IsleyenTur | null = null

  constructor(
    private readonly p: {
      planla: (bitis: number, mola: boolean, izinIstensin: boolean) => void
      iptal: () => void
      simdi: () => number
    },
  ) {}

  /** `tur`: işleyen tur; duraklatılmış, bitmiş ya da oda dışıysa `null`. */
  guncelle(tur: IsleyenTur | null, gorunur: boolean): void {
    const k = this.kurulu
    if (tur) {
      if (k && k.anahtar === tur.anahtar && k.mola === tur.mola && Math.abs(k.bitis - tur.bitis) <= SAPMA_MS) return
      this.kurulu = tur
      this.p.planla(tur.bitis, tur.mola, gorunur)
      return
    }
    if (!k) return
    // Arka planda doldu: bildirim görevini yapsın, uygulamaya dönünce kalkar.
    if (!gorunur && this.p.simdi() >= k.bitis - 1000) return
    this.kurulu = null
    this.p.iptal()
  }
}

/**
 * Uygulama içi zil çalsın mı. Tur uygulama arkadayken dolduysa haberi bildirim
 * verdi; dönünce ikinci kez çalmaz. Bildirim izni yoksa dönüşte çalar.
 */
export function zilCalsinMi(d: { bitis: number; gorunur: boolean; sonGorunme: number; izinVar: boolean }): boolean {
  if (!d.gorunur) return false
  return d.sonGorunme <= d.bitis || !d.izinVar
}

/**
 * Arka planda uzun kalınca (100 bağlantı sınırı): işleyen turda bağlantı durur,
 * duraklatılmış turda yalnız bağlantı kapanır (dönünce odaya yeniden girilir),
 * tur yoksa odadan çıkılır.
 */
export type ArkaPlanKarari = 'surdur' | 'askiyaAl' | 'kapat'

export function arkaPlanKarari(durum: 'bekliyor' | 'calisiyor' | 'duraklatildi' | 'bitti'): ArkaPlanKarari {
  if (durum === 'calisiyor') return 'surdur'
  return durum === 'duraklatildi' ? 'askiyaAl' : 'kapat'
}
