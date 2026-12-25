/**
 * Bulut birleştirmesinden sonra sayfanın yeniden yüklenmesini, uygulama
 * meşgulken (kurulum, açılış, tanıtım veya çalışma) erteler.
 *
 * Birleştirme yerel depoya yazılınca ekranlar yeni veriyi okusun diye sayfa
 * yenileniyordu; ama tanıtım sürerken yenilemek kullanıcıyı turun ortasında
 * açılış animasyonuna geri atıyordu. Kapı meşgulken isteği tek bir bekleyen
 * istek olarak tutar, uygulama boşalınca bir kez çalıştırır.
 */
export class YenilemeKapisi {
  private mesgul = false
  private bekleyen: (() => void) | null = null

  /** Uygulama güvenli ana sayfada değilse `true`; boşalınca bekleyen yenileme çalışır. */
  mesguliyet(mesgul: boolean): void {
    this.mesgul = mesgul
    if (!mesgul) this.calistir()
  }

  /** Meşgul değilse hemen, değilse boşalınca (en fazla bir kez) `yenile` çalışır. */
  iste(yenile: () => void): void {
    this.bekleyen = yenile
    if (!this.mesgul) this.calistir()
  }

  uygunMu(): boolean {
    return !this.mesgul
  }

  bekliyorMu(): boolean {
    return this.bekleyen !== null
  }

  private calistir(): void {
    const yenile = this.bekleyen
    this.bekleyen = null
    yenile?.()
  }
}

/** Yerel yazımdan önce ekran meşgul oldu; hazırlanmış görüntüyü kullanma. */
export class GeriYuklemeErtelendi extends Error {
  constructor() {
    super('Ana sayfa boşalınca yedek birleştirilecek.')
    this.name = 'GeriYuklemeErtelendi'
  }
}

export const yenilemeKapisi = new YenilemeKapisi()
