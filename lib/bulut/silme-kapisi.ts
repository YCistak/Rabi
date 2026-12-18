import { basarisiz, type Sonuc } from './hata'

/**
 * Hesap silinirken arka plan yazımlarını (yedek, haftalık özet) durduran kapı.
 *
 * Veriler silindikten sonra hesap silinene kadar oturum açık kalır (oda ve
 * jeton temizliğiyle ~25 sn sürebilir). O arada çalışan senkron, silinen belgeyi
 * "bulutta yok" diye yeniden oluşturuyordu: hesap gidince belge yetim kalırdı.
 */

const silinenler = new Set<string>()
const surenler = new Map<string, Set<Promise<unknown>>>()

/** Kapıyı kapatır; dönen işlev yeniden açar (silme başarısız olursa). */
export function yazimlariDurdur(uid: string): () => void {
  silinenler.add(uid)
  return () => void silinenler.delete(uid)
}

/** Arka plan yazımı buradan geçer: kapı kapalıysa hiç başlamaz, açıksa süren iş olarak izlenir. */
export async function kapidanYaz<T>(uid: string, yaz: () => Promise<Sonuc<T>>): Promise<Sonuc<T>> {
  if (silinenler.has(uid)) return basarisiz('yetki', 'Hesap silinirken yedekleme durur.')
  const is = yaz()
  const kume = surenler.get(uid) ?? new Set()
  surenler.set(uid, kume.add(is))
  try {
    return await is
  } finally {
    kume.delete(is)
  }
}

/** Kapı kapanmadan önce başlamış yazımlar bitsin; en çok `ms` beklenir. */
export async function surenYazimlariBekle(uid: string, ms: number): Promise<void> {
  const kume = surenler.get(uid)
  if (!kume?.size) return
  let zaman: ReturnType<typeof setTimeout> | undefined
  await Promise.race([Promise.allSettled([...kume]), new Promise((coz) => (zaman = setTimeout(coz, ms)))])
  clearTimeout(zaman)
}
