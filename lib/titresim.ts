import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

/**
 * Kısa dokunsal geri bildirim. Yalnız cihazda çalışır; tarayıcıda ve
 * titreşimi olmayan telefonda sessizce geçer (hata arayüzü bozmasın).
 *
 * `hafif`: mikrofon açıldı/duraklatıldı gibi küçük durum değişimi;
 * `orta`: mesaj gönderildi gibi bir işin tamamlanması.
 */
export function titret(guc: 'hafif' | 'orta' = 'hafif'): void {
  if (!Capacitor.isNativePlatform()) return
  void Haptics.impact({ style: guc === 'orta' ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {})
}
