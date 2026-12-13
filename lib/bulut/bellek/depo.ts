import type { BelgeOzeti, BelgeYazimi, BelgeZarfi, BulutDepo } from '../arayuzler/depo'
import { basarisiz, tamam, tamamBos, type BulutHataKodu, type Sonuc } from '../hata'
import { BELGE_EN_COK, baytBoyu, belgeKimligi } from '../sozlesme/yollar'

/**
 * Bellek içi sahte bulut deposu — testler ve ön izleme için.
 *
 * Firestore adapter'ının gözlemlenebilir davranışını taklit eder: toplu yazma
 * hepsi-ya-da-hiçbiri, sürüm kilidi (CAS), belge boyu sınırı, günlük yazma
 * kotası (`resource-exhausted` → `kota`), çevrimdışı. Okuma/yazma sayaçları
 * "rıza/bayrak yokken hiç çağrı olmadı" ve kota bütçesi testleri içindir.
 */
export class BellekDepo implements BulutDepo {
  okumaSayisi = 0
  yazmaSayisi = 0
  /** Herhangi bir işlem çağrısı (sorgu dahil). */
  cagriSayisi = 0
  /** `true` iken her işlem `cevrimdisi` ile biter. */
  cevrimdisi = false
  /** Kalan yazma kotası (belge sayısı); `null` sınırsız. Biterse `kota`. */
  kalanYazma: number | null = null
  /** Dolu ise bir sonraki işlem bu hatayla biter ve alan sıfırlanır. */
  siradakiHata: BulutHataKodu | null = null

  private belgeler = new Map<string, BelgeZarfi>()

  constructor(private saat: () => number = () => Date.now()) {}

  private basla(): Sonuc<never> | null {
    this.cagriSayisi += 1
    if (this.siradakiHata) {
      const kod = this.siradakiHata
      this.siradakiHata = null
      return basarisiz(kod, 'Sahte hata')
    }
    if (this.cevrimdisi) return basarisiz('cevrimdisi', 'Bağlantı yok.')
    return null
  }

  async oku(anahtar: string, yil?: number): Promise<Sonuc<BelgeZarfi | null>> {
    const h = this.basla()
    if (h) return h
    this.okumaSayisi += 1
    const z = this.belgeler.get(belgeKimligi(anahtar, yil))
    return tamam(z ? { ...z } : null)
  }

  async tumunuOku(): Promise<Sonuc<BelgeZarfi[]>> {
    const h = this.basla()
    if (h) return h
    this.okumaSayisi += Math.max(1, this.belgeler.size)
    return tamam([...this.belgeler.values()].map((z) => ({ ...z })))
  }

  async yazToplu(yazimlar: BelgeYazimi[]): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    // İşlem gibi: önce hepsini doğrula, sonra hepsini yaz.
    for (const { zarf, beklenenSurum } of yazimlar) {
      this.okumaSayisi += 1
      const mevcut = this.belgeler.get(belgeKimligi(zarf.anahtar, zarf.yil))
      if ((mevcut?.surum ?? null) !== beklenenSurum) return basarisiz('cakisma', 'Belge başka bir cihazda değişmiş.')
      if (zarf.surum !== (beklenenSurum ?? 0) + 1) return basarisiz('gecersiz', 'Sürüm bir artmalı.')
      if (zarf.boyut > BELGE_EN_COK || baytBoyu(zarf.icerik) !== zarf.boyut) {
        return basarisiz('gecersiz', 'Yedek belgesi çok büyük.')
      }
    }
    if (this.kalanYazma !== null) {
      if (this.kalanYazma < yazimlar.length) return basarisiz('kota', 'Günlük bulut kotası doldu.')
      this.kalanYazma -= yazimlar.length
    }
    const simdi = this.saat()
    for (const { zarf } of yazimlar) {
      this.belgeler.set(belgeKimligi(zarf.anahtar, zarf.yil), { ...zarf, guncelleme: simdi })
    }
    this.yazmaSayisi += yazimlar.length
    return tamamBos()
  }

  async listele(): Promise<Sonuc<BelgeOzeti[]>> {
    const h = this.basla()
    if (h) return h
    this.okumaSayisi += Math.max(1, this.belgeler.size)
    return tamam(
      [...this.belgeler.values()].map(({ anahtar, yil, surum, boyut, guncelleme }) => ({
        anahtar,
        ...(yil === undefined ? {} : { yil }),
        surum,
        boyut,
        guncelleme,
      })),
    )
  }

  async tumunuSil(): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    this.belgeler.clear()
    return tamamBos()
  }

  /** Test yardımcısı: başka bir cihazın yazdığı belge (CAS'ı atlar, sürümü bir artırır). */
  disaridanYaz(anahtar: string, icerik: string, yil?: number, semaSurumu = 1): void {
    const id = belgeKimligi(anahtar, yil)
    const onceki = this.belgeler.get(id)
    this.belgeler.set(id, {
      anahtar,
      ...(yil === undefined ? {} : { yil }),
      semaSurumu,
      surum: (onceki?.surum ?? 0) + 1,
      icerik,
      boyut: baytBoyu(icerik),
      guncelleme: this.saat(),
    })
  }

  /** Test yardımcısı: belgenin ham hâli. */
  belge(anahtar: string, yil?: number): BelgeZarfi | undefined {
    return this.belgeler.get(belgeKimligi(anahtar, yil))
  }

  get belgeSayisi(): number {
    return this.belgeler.size
  }
}
