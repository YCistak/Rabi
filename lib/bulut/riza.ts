import type { RizaDeposu, RizaKaydi } from './arayuzler/riza'

/**
 * Yasal metinlerin kabul kaydı. Ayrı bir rıza ekranı yoktur: giriş seçeneklerinin
 * altındaki "Devam ederek Kullanıcı Sözleşmesi'ni ve Gizlilik Politikası'nı kabul
 * etmiş olursun." satırı (`YasalKabulSatiri`) kabul sayılır; başarılı her
 * girişte kayıt (sürüm + tarih) yerel depoya yazılır. Kayıt olmadan bulut
 * senkronu ve arka plan yayınları çalışmaz.
 */

/** Metinler değişince artırılır; eski sürümle verilmiş kabul geçersiz sayılır. */
export const RIZA_SURUMU = 1

/** Kayıt bu sürüm için geçerli mi (eski sürüm ya da bozuk kayıt geçersiz). */
export function rizaGecerliMi(kayit: RizaKaydi | null): boolean {
  return Boolean(kayit && kayit.surum === RIZA_SURUMU)
}

/**
 * Girişte kabulü kaydeder; bu sürüm için geçerli bir kayıt zaten varsa dokunmaz
 * (tarih ilk kabul anı olarak kalır). Kayıt hesaba (uid) bağlıdır.
 */
export function kabulKaydet(depo: RizaDeposu, uid: string, simdi: Date = new Date()): RizaKaydi {
  const var_ = depo.oku(uid)
  if (var_ && rizaGecerliMi(var_)) return var_
  const kayit: RizaKaydi = { surum: RIZA_SURUMU, tarih: simdi.toISOString() }
  depo.yaz(uid, kayit)
  return kayit
}
