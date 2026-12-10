import type { OdaSayaci } from '../arayuzler/oda'
import { sayacHesapla } from './mantik'

/**
 * Ortak turun ne zaman bittiğine karar verir; biten çalışma turunun yerel
 * pomodoro geçmişine nasıl yazılacağı da burada (yerel depo TEK doğru kaynak:
 * oda yalnız tetikler, kayıt normal bir `PomodoroSeans`tır). React'siz, sınanır.
 *
 * Kurallar:
 * - Aynı tur bir kez biter; tur ancak bu istemci onu BİTMEDEN görmüşse sayılır
 *   ve geç katılana yalnız katıldığı andan sonraki süre yazılır.
 * - Süre dolunca hemen karar verilmez, önce sunucuyla tazelenir (`tazele`):
 *   telefon kilitliyken WebView durur, eldeki sayaç eski olabilir ve sahip bu
 *   arada duraklatmış olabilir. Bağlantı gelmezse bilinen bitişe güvenilir.
 * - Uzaktayken oda silinmişse de bilinen bitişe güvenilir: en sık sebebi, turu
 *   birlikte bitirdikten sonra odadan son çıkan arkadaş. Süre dolmadan kapanan
 *   oda ya da duraklatılmış tur yazılmaz.
 */
export type SeansTaslagi = { baslangic: string; dakika: number }
/** `bitis` sunucu saatindedir. Mola turunda `seans` yok. */
export type BitenTur = { mola: boolean; bitis: number; seans: SeansTaslagi | null }

export const TAZELEME_BEKLEME_MS = 20_000
/** İstemcinin sunucu saati tahminindeki olağan sapma. */
const SAAT_PAYI_MS = 2000

type Kayit = { kod: string; sayac: OdaSayaci }

export const turBitisi = (s: OdaSayaci) => s.baslangic + s.kalanSn * 1000
const anahtar = (k: Kayit) => `${k.kod}:${k.sayac.surum}`

export class TurTakibi {
  private son: Kayit | null = null
  /** `kod:surum` → tur ilk görüldüğünde kalan saniye. */
  private readonly izlenen = new Map<string, number>()
  private readonly biten = new Set<string>()
  private tazeleniyor = false

  constructor(
    private readonly p: {
      /** Sunucu saati. */
      simdi: () => number
      /** Çözüldüğünde `gorunum` son durumu almış olmalı. */
      tazele: () => Promise<unknown>
      bitti: (tur: BitenTur) => void
    },
  ) {}

  /** Odanın her anlık görüntüsü. */
  gorunum(kod: string, sayac: OdaSayaci | null): void {
    const onceki = this.son
    // Uzaktayken yeni tur başlatılmış: önceki, yenisi başlamadan dolduysa bitmiştir.
    if (onceki && sayac && onceki.kod === kod && sayac.surum > onceki.sayac.surum) {
      if (onceki.sayac.durum === 'calisiyor' && turBitisi(onceki.sayac) <= sayac.turBaslangic + SAAT_PAYI_MS) this.bitir(onceki)
    }
    this.son = sayac ? { kod, sayac } : null
    this.tik()
  }

  /** Saniyede bir. */
  tik(): void {
    const k = this.son
    if (!k) return
    const g = sayacHesapla(k.sayac, this.p.simdi())
    if (g.durum !== 'bitti') {
      if (!this.izlenen.has(anahtar(k))) this.izlenen.set(anahtar(k), g.kalanSn)
      return
    }
    if (this.tazeleniyor || !this.bitebilir(k)) return
    this.tazeleniyor = true
    void this.tazeleVeKararVer()
  }

  /** Oda kapandı ya da kullanıcı ayrıldı: dolmuş tur kaybolmasın. */
  kapat(): void {
    this.dolduysaBitir()
    this.son = null
  }

  private async tazeleVeKararVer(): Promise<void> {
    let sayac: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        this.p.tazele(),
        new Promise((coz) => {
          sayac = setTimeout(coz, TAZELEME_BEKLEME_MS)
        }),
      ])
    } catch {
      // Tazelenemedi: bilinen bitişe göre karar verilir.
    } finally {
      clearTimeout(sayac)
      this.tazeleniyor = false
    }
    this.dolduysaBitir()
  }

  private dolduysaBitir(): void {
    if (this.son && sayacHesapla(this.son.sayac, this.p.simdi()).durum === 'bitti') this.bitir(this.son)
  }

  private bitebilir(k: Kayit): boolean {
    return this.izlenen.has(anahtar(k)) && !this.biten.has(anahtar(k))
  }

  private bitir(k: Kayit): void {
    if (!this.bitebilir(k)) return
    this.biten.add(anahtar(k))
    const { sayac } = k
    const mola = sayac.asama === 'mola'
    // Katkı = görüldüğü andan turun sonuna kalan süre (baştan izleyen için ≈ tam süre).
    const dakika = Math.round(Math.min(this.izlenen.get(anahtar(k))!, sayac.toplamSn) / 60)
    this.p.bitti({
      mola,
      bitis: turBitisi(sayac),
      seans: mola || dakika < 1 ? null : { baslangic: new Date(sayac.turBaslangic).toISOString(), dakika },
    })
  }
}
