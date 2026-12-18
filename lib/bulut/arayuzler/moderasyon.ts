import type { Sonuc } from '../hata'
import type { ModerasyonDurumu } from '../sozlesme/moderasyon'

/** Moderasyon belgesi + (gerekirse) profildeki son ad değişimi. */
export type ModerasyonOkuma = {
  durum: ModerasyonDurumu
  /**
   * Profildeki son ad değişimi (epoch ms). Yalnız yönetici ad değişimi istediyse
   * okunur (ek okuma bütçesi); aksi hâlde `null`.
   */
  adDegisim: number | null
}

/**
 * Kullanıcının kendi moderasyon durumu. Yalnız okur: yazma yolu yoktur
 * (yönetici konsoldan yazar, Rules istemciye yazma izni vermez).
 */
export interface ModerasyonServisi {
  oku(): Promise<Sonuc<ModerasyonOkuma>>
}
