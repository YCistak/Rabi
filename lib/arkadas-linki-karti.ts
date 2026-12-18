/**
 * Arkadaş linkinin kartı ne gösterir (saf). Bileşen: `components/arkadas-linki-karti.tsx`.
 */

export type KartGirdisi = {
  cevrimici: boolean
  /** Oturum okundu mu. */
  oturumHazir: boolean
  hesapVar: boolean
  /** E-postası doğrulanmış ya da Google/Apple. */
  dogrulandi: boolean
  askida: boolean
  yeniAdGerek: boolean
  /** Kendi arkadaş kodum: `undefined` okunuyor, `null` kullanıcı adı seçilmemiş, `'hata'` okunamadı. */
  kendiKodum: string | null | undefined | 'hata'
  linkKodu: string
  /** Linkin sahibi: `undefined` okunuyor, `'yok'` kod ya da hesap yok, `'kapali'` hesap askıda. */
  kisi: object | undefined | 'yok' | 'kapali'
}

export type KartDurumu =
  | { tur: 'bekle' }
  | { tur: 'gonder' }
  /** Yapılacak bir şey yok, yalnız bilgi. */
  | { tur: 'bilgi'; metin: string }
  /** Önce hesap ekranında bir adım gerek. */
  | { tur: 'hesap'; metin: string; dugme: string }

export function kartDurumu(g: KartGirdisi): KartDurumu {
  if (!g.cevrimici) return { tur: 'bilgi', metin: 'Bağlantın yok. İnternete bağlanıp linke yeniden dokun.' }
  if (!g.oturumHazir) return { tur: 'bekle' }
  if (!g.hesapVar) return { tur: 'hesap', metin: 'İstek göndermek için bir hesabın olmalı. Hesabını açınca buradan devam edersin.', dugme: 'Hesap aç' }
  if (!g.dogrulandi) return { tur: 'hesap', metin: 'İstek göndermek için önce e-postanı doğrula.', dugme: 'Hesabıma git' }
  if (g.askida) return { tur: 'bilgi', metin: 'Hesabın askıda olduğu için istek gönderemezsin.' }
  if (g.yeniAdGerek) return { tur: 'hesap', metin: 'İstek göndermek için önce yeni bir kullanıcı adı seç.', dugme: 'Hesabıma git' }
  if (g.kendiKodum === undefined) return { tur: 'bekle' }
  if (g.kendiKodum === 'hata') return { tur: 'bilgi', metin: 'Hesabın okunamadı. Linke yeniden dokunup tekrar dene.' }
  if (g.kendiKodum === null) return { tur: 'hesap', metin: 'İstek göndermek için önce kullanıcı adını seç.', dugme: 'Hesabıma git' }
  if (g.kendiKodum === g.linkKodu) return { tur: 'bilgi', metin: 'Bu senin kendi linkin. Arkadaşına gönder, o dokununca sana istek gelir.' }
  if (g.kisi === undefined) return { tur: 'bekle' }
  if (g.kisi === 'yok') return { tur: 'bilgi', metin: 'Bu link artık geçerli değil. Arkadaşın hesabını silmiş olabilir.' }
  if (g.kisi === 'kapali') return { tur: 'bilgi', metin: 'Bu hesaba şu anda istek gönderilemiyor.' }
  return { tur: 'gonder' }
}

/** Yeniden denemek sonucu değiştirir mi (ağ, kota) yoksa cevap kesin mi (zaten arkadaş, kod yok). */
export const yenidenDenenir = (kod: string): boolean => !['gecersiz', 'bulunamadi', 'zatenVar', 'yetki'].includes(kod)
