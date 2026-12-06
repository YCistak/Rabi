/** Ağ kararsızken arka plan denemeleri sıkı bir döngüye dönüşmesin. */
const YENIDEN_DENEME = 60_000

export type DenemeNedeni = 'gorunur' | 'baglanti'

export class GeriBildirimDenemeSaati {
  private sonDeneme = -Infinity
  private sonBaglantiDenemesi = -Infinity

  baslat(neden: DenemeNedeni, simdi: number): boolean {
    // Bağlantı geri geldiğinde az önceki çevrimdışı deneme engel olmasın.
    // Yine de arka arkaya gelen online olaylarının kendi bekleme süresi var.
    const onceki = neden === 'baglanti' ? this.sonBaglantiDenemesi : this.sonDeneme
    if (simdi - onceki < YENIDEN_DENEME) return false
    this.sonDeneme = simdi
    if (neden === 'baglanti') this.sonBaglantiDenemesi = simdi
    return true
  }

  elleGonderildi(simdi: number): void {
    this.sonDeneme = simdi
  }
}

export function agGeriGeldiginde(hedef: EventTarget, dene: () => void): () => void {
  hedef.addEventListener('online', dene)
  return () => hedef.removeEventListener('online', dene)
}
