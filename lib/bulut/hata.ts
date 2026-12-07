/**
 * Çevrimiçi katmanın ortak hata ve sonuç tipleri.
 *
 * Ağ hataları istisna değil normal akıştır (çevrimdışı, kota, oturum düşmesi);
 * bu yüzden arayüzler **fırlatmaz**, `Sonuc<T>` döner. Firebase'e özgü hata
 * nesneleri (`FirebaseError` vb.) bu dosyadan dışarı sızmaz: adapter kendi
 * hatasını `BulutHatasi`na çevirir (`firebase/hata-esle.ts`).
 */

export type BulutHataKodu =
  | 'cevrimdisi'
  | 'kota'
  | 'yetki'
  | 'cakisma'
  | 'sema'
  | 'bulunamadi'
  | 'gecersiz'
  /** Kullanıcı sağlayıcı penceresini kapattı; hata değil, sessiz geçilir. */
  | 'iptal'
  /** Hassas işlem (hesap silme) için taze girişle yeniden doğrulama gerekiyor. */
  | 'yenidenGirisGerek'
  /** Arkadaş özellikleri e-postası doğrulanmamış hesaba kapalı (Rules `dogrulanmis()`). */
  | 'dogrulanmamis'
  /** Kullanıcı adı başkasında. */
  | 'adAlinmis'
  /** Kullanıcı adı çok sık değiştirilmek isteniyor. */
  | 'adBeklemede'
  /** Zaten arkadaş ya da istek bekliyor. */
  | 'zatenVar'
  | 'bilinmeyen'

export class BulutHatasi extends Error {
  constructor(
    readonly kod: BulutHataKodu,
    mesaj: string,
    /** Özgün hata; yalnızca hata ayıklama içindir, kullanıcıya gösterilmez ve günlüğe yazılmaz. */
    readonly neden?: unknown,
  ) {
    super(mesaj)
    this.name = 'BulutHatasi'
  }
}

export type Sonuc<T> = { tamam: true; deger: T } | { tamam: false; hata: BulutHatasi }

export function tamam<T>(deger: T): Sonuc<T> {
  return { tamam: true, deger }
}

export function tamamBos(): Sonuc<void> {
  return { tamam: true, deger: undefined }
}

export function basarisiz<T = never>(kod: BulutHataKodu, mesaj: string, neden?: unknown): Sonuc<T> {
  return { tamam: false, hata: new BulutHatasi(kod, mesaj, neden) }
}
