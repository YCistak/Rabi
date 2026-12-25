import { depoDinleyicisiKur } from './olay'
import { GeriYuklemeErtelendi } from './yenileme-kapisi'
import type { GeriYuklemeSonucu, GeriYuklemeUygulayici, GonderimSonucu, SenkronMotoru } from './motor'

/**
 * Buluttaki yedeğin kendiliğinden birleştirilmesi (elle "geri yükle" düğmesi
 * yok). Verilmezse yönetici eski davranışta kalır: bekler (testler).
 */
export type OtomatikBirlestirme = {
  /** Ekranı ve yerel veriyi değiştirmek için güvenli an. */
  uygunMu?: () => boolean
  /** Birleşmiş değerleri yerel depoya yazan işlev (üretimde `varsayilanYerelUygulayici`). */
  uygulayici: () => Promise<GeriYuklemeUygulayici>
  /** Birleştirme yerel depoya yazıldı: ekranlar yeni veriyi okusun (üretimde sayfa yenilenir). */
  birlesti: (r: Extract<GeriYuklemeSonucu, { tur: 'tamam' }>) => void
}

/**
 * Senkron zamanlayıcısı: motoru ne zaman çalıştıracağına karar verir
 * (plan §5.3). Tek örnek (`senkronYoneticisi`); React bilmez.
 *
 *  - Değişiklikten en erken 60 sn sonra bir gönderim (art arda değişiklikler
 *    tek gönderimde toplanır; süre her değişiklikte uzamaz).
 *  - Uygulama arka plana geçerken bir kez, bağlantı geri gelince bir kez.
 *  - Çevrimdışı/hata: üstel geri çekilme 1 sn → 5 dk.
 *  - Kota ya da günlük tavan: saatte bir yalnız yerel denetim (motor aynı gün
 *    ağa çıkmaz), gün dönünce kaldığı yerden.
 *  - Otomatik birleştirme (verildiyse): bu hesabın bulutuyla ilk karşılaşmada
 *    (yeni cihaz) ve oturumun ilk başarılı gönderiminde bulut bazı belgelerde
 *    daha yeniyse buluttaki yedek bu cihazdakiyle birleştirilir (kayıp yok,
 *    motorun `geriYukle` yolu). Oturum ortasında bulunan "bulut daha yeni"
 *    bir sonraki açılışa kalır: kullanıcı bir şey yazarken sayfa yenilenmesin.
 */

export type YedekDurumTuru =
  | 'kapali'
  | 'acik'
  | 'gonderiliyor'
  | 'duraklatildi'
  | 'kota'
  | 'cevrimdisi'
  | 'geriYuklemeBekliyor'
  | 'hata'

export type YedekDurumu = {
  tur: YedekDurumTuru
  sonSenkron: number | null
  /** Kullanıcıya gösterilecek sakin açıklama (yoksa durum adından). */
  mesaj?: string
  /** Bazı belgelerde bulut bu cihazdakinden yeni; geri yükleme önerilir. */
  bulutDahaYeni: boolean
  /** Sınırı aştığı için gönderilemeyen belge sayısı. */
  buyukBelgeSayisi: number
}

export type Zamanlayici = {
  kur(fn: () => void, ms: number): unknown
  iptal(kimlik: unknown): void
  simdi(): number
}

const VARSAYILAN_ZAMANLAYICI: Zamanlayici = {
  kur: (fn, ms) => setTimeout(fn, ms),
  iptal: (k) => clearTimeout(k as ReturnType<typeof setTimeout>),
  simdi: () => Date.now(),
}

export const DEGISIKLIK_GECIKMESI = 60_000
export const ACILIS_GECIKMESI = 5_000
export const GERI_CEKILME_EN_COK = 5 * 60_000
export const DURAKLAMA_DENETIMI = 60 * 60_000

export const DURUM_METINLERI = {
  tavan: 'Bugünkü yedekleme sınırına ulaşıldı; kalan değişiklikler yarın gönderilir.',
  kota: 'Bulutun günlük sınırı doldu. Uygulama normal çalışıyor; yedek yarın kaldığı yerden sürer.',
  cevrimdisi: 'Bağlantı yok. Değişiklikler telefonda güvende; bağlantı gelince yedeklenir.',
  geriYuklemeBekliyor: 'Buluttaki yedek bu telefondakilerle birleştiriliyor…',
} as const

export class SenkronYoneticisi {
  private motor: SenkronMotoru | null = null
  private uid: string | null = null
  private zaman: unknown = null
  private zamanAt = 0
  private geriCekilme = 0
  private dinleyiciler = new Set<(d: YedekDurumu) => void>()
  private birakilacaklar: Array<() => void> = []
  private oto: OtomatikBirlestirme | null = null
  /** Oturumun ilk başarılı gönderimi henüz olmadı ("bulut daha yeni" yalnız o an birleştirilir). */
  private ilkCalisma = false
  private son: YedekDurumu = { tur: 'kapali', sonSenkron: null, bulutDahaYeni: false, buyukBelgeSayisi: 0 }

  constructor(
    private readonly z: Zamanlayici = VARSAYILAN_ZAMANLAYICI,
    private readonly olaylariDinle = typeof window !== 'undefined',
  ) {}

  aktifUid(): string | null {
    return this.motor ? this.uid : null
  }

  /** Aynı hesap için ikinci çağrı etkisiz. */
  baslat(motor: SenkronMotoru, uid: string, oto: OtomatikBirlestirme | null = null): void {
    if (this.motor && this.uid === uid) return
    this.durdur()
    this.motor = motor
    this.uid = uid
    this.oto = oto
    this.ilkCalisma = true
    this.birakilacaklar.push(
      depoDinleyicisiKur((anahtar) => {
        if (motor.degisti(anahtar)) this.planla(DEGISIKLIK_GECIKMESI)
      }),
    )
    if (this.olaylariDinle) {
      const gorunurluk = () => {
        if (document.visibilityState === 'hidden') void this.calistir()
      }
      const cevrimici = () => void this.calistir()
      document.addEventListener('visibilitychange', gorunurluk)
      window.addEventListener('online', cevrimici)
      this.birakilacaklar.push(() => document.removeEventListener('visibilitychange', gorunurluk))
      this.birakilacaklar.push(() => window.removeEventListener('online', cevrimici))
    }
    this.guncelle({ tur: 'acik' })
    this.planla(ACILIS_GECIKMESI)
  }

  durdur(): void {
    this.zamaniIptal()
    for (const b of this.birakilacaklar.splice(0)) b()
    this.motor = null
    this.uid = null
    this.oto = null
    this.geriCekilme = 0
    this.guncelle({ tur: 'kapali' })
  }

  durum(): YedekDurumu {
    return this.son
  }

  abone(fn: (d: YedekDurumu) => void): () => void {
    this.dinleyiciler.add(fn)
    fn(this.son)
    return () => {
      this.dinleyiciler.delete(fn)
    }
  }

  /** En erken `ms` sonra çalıştırır; daha erken planlanmış bir çalıştırma varsa onu korur. */
  planla(ms: number): void {
    if (!this.motor) return
    const hedef = this.z.simdi() + ms
    if (this.zaman !== null && this.zamanAt <= hedef) return
    this.zamaniIptal()
    this.zamanAt = hedef
    this.zaman = this.z.kur(() => {
      this.zaman = null
      void this.calistir()
    }, ms)
  }

  private zamaniIptal(): void {
    if (this.zaman !== null) this.z.iptal(this.zaman)
    this.zaman = null
  }

  /** Şimdi gönder (zamanlayıcıdan, arka plana geçişte, bağlantı gelince). */
  async calistir(): Promise<GonderimSonucu | null> {
    const motor = this.motor
    if (!motor) return null
    this.zamaniIptal()
    this.guncelle({ tur: 'gonderiliyor' })
    const r = await motor.gonder()
    if (this.motor !== motor) return r
    switch (r.tur) {
      case 'tamam':
      case 'degisiklikYok':
        this.geriCekilme = 0
        this.guncelle({ tur: 'acik' })
        break
      case 'tavan':
        this.guncelle({ tur: 'duraklatildi', mesaj: DURUM_METINLERI.tavan })
        this.planla(DURAKLAMA_DENETIMI)
        break
      case 'kota':
        this.guncelle({ tur: 'kota', mesaj: DURUM_METINLERI.kota })
        this.planla(DURAKLAMA_DENETIMI)
        break
      case 'geriYuklemeBekliyor':
        this.guncelle({ tur: 'geriYuklemeBekliyor', mesaj: DURUM_METINLERI.geriYuklemeBekliyor })
        break
      case 'izinYok':
        this.guncelle({ tur: 'kapali' })
        break
      case 'mesgul':
        this.guncelle({ tur: 'acik' })
        break
      case 'cevrimdisi':
        this.guncelle({ tur: 'cevrimdisi', mesaj: DURUM_METINLERI.cevrimdisi })
        this.geriCek()
        break
      case 'cakisma':
        this.guncelle({ tur: 'acik' })
        this.geriCek()
        break
      case 'hata':
        this.guncelle({ tur: 'hata', mesaj: r.mesaj })
        this.geriCek()
        break
    }
    if (this.oto && this.motor === motor) {
      const basarili = r.tur === 'tamam' || r.tur === 'degisiklikYok'
      // Tavana takılıp bekleyen belge varken birleştirilmez: "bulut kazanır"
      // anahtarlarda gönderilmemiş yerel değişiklik ezilirdi.
      const bulutYeni = basarili && this.ilkCalisma && r.bekleyen === 0 && this.son.bulutDahaYeni
      if (basarili) this.ilkCalisma = false
      if (r.tur === 'geriYuklemeBekliyor' || bulutYeni) {
        if (this.oto.uygunMu?.() === false) this.birlesmeyiErtele()
        else await this.otomatikBirlestir()
      }
    }
    return r
  }

  private birlesmeyiErtele(): void {
    this.ilkCalisma = true
    this.guncelle({ tur: 'geriYuklemeBekliyor', mesaj: 'Ana sayfa boşalınca yedek birleştirilecek.' })
    this.planla(DEGISIKLIK_GECIKMESI)
  }

  private async otomatikBirlestir(): Promise<void> {
    const oto = this.oto
    if (!oto) return
    let uygula: GeriYuklemeUygulayici
    try {
      uygula = await oto.uygulayici()
    } catch {
      return
    }
    const r = await this.geriYukle(uygula)
    if (!r) return
    if (r.tur === 'tamam') oto.birlesti(r)
    else if (r.tur === 'bos') this.planla(ACILIS_GECIKMESI)
    // Yalnız bağlantı sorununda yeniden denenir; şema/izin hatası bir sonraki açılışa kalır (okuma bütçesi).
    else if (r.tur === 'hata' && r.kod === 'cevrimdisi') this.geriCek()
  }

  async geriYukle(uygula: GeriYuklemeUygulayici): Promise<GeriYuklemeSonucu | null> {
    const motor = this.motor
    if (!motor) return null
    this.zamaniIptal()
    this.guncelle({ tur: 'gonderiliyor' })
    let r: GeriYuklemeSonucu
    try {
      r = await motor.geriYukle(uygula)
    } catch (hata) {
      if (hata instanceof GeriYuklemeErtelendi) {
        if (this.motor === motor) this.birlesmeyiErtele()
        return { tur: 'mesgul' }
      }
      r = { tur: 'hata', kod: 'bilinmeyen', mesaj: hata instanceof Error ? hata.message : 'Geri yükleme yapılamadı.' }
    }
    if (this.motor !== motor) return r
    this.guncelle(r.tur === 'hata' ? { tur: 'hata', mesaj: r.mesaj } : { tur: 'acik' })
    // Birleşmiş hâl buluta da çıksın.
    if (r.tur === 'tamam') this.planla(ACILIS_GECIKMESI)
    return r
  }

  private geriCek(): void {
    const ms = Math.min(1000 * 2 ** this.geriCekilme, GERI_CEKILME_EN_COK)
    this.geriCekilme += 1
    this.planla(ms)
  }

  private guncelle(d: Pick<YedekDurumu, 'tur' | 'mesaj'>): void {
    const k = this.motor?.durum()
    this.son = {
      tur: d.tur,
      mesaj: d.mesaj,
      sonSenkron: k?.sonSenkron ?? this.son.sonSenkron,
      bulutDahaYeni: k ? Object.keys(k.bulutYeni).length > 0 : false,
      buyukBelgeSayisi: k?.buyukBelgeler.length ?? 0,
    }
    for (const fn of this.dinleyiciler) fn(this.son)
  }
}

let ornek: SenkronYoneticisi | null = null

/** Tek örnek, ilk gerekişinde kurulur (modül düzeyinde `new` bayrak kapalı derlemede ayıklanmayı engellerdi). */
export function senkronYoneticisi(): SenkronYoneticisi {
  ornek ??= new SenkronYoneticisi()
  return ornek
}
