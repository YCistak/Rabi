import {
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  runTransaction,
  serverTimestamp,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type DocumentSnapshot,
} from 'firebase/firestore'
import type { BelgeOzeti, BelgeYazimi, BelgeZarfi, BulutDepo } from '../arayuzler/depo'
import { BulutHatasi, basarisiz, tamam, tamamBos, type Sonuc } from '../hata'
import { dtodanZarfa, zarfiDtoyaCevir } from '../sozlesme/dto'
import { BELGE_EN_COK, BELGELER_KOLEKSIYONU, KULLANICILAR_KOLEKSIYONU, belgeKimligi } from '../sozlesme/yollar'
import { kapidanYaz } from '../silme-kapisi'
import { firestoreAl } from './baslat'
import { firebaseHatasiniEsle } from './hata-esle'
import { silmeAdimi } from './silme-adimi'

/**
 * `BulutDepo`nun Firestore uygulaması (plan §4.1, §5.2). Yol:
 * `kullanicilar/{uid}/belgeler/{anahtar[-yıl]}`; alanlar `ZarfDto`.
 *
 * Sürüm kilidi iki katlı: istemci işlem (transaction) içinde belgeleri okuyup
 * beklenen sürümü denetler; Rules ayrıca `surum + 1` ister (eski uygulama ya
 * da kurcalanmış istemci de bozamaz). Firestore tipleri (`Timestamp`,
 * `DocumentSnapshot`, `FirebaseError`) bu dosyadan dışarı çıkmaz.
 */

/** Depo bağlamında hata: izin hatası "oturum/yetki", çekişme "çakışma". */
export function depoHatasiniEsle(hata: unknown): BulutHatasi {
  if (hata instanceof BulutHatasi) return hata
  const kod = String((hata as { code?: unknown })?.code ?? '').toLowerCase()
  if (kod.includes('aborted')) return new BulutHatasi('cakisma', 'Yedek başka bir cihazda değişmiş.', hata)
  if (kod.includes('deadline-exceeded')) return new BulutHatasi('cevrimdisi', 'Bağlantı zaman aşımına uğradı.', hata)
  if (kod.includes('permission-denied') || kod.includes('unauthenticated')) {
    return new BulutHatasi('yetki', 'Yedeğe erişilemedi. Çıkış yapıp yeniden giriş yapmayı dene.', hata)
  }
  if (kod.includes('resource-exhausted')) {
    return new BulutHatasi('kota', 'Bulutun günlük sınırı doldu; yedek yarın kaldığı yerden sürer.', hata)
  }
  return firebaseHatasiniEsle(hata)
}

async function sarmala<T>(is: () => Promise<T>): Promise<Sonuc<T>> {
  try {
    return tamam(await is())
  } catch (hata) {
    return { tamam: false, hata: depoHatasiniEsle(hata) }
  }
}

function zamanMs(d: DocumentData): number {
  const g = d.guncelleme as { toMillis?: () => number } | undefined
  return typeof g?.toMillis === 'function' ? g.toMillis() : 0
}

function zarfaCevir(s: DocumentSnapshot | QueryDocumentSnapshot): BelgeZarfi | null {
  const d = s.data()
  return d ? dtodanZarfa(d, zamanMs(d)) : null
}

class FirestoreDepo implements BulutDepo {
  constructor(
    private readonly uid: string,
    private readonly rizaSurumu: number,
  ) {}

  private koleksiyon() {
    return collection(firestoreAl(), KULLANICILAR_KOLEKSIYONU, this.uid, BELGELER_KOLEKSIYONU)
  }

  private belge(anahtar: string, yil?: number) {
    return doc(firestoreAl(), KULLANICILAR_KOLEKSIYONU, this.uid, BELGELER_KOLEKSIYONU, belgeKimligi(anahtar, yil))
  }

  oku(anahtar: string, yil?: number): Promise<Sonuc<BelgeZarfi | null>> {
    return sarmala(async () => zarfaCevir(await getDoc(this.belge(anahtar, yil))))
  }

  tumunuOku(): Promise<Sonuc<BelgeZarfi[]>> {
    return sarmala(async () => {
      const s = await getDocs(this.koleksiyon())
      return s.docs.map(zarfaCevir).filter((z): z is BelgeZarfi => z !== null)
    })
  }

  async yazToplu(yazimlar: BelgeYazimi[]): Promise<Sonuc<void>> {
    if (yazimlar.length === 0) return tamamBos()
    // İşlem en çok 500 yazma alır; günlük tavan bunun çok altında.
    if (yazimlar.length > 400) return basarisiz('gecersiz', 'Tek seferde çok fazla yedek belgesi.')
    for (const { zarf } of yazimlar) {
      if (zarf.boyut > BELGE_EN_COK) return basarisiz('gecersiz', 'Yedek belgesi bulut sınırını aşıyor.')
    }
    const db = firestoreAl()
    return kapidanYaz(this.uid, () => sarmala(() =>
      runTransaction(
        db,
        async (t) => {
          const refs = yazimlar.map(({ zarf }) => this.belge(zarf.anahtar, zarf.yil))
          const anlik = await Promise.all(refs.map((r) => t.get(r)))
          anlik.forEach((s, i) => {
            const mevcut = s.exists() ? (s.data().surum as number) : null
            if (mevcut !== yazimlar[i].beklenenSurum) {
              throw new BulutHatasi('cakisma', 'Yedek başka bir cihazda değişmiş.')
            }
          })
          refs.forEach((r, i) => {
            t.set(r, { ...zarfiDtoyaCevir(yazimlar[i].zarf, this.rizaSurumu), guncelleme: serverTimestamp() })
          })
        },
        // Çekişmede yeniden deneme anlamsız: okunan sürüm değişmişse zaten çakışma.
        { maxAttempts: 1 },
      ),
    ))
  }

  listele(): Promise<Sonuc<BelgeOzeti[]>> {
    return sarmala(async () => {
      const s = await getDocs(this.koleksiyon())
      const sonuc: BelgeOzeti[] = []
      for (const d of s.docs) {
        const z = zarfaCevir(d)
        if (z) sonuc.push({ anahtar: z.anahtar, ...(z.yil === undefined ? {} : { yil: z.yil }), surum: z.surum, boyut: z.boyut, guncelleme: z.guncelleme })
      }
      return sonuc
    })
  }

  tumunuSil(): Promise<Sonuc<void>> {
    return sarmala(async () => {
      // Sunucudan: `getDocs` bağlantı yokken boş önbelleği döndürür, "silinecek
      // bir şey yok" sanılıp hesap silinir ve yedek yetim kalırdı.
      const s = await silmeAdimi(getDocsFromServer(this.koleksiyon()))
      // Toplu silme en çok 500 işlem; parça parça.
      for (let i = 0; i < s.docs.length; i += 400) {
        const b = writeBatch(firestoreAl())
        for (const d of s.docs.slice(i, i + 400)) b.delete(d.ref)
        await silmeAdimi(b.commit())
      }
    })
  }
}

export function firebaseDepoOlustur(uid: string, rizaSurumu: number): BulutDepo {
  return new FirestoreDepo(uid, rizaSurumu)
}
