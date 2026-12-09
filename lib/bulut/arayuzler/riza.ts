/**
 * Yasal metinlerin kabul kaydının yerel deposu (plan §6). Firebase'i bilmez;
 * kayıt hesaba (uid) bağlıdır. Yaş ya da doğum bilgisi saklanmaz.
 */

export type RizaKaydi = {
  /** Kabul edilen metin sürümü (`RIZA_SURUMU`); metin değişince sonraki girişte yeni sürümle yazılır. */
  surum: number
  /** Kabul anı, ISO 8601. */
  tarih: string
}

export interface RizaDeposu {
  oku(uid: string): RizaKaydi | null
  yaz(uid: string, kayit: RizaKaydi): void
  /** Hesabın yerel çevrimiçi durumunu (kabul) siler; uygulama verilerine dokunmaz. */
  temizle(uid: string): void
}
