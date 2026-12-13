import type { Kullanici } from './arayuzler/kimlik'

/**
 * "Çevrimiçi özellikler kullanılabilir mi" sorusunun tek cevap yeri: bulut
 * yedeği/senkron, arkadaşlar, sıralama ve oda bunu ister.
 *
 * Google/Apple hesapları sağlayıcı tarafından doğrulanmış sayılır; e-posta/şifre
 * hesabı için e-posta doğrulanmış olmalı. Firestore/RTDB kurallarındaki
 * `dogrulanmis()` ile aynı koşuldur (sunucu tarafı asıl güvence; bu istemci
 * denetimi gereksiz reddedilen istekleri ve yanıltıcı arayüzü önler).
 */
export function cevrimiciKullanilabilirMi(k: Pick<Kullanici, 'saglayici'> | null, epostaDogrulandi: boolean): boolean {
  return Boolean(k && (k.saglayici !== 'eposta' || epostaDogrulandi))
}
