import { ANAHTARLAR } from '../../depo'

/**
 * Senkron kuyruğunun kalıcı durumu (plan §8.4: uygulama kapanıp açılınca
 * kaldığı yerden sürer). `rabi-bulut-senkron` anahtarında, yedeğe girmez.
 * Tek hesap tutulur: başka hesapla girilince durum sıfırlanır (o hesabın
 * bulutuyla ilk eşleşme yeniden yapılır).
 */

export type BelgeKaydi = {
  /** Bulutta bilinen son sürüm (CAS için beklenen sürüm). */
  surum: number
  /** Bu belge için en son eşitlenen yerel içeriğin karması. */
  karma: string
}

export type KaliciDurum = {
  uid: string
  /** Giriş + rıza var ve senkron açık; arka plan başlatıcısı buna bakar. */
  aktif: boolean
  /** Bu hesabın bulutuyla ilk karşılaşma çözüldü mü (boş bulut ya da geri yükleme / bilinçli yedekleme). */
  ilkEslesme: boolean
  /** Belge kimliği → bilinen bulut sürümü ve eşitlenen karma. */
  belgeler: Record<string, BelgeKaydi>
  /** Anahtar → bu cihazdaki son değişim (epoch ms); çakışmada "yeni olan kazanır" ölçütü. */
  degisim: Record<string, number>
  /** Belge kimliği → buluttaki daha yeni sürümün zamanı; bu cihazdaki eski hâl üzerine yazılmadı. */
  bulutYeni: Record<string, number>
  /** Günlük yazma sayacının günü ('YYYY-AA-GG', yerel) ve sayısı. */
  gun: string
  yazilan: number
  /** Kota hatası alınan gün: o gün otomatik gönderim durur (plan §5.3). */
  kotaGunu: string | null
  /** İlk yedeğin günü: o gün tavan yüksek (ilk yükleme bütün anahtarları gönderir). */
  ilkYedekGunu: string | null
  sonSenkron: number | null
  /** Sınırı aştığı için gönderilemeyen belgeler (kullanıcıya anlamlı not). */
  buyukBelgeler: string[]
}

export interface DurumDeposu {
  oku(): KaliciDurum | null
  yaz(d: KaliciDurum): void
  temizle(): void
}

export function bosDurum(uid: string, gun: string): KaliciDurum {
  return {
    uid,
    aktif: true,
    ilkEslesme: false,
    belgeler: {},
    degisim: {},
    bulutYeni: {},
    gun,
    yazilan: 0,
    kotaGunu: null,
    ilkYedekGunu: null,
    sonSenkron: null,
    buyukBelgeler: [],
  }
}

function durumMu(d: unknown): d is KaliciDurum {
  if (typeof d !== 'object' || d === null) return false
  const o = d as Record<string, unknown>
  return typeof o.uid === 'string' && typeof o.belgeler === 'object' && o.belgeler !== null && typeof o.gun === 'string'
}

/** Yerel saatle 'YYYY-AA-GG'. */
export function gunAnahtari(ms: number): string {
  const t = new Date(ms)
  const iki = (n: number) => String(n).padStart(2, '0')
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`
}

export function yerelDurumDeposu(
  saklama: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = () => globalThis.localStorage,
): DurumDeposu {
  return {
    oku() {
      try {
        const ham = saklama()?.getItem(ANAHTARLAR.bulutSenkron)
        const veri: unknown = ham ? JSON.parse(ham) : null
        return durumMu(veri) ? { ...bosDurum(veri.uid, veri.gun), ...veri } : null
      } catch {
        return null
      }
    },
    yaz(d) {
      try {
        saklama()?.setItem(ANAHTARLAR.bulutSenkron, JSON.stringify(d))
      } catch {
        // Depo doluysa durum kalıcı olmaz; bir sonraki açılışta karmalar yeniden karşılaştırılır.
      }
    },
    temizle() {
      try {
        saklama()?.removeItem(ANAHTARLAR.bulutSenkron)
      } catch {
        // erişilemiyor
      }
    },
  }
}

/** Bellek içi durum deposu (testler). */
export function bellekDurumDeposu(baslangic: KaliciDurum | null = null): DurumDeposu & { deger: KaliciDurum | null } {
  const depo = {
    deger: baslangic,
    oku: () => (depo.deger ? (JSON.parse(JSON.stringify(depo.deger)) as KaliciDurum) : null),
    yaz: (d: KaliciDurum) => {
      depo.deger = JSON.parse(JSON.stringify(d)) as KaliciDurum
    },
    temizle: () => {
      depo.deger = null
    },
  }
  return depo
}
