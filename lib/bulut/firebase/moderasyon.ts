import { doc, getDoc } from 'firebase/firestore'
import type { ModerasyonOkuma, ModerasyonServisi } from '../arayuzler/moderasyon'
import { tamam, type Sonuc } from '../hata'
import { moderasyonuCoz, MODERASYON_BELGESI, MODERASYON_KOLEKSIYONU } from '../sozlesme/moderasyon'
import { KULLANICILAR_KOLEKSIYONU } from '../sozlesme/yollar'
import { firestoreAl } from './baslat'
import { firebaseHatasiniEsle } from './hata-esle'

/** `Timestamp` → epoch ms; başka tür (elle bozuk yazılmış alan) `null`. */
function zamanMs(v: unknown): number | null {
  const t = v as { toMillis?: () => number } | null | undefined
  return typeof t?.toMillis === 'function' ? t.toMillis() : null
}

class FirestoreModerasyon implements ModerasyonServisi {
  constructor(private readonly uid: string) {}

  async oku(): Promise<Sonuc<ModerasyonOkuma>> {
    try {
      const db = firestoreAl()
      const s = await getDoc(doc(db, KULLANICILAR_KOLEKSIYONU, this.uid, MODERASYON_KOLEKSIYONU, MODERASYON_BELGESI))
      const durum = moderasyonuCoz(s.exists() ? s.data() : undefined, zamanMs)
      let adDegisim: number | null = null
      // Profil yalnız yönetici ad değişimi istediyse okunur: olağan açılış tek okuma.
      if (durum.adDegistirTarihi !== null) {
        const p = await getDoc(doc(db, KULLANICILAR_KOLEKSIYONU, this.uid))
        adDegisim = p.exists() ? zamanMs(p.data().ad_degisim) : null
      }
      return tamam({ durum, adDegisim })
    } catch (hata) {
      return { tamam: false, hata: firebaseHatasiniEsle(hata) }
    }
  }
}

export function firebaseModerasyonOlustur(uid: string): ModerasyonServisi {
  return new FirestoreModerasyon(uid)
}
