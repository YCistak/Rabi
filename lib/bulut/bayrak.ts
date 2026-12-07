/**
 * Çevrimiçi özelliklerin derleme bayrağı.
 *
 * **Varsayılan KAPALI.** Firebase konsol ayarları (giriş sağlayıcıları, imza
 * parmak izleri) yapılmadan yayına sızmasın diye `NEXT_PUBLIC_BULUT_ACIK=1`
 * verilmedikçe çevrimiçi bölüm görünmez, Firebase paketleri yüklenmez ve hiçbir
 * ağ çağrısı yapılmaz; uygulama bugünkü gibi davranır.
 *
 * `process.env.NEXT_PUBLIC_…` ifadesi Next tarafından derleme anında değerle
 * değiştirilir; bu yüzden değişken dinamik okunmaz, adı olduğu gibi yazılır.
 */
export function bulutAcikMi(): boolean {
  return process.env.NEXT_PUBLIC_BULUT_ACIK === '1'
}
