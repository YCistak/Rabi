import { ANAHTARLAR, depo } from './depo'
import { kodNormallestir } from './bulut/arkadas/kod'

/**
 * Dokunulan arkadaş linki. Hesap açmak uygulamadan çıkmayı (e-posta doğrulama)
 * gerektirebildiği için cihazda saklanır; kart kapanınca silinir.
 */
export type BekleyenArkadas = {
  kod: string
  /** Epoch ms. */
  zaman: number
  /** "Hesap aç"a basıldı: kart ancak kullanıcı adı seçilince yeniden gelir. */
  hesapBekliyor: boolean
}

/** Eski bir linkin kartı haftalar sonra hesap açılınca çıkmasın. */
const OMUR_MS = 7 * 86_400_000

export const bekleyenArkadas = {
  oku(simdi = Date.now()): BekleyenArkadas | null {
    const h = depo.oku<Partial<BekleyenArkadas> | null>(ANAHTARLAR.bekleyenArkadas, null)
    if (!h || typeof h.kod !== 'string' || typeof h.zaman !== 'number') return null
    const kod = kodNormallestir(h.kod)
    if (!kod || simdi - h.zaman > OMUR_MS) return null
    return { kod, zaman: h.zaman, hesapBekliyor: h.hesapBekliyor === true }
  },
  yaz: (b: BekleyenArkadas): void => void depo.yaz(ANAHTARLAR.bekleyenArkadas, b),
  sil: (): void => void depo.yaz(ANAHTARLAR.bekleyenArkadas, null),
}
