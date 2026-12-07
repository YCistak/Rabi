/**
 * Yaş ve açık rıza kaydının yerel deposu (plan §6). Firebase'i bilmez; bulut
 * senkronu Faz 1'de aynı arayüzün arkasına eklenir. Kayıt hesaba (uid) bağlıdır:
 * aynı telefonda başka hesapla girilirse rıza yeniden alınır.
 */

/** Yaş beyanı kullanıcının kendi söylediğidir; doğum yılı ya da tarihi saklanmaz. */
export type YasGrubu = '13-17' | '18+'

export type RizaKaydi = {
  /** Kabul edilen metin sürümü (`RIZA_SURUMU`); metin değişince yeniden sorulur. */
  surum: number
  /** Kabul anı, ISO 8601. */
  tarih: string
  yasGrubu: YasGrubu
  /** 13–17 için "velim bilgilendirildi ve onay verdi" kutusu işaretlendi mi. */
  veliOnayi: boolean
}

export interface RizaDeposu {
  oku(uid: string): RizaKaydi | null
  yaz(uid: string, kayit: RizaKaydi): void
  /** Hesabın yerel çevrimiçi durumunu (rıza) siler; uygulama verilerine dokunmaz. */
  temizle(uid: string): void
}
