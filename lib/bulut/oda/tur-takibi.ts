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
 * - Süre dolunca önce sunucuyla tazelenir: telefon kilitliyken eldeki sayaç eski
 *   olabilir, sahip bu arada duraklatmış olabilir. Bağlantı yoksa haber (zil)
 *   verilir ama tur YAZILMAZ; kayıt saklanır (`tur-kaydi.ts`), bağlanınca karar verilir.
 * - Kopuk üyesi olan odayı son çıkan silmez (`OdaServisi.ayril`), yani dönen üye
 *   turun son hâlini okur. Oda yine de yoksa bilinen bitişe güvenilir.
 */
export type SeansTaslagi = { baslangic: string; dakika: number }
/** Saklanan tur: `ilkKalan`, tur ilk görüldüğünde kalan saniye. */
export type IzlenenTur = { sayac: OdaSayaci; ilkKalan: number }

export const TAZELEME_BEKLEME_MS = 20_000
/** Doğrulanamayan bitiş bu aralıkla yeniden denenir. */
export const YENIDEN_DENEME_MS = 15_000
/** Bu kadar süre doğrulanamayan tur, bilinen bitişe göre yazılır. */
export const DOGRULAMA_OMRU_MS = 24 * 60 * 60 * 1000
/** İstemcinin sunucu saati tahminindeki olağan sapma. */
const SAAT_PAYI_MS = 2000

type Kayit = { kod: string; sayac: OdaSayaci }

export const turBitisi = (s: OdaSayaci) => s.baslangic + s.kalanSn * 1000
const anahtar = (k: Kayit) => `${k.kod}:${k.sayac.surum}`

/** Katkı = görüldüğü andan turun sonuna kalan süre (baştan izleyen için ≈ tam süre). */
export function seansTaslagi({ sayac, ilkKalan }: IzlenenTur): SeansTaslagi | null {
  const dakika = Math.round(Math.min(ilkKalan, sayac.toplamSn) / 60)
  if (sayac.asama === 'mola' || dakika < 1) return null
  return { baslangic: new Date(sayac.turBaslangic).toISOString(), dakika }
}

/** `yeni` turu başladığında `eski` süresini doldurmuş muydu. */
export function yenisindenOnceBittiMi(eski: OdaSayaci, yeni: OdaSayaci): boolean {
  return eski.durum === 'calisiyor' && turBitisi(eski) <= yeni.turBaslangic + SAAT_PAYI_MS
}

/** Süre önerisi aynı turu değiştirir; ilk katılıştan önce geçen süre sabit kalır. */
export function kalanSureyiUyarla(ilkKalan: number, eski: OdaSayaci, yeni: OdaSayaci): number {
  return Math.max(0, ilkKalan + yeni.toplamSn - eski.toplamSn)
}

export class TurTakibi {
  private son: Kayit | null = null
  /** `kod:surum` → tur ilk görüldüğünde kalan saniye. */
  private readonly izlenen = new Map<string, number>()
  private readonly biten = new Set<string>()
  private readonly haberli = new Set<string>()
  private tazeleniyor = false
  private sonrakiDeneme = 0

  constructor(
    private readonly p: {
      /** Sunucu saati. */
      simdi: () => number
      /** `true`: sunucuya ulaşıldı ve `gorunum` son durumu aldı. */
      tazele: () => Promise<boolean>
      /** Süre doldu (zil); tur başına bir kez. `bitis` sunucu saatinde. */
      haber: (t: { mola: boolean; bitis: number }) => void
      /** Biten çalışma turu; tur başına bir kez. */
      yaz: (kod: string, surum: number, seans: SeansTaslagi) => void
      /** Uygulama öldürülürse kaybolmasın: sürmekte olan tur ya da (bitti, ayrıldı) `null`. */
      sakla: (kod: string, tur: (IzlenenTur & { ayrildi: boolean }) | null) => void
    },
  ) {}

  /** Öldürülüp açılan uygulama: saklanan tur kaldığı yerden izlenir. */
  yukle(kod: string, t: IzlenenTur): void {
    this.son = { kod, sayac: t.sayac }
    this.izlenen.set(anahtar(this.son), t.ilkKalan)
  }

  /** Odanın her anlık görüntüsü. */
  gorunum(kod: string, sayac: OdaSayaci | null): void {
    const onceki = this.son
    // Uzaktayken yeni tur başlatılmış: önceki, yenisi başlamadan dolduysa bitmiştir.
    if (onceki && sayac && onceki.kod === kod && sayac.surum > onceki.sayac.surum) {
      if (yenisindenOnceBittiMi(onceki.sayac, sayac)) this.bitir(onceki)
    }
    if (onceki && sayac && onceki.kod === kod && sayac.surum === onceki.sayac.surum && sayac.toplamSn !== onceki.sayac.toplamSn) {
      const kimlik = anahtar(onceki)
      const ilkKalan = this.izlenen.get(kimlik)
      if (ilkKalan !== undefined) this.izlenen.set(kimlik, kalanSureyiUyarla(ilkKalan, onceki.sayac, sayac))
    }
    this.son = sayac ? { kod, sayac } : null
    this.tik()
    if (this.son) this.sakla(this.son, false)
  }

  /** Saniyede bir. */
  tik(): void {
    const k = this.son
    if (!k) return
    const simdi = this.p.simdi()
    const g = sayacHesapla(k.sayac, simdi)
    if (g.durum !== 'bitti') {
      if (!this.izlenen.has(anahtar(k))) this.izlenen.set(anahtar(k), g.kalanSn)
      this.sonrakiDeneme = 0
      return
    }
    if (this.tazeleniyor || !this.bitebilir(k) || simdi < this.sonrakiDeneme) return
    this.tazeleniyor = true
    void this.tazeleVeKararVer()
  }

  /** Oda artık yok: dolmuş tur bilinen bitişe göre yazılır. */
  odaYok(): void {
    const k = this.son
    if (!k) return
    if (this.dolduMu(k)) this.bitir(k)
    this.son = null
    this.p.sakla(k.kod, null)
  }

  /** Kullanıcı ayrıldı: süren tur bırakılır; dolmuş ama doğrulanmamış tur saklı kalır. */
  ayril(): void {
    const k = this.son
    if (!k) return
    this.son = null
    if (this.dolduMu(k) && this.bitebilir(k)) this.sakla(k, true)
    else this.p.sakla(k.kod, null)
  }

  private async tazeleVeKararVer(): Promise<void> {
    let sayac: ReturnType<typeof setTimeout> | undefined
    let dogrulandi = false
    try {
      dogrulandi = await Promise.race([
        this.p.tazele(),
        new Promise<boolean>((coz) => {
          sayac = setTimeout(() => coz(false), TAZELEME_BEKLEME_MS)
        }),
      ])
    } catch {
      // Doğrulanamadı: sonra yeniden denenir.
    } finally {
      clearTimeout(sayac)
      this.tazeleniyor = false
    }
    const k = this.son
    if (!k || !this.dolduMu(k) || !this.bitebilir(k)) return
    if (dogrulandi || this.p.simdi() - turBitisi(k.sayac) > DOGRULAMA_OMRU_MS) return this.bitir(k)
    this.haberVer(k)
    this.sonrakiDeneme = this.p.simdi() + YENIDEN_DENEME_MS
  }

  private dolduMu(k: Kayit): boolean {
    return sayacHesapla(k.sayac, this.p.simdi()).durum === 'bitti'
  }

  private bitebilir(k: Kayit): boolean {
    return this.izlenen.has(anahtar(k)) && !this.biten.has(anahtar(k))
  }

  private sakla(k: Kayit, ayrildi: boolean): void {
    this.p.sakla(k.kod, this.bitebilir(k) ? { sayac: k.sayac, ilkKalan: this.izlenen.get(anahtar(k))!, ayrildi } : null)
  }

  private haberVer(k: Kayit): void {
    if (this.haberli.has(anahtar(k))) return
    this.haberli.add(anahtar(k))
    this.p.haber({ mola: k.sayac.asama === 'mola', bitis: turBitisi(k.sayac) })
  }

  private bitir(k: Kayit): void {
    if (!this.bitebilir(k)) return
    this.biten.add(anahtar(k))
    this.haberVer(k)
    const seans = seansTaslagi({ sayac: k.sayac, ilkKalan: this.izlenen.get(anahtar(k))! })
    if (seans) this.p.yaz(k.kod, k.sayac.surum, seans)
    this.p.sakla(k.kod, null)
  }
}
