/** Elle gönderim ve kendiliğinden tekrar aynı anda ağa çıkmasın. */
export class GeriBildirimGonderimSirasi {
  private kuyruk: Promise<void> = Promise.resolve()
  private bekleyen = 0

  get mesgul(): boolean {
    return this.bekleyen > 0
  }

  sirayaAl<T>(gorev: () => Promise<T>): Promise<T> {
    this.bekleyen++
    const sonuc = this.kuyruk.then(gorev).finally(() => { this.bekleyen-- })
    this.kuyruk = sonuc.then(() => {}, () => {})
    return sonuc
  }
}
