import type {
  ArkadasKaydi,
  ArkadasServisi,
  EngelKaydi,
  GelenIstek,
  HaftalikOzet,
  KodKarti,
  OzetGirdisi,
  Profil,
  ProfilKarti,
} from '../arayuzler/arkadas'
import { basarisiz, tamam, tamamBos, type BulutHataKodu, type Sonuc } from '../hata'
import { adDegisimiKalanMs, kullaniciAdiniDogrula } from '../arkadas/kullanici-adi'
import { kodNormallestir, kodUret, type RastgeleKaynagi } from '../arkadas/kod'
import { ozetGecerliMi, ozetleriBirlestir } from '../arkadas/ozet-hesap'
import { ARKADAS_EN_COK, type SikayetSebebi, SIKAYET_SEBEPLERI } from '../sozlesme/arkadas-yollar'

type Zamanli = { kullaniciAdi: string; zaman: number; gizli?: boolean }

export type BellekKullaniciSecenegi = {
  /** Rules `dogrulanmis()`: e-postası doğrulanmış ya da Google/Apple. */
  dogrulanmis?: () => boolean
}

/**
 * Bellek içi sahte arkadaş "bulutu" — testler ve ön izleme için. Birden çok
 * kullanıcı AYNI dünyayı paylaşır (`servis(uid)`); böylece iki hesabın
 * etkileşimi (istek, kabul, engel, özet okuma) gerçek adapter gibi sınanır.
 *
 * `firestore.rules` kurallarının gözlemlenebilir sonuçlarını taklit eder
 * (doğrulanmamış hesap reddi, engel, tek yönlü okuma yok). Okuma sayacı
 * Firestore faturasını yansıtır: arkadaş özeti okuması `exists()` yüzünden
 * 2 okumadır. Kuralların kendisi emülatörde sınanır (`kurallar-test/`).
 */
export class BellekDunya {
  okumaSayisi = 0
  yazmaSayisi = 0
  /** Herhangi bir işlem çağrısı. */
  cagriSayisi = 0
  cevrimdisi = false
  siradakiHata: BulutHataKodu | null = null

  readonly profiller = new Map<string, Profil>()
  readonly adlar = new Map<string, string>()
  readonly kodlar = new Map<string, string>()
  /** uid → kod kartındaki resim. */
  readonly kodResimleri = new Map<string, string>()
  /** uid → profil kartı. */
  readonly kartlar = new Map<string, ProfilKarti>()
  /** hedef → gönderen → istek. */
  readonly istekler = new Map<string, Map<string, Zamanli>>()
  readonly arkadaslar = new Map<string, Map<string, Zamanli>>()
  readonly engeller = new Map<string, Map<string, Zamanli>>()
  readonly sikayetler: Array<{ kimden: string; hedef: string; sebep: SikayetSebebi; zaman: number }> = []
  /** `uid/haftaKodu` → özet. */
  readonly ozetler = new Map<string, HaftalikOzet>()

  constructor(
    readonly saat: () => number = () => Date.now(),
    readonly rastgele?: RastgeleKaynagi,
  ) {}

  servis(uid: string, secenek: BellekKullaniciSecenegi = {}): BellekArkadas {
    return new BellekArkadas(this, uid, secenek.dogrulanmis ?? (() => true))
  }

  /** İç yardımcı: ikili haritadan (alt harita) al, yoksa oluştur. */
  alt(harita: Map<string, Map<string, Zamanli>>, anahtar: string): Map<string, Zamanli> {
    let a = harita.get(anahtar)
    if (!a) {
      a = new Map()
      harita.set(anahtar, a)
    }
    return a
  }
}

class BellekArkadas implements ArkadasServisi {
  constructor(
    private readonly d: BellekDunya,
    private readonly uid: string,
    private readonly dogrulanmis: () => boolean,
  ) {}

  /** İşlem başı: sayaç, enjekte hata, çevrimdışı, doğrulama kapısı. */
  private basla(dogrulamaGerek = true): Sonuc<never> | null {
    this.d.cagriSayisi += 1
    if (this.d.siradakiHata) {
      const kod = this.d.siradakiHata
      this.d.siradakiHata = null
      return basarisiz(kod, 'Sahte hata')
    }
    if (this.d.cevrimdisi) return basarisiz('cevrimdisi', 'Bağlantı yok.')
    if (dogrulamaGerek && !this.dogrulanmis()) {
      return basarisiz('dogrulanmamis', 'Arkadaşlık özellikleri için e-postanı doğrulaman gerekiyor.')
    }
    return null
  }

  private oku(n = 1) {
    this.d.okumaSayisi += n
  }
  private yaz(n = 1) {
    this.d.yazmaSayisi += n
  }

  private engelVar(a: string, b: string): boolean {
    return Boolean(this.d.engeller.get(a)?.has(b))
  }

  async profilOku(): Promise<Sonuc<Profil | null>> {
    const h = this.basla(false)
    if (h) return h
    this.oku()
    const p = this.d.profiller.get(this.uid)
    return tamam(p ? { ...p } : null)
  }

  async kullaniciAdiKoy(adHam: string, zorunluDegisim = false): Promise<Sonuc<Profil>> {
    const h = this.basla()
    if (h) return h
    const k = kullaniciAdiniDogrula(adHam)
    if (!k.tamam) return basarisiz('gecersiz', k.mesaj)
    const simdi = this.d.saat()
    this.oku()
    const mevcut = this.d.profiller.get(this.uid)
    if (mevcut?.kullaniciAdi === k.ad) {
      return zorunluDegisim ? basarisiz('gecersiz', 'Yeni bir kullanıcı adı seçmelisin.') : tamam({ ...mevcut })
    }
    if (mevcut && !zorunluDegisim) {
      const kalan = adDegisimiKalanMs(mevcut.adDegisim, simdi)
      if (kalan > 0) {
        const gun = Math.ceil(kalan / 86_400_000)
        return basarisiz('adBeklemede', `Adını yakın zamanda değiştirdin. ${gun} gün sonra tekrar değiştirebilirsin.`)
      }
    }
    if (this.d.adlar.has(k.ad)) return basarisiz('adAlinmis', 'Bu kullanıcı adı alınmış. Başka bir ad dene.')

    let kod = mevcut?.kod
    if (!kod) {
      for (let i = 0; i < 5 && !kod; i++) {
        const aday = kodUret(this.d.rastgele)
        if (!this.d.kodlar.has(aday)) kod = aday
      }
      if (!kod) return basarisiz('bilinmeyen', 'Arkadaş kodu üretilemedi. Tekrar dene.')
      this.d.kodlar.set(kod, this.uid)
      this.yaz()
    }
    if (mevcut) this.d.adlar.delete(mevcut.kullaniciAdi)
    this.d.adlar.set(k.ad, this.uid)
    const profil: Profil = mevcut ? { ...mevcut, kullaniciAdi: k.ad, adDegisim: simdi } : { uid: this.uid, kullaniciAdi: k.ad, kod, adDegisim: simdi }
    this.d.profiller.set(this.uid, profil)
    this.yaz(3)
    return tamam({ ...profil })
  }

  async kodum(): Promise<Sonuc<string>> {
    const p = await this.profilOku()
    if (!p.tamam) return p
    return p.deger ? tamam(p.deger.kod) : basarisiz('bulunamadi', 'Önce bir kullanıcı adı seç.')
  }

  async kodKarti(kodHam: string): Promise<Sonuc<KodKarti>> {
    const h = this.basla()
    if (h) return h
    const kod = kodNormallestir(kodHam)
    this.oku()
    const uid = kod ? this.d.kodlar.get(kod) : undefined
    if (!uid) return basarisiz('bulunamadi', 'Bu kodla bir kullanıcı bulunamadı.')
    const kullaniciAdi = this.d.profiller.get(uid)?.kullaniciAdi
    const resim = this.d.kodResimleri.get(uid)
    return tamam({ uid, ...(kullaniciAdi ? { kullaniciAdi } : {}), ...(resim ? { resim } : {}) })
  }

  async kodlaIstekGonder(kodHam: string): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    const kod = kodNormallestir(kodHam)
    if (!kod) return basarisiz('gecersiz', 'Kod 8 karakter olmalı (ör. ABCD-2345).')
    const ben = this.d.profiller.get(this.uid)
    if (!ben) return basarisiz('gecersiz', 'Önce bir kullanıcı adı seçmelisin.')
    this.oku()
    const hedef = this.d.kodlar.get(kod)
    const yok = () => basarisiz<void>('bulunamadi', 'Bu kodla bir kullanıcı bulunamadı.')
    if (!hedef) return yok()
    if (hedef === this.uid) return basarisiz('gecersiz', 'Bu senin kendi kodun.')
    // Engel yönü belli edilmez: kod yokmuş gibi.
    if (this.engelVar(hedef, this.uid) || this.engelVar(this.uid, hedef)) return yok()
    if (!this.d.profiller.has(hedef)) return yok()
    if ((this.d.arkadaslar.get(this.uid)?.size ?? 0) >= ARKADAS_EN_COK) {
      return basarisiz('gecersiz', `En çok ${ARKADAS_EN_COK} arkadaş ekleyebilirsin.`)
    }
    if (this.d.arkadaslar.get(this.uid)?.has(hedef)) return basarisiz('zatenVar', 'Bu kişiyle zaten arkadaşsınız.')
    this.oku(2)
    if (this.d.istekler.get(hedef)?.has(this.uid)) return basarisiz('zatenVar', 'Bu kişiye zaten istek gönderdin.')
    if (this.d.istekler.get(this.uid)?.has(hedef)) {
      return basarisiz('zatenVar', 'Bu kişi sana zaten istek göndermiş. İstekler bölümünden kabul edebilirsin.')
    }
    this.d.alt(this.d.istekler, hedef).set(this.uid, { kullaniciAdi: ben.kullaniciAdi, zaman: this.d.saat() })
    this.yaz()
    return tamamBos()
  }

  async gelenIstekler(): Promise<Sonuc<GelenIstek[]>> {
    const h = this.basla()
    if (h) return h
    const harita = this.d.istekler.get(this.uid)
    this.oku(Math.max(1, harita?.size ?? 0))
    return tamam([...(harita ?? [])].map(([uid, i]) => ({ uid, ...i })).sort((a, b) => b.zaman - a.zaman))
  }

  async istegiYanitla(uid: string, kabul: boolean): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    const gelen = this.d.istekler.get(this.uid)
    const istek = gelen?.get(uid)
    this.oku()
    if (!istek) return basarisiz('bulunamadi', 'İstek bulunamadı (geri çekilmiş olabilir).')
    if (!kabul) {
      gelen?.delete(uid)
      this.yaz()
      return tamamBos()
    }
    const ben = this.d.profiller.get(this.uid)
    const o = this.d.profiller.get(uid)
    if (!ben) return basarisiz('gecersiz', 'Önce bir kullanıcı adı seçmelisin.')
    if (!o) {
      gelen?.delete(uid) // Gönderen hesabını silmiş: artık anlamsız.
      this.yaz()
      return basarisiz('bulunamadi', 'Bu kullanıcı artık yok.')
    }
    if (this.engelVar(uid, this.uid) || this.engelVar(this.uid, uid)) return basarisiz('yetki', 'Bu işlem yapılamıyor.')
    if ((this.d.arkadaslar.get(this.uid)?.size ?? 0) >= ARKADAS_EN_COK) {
      return basarisiz('gecersiz', `En çok ${ARKADAS_EN_COK} arkadaş ekleyebilirsin.`)
    }
    const zaman = this.d.saat()
    this.d.alt(this.d.arkadaslar, this.uid).set(uid, { kullaniciAdi: o.kullaniciAdi, zaman })
    this.d.alt(this.d.arkadaslar, uid).set(this.uid, { kullaniciAdi: ben.kullaniciAdi, zaman })
    gelen?.delete(uid)
    this.yaz(3)
    return tamamBos()
  }

  async arkadaslar(): Promise<Sonuc<ArkadasKaydi[]>> {
    const h = this.basla()
    if (h) return h
    const harita = this.d.arkadaslar.get(this.uid)
    this.oku(Math.max(1, harita?.size ?? 0))
    return tamam([...(harita ?? [])].map(([uid, a]) => ({ uid, ...a })).sort((a, b) => a.kullaniciAdi.localeCompare(b.kullaniciAdi, 'tr')))
  }

  async arkadasiCikar(uid: string): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    this.d.arkadaslar.get(this.uid)?.delete(uid)
    this.d.arkadaslar.get(uid)?.delete(this.uid)
    this.yaz(2)
    return tamamBos()
  }

  async engelle(uid: string, kullaniciAdi: string): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    if (uid === this.uid) return basarisiz('gecersiz', 'Kendini engelleyemezsin.')
    this.d.alt(this.d.engeller, this.uid).set(uid, { kullaniciAdi, zaman: this.d.saat() })
    this.d.arkadaslar.get(this.uid)?.delete(uid)
    this.d.arkadaslar.get(uid)?.delete(this.uid)
    this.d.istekler.get(this.uid)?.delete(uid)
    this.d.istekler.get(uid)?.delete(this.uid)
    this.yaz(5)
    return tamamBos()
  }

  async engeliKaldir(uid: string): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    this.d.engeller.get(this.uid)?.delete(uid)
    this.yaz()
    return tamamBos()
  }

  async engellenenler(): Promise<Sonuc<EngelKaydi[]>> {
    const h = this.basla()
    if (h) return h
    const harita = this.d.engeller.get(this.uid)
    this.oku(Math.max(1, harita?.size ?? 0))
    return tamam([...(harita ?? [])].map(([uid, e]) => ({ uid, ...e })))
  }

  async sikayetEt(uid: string, sebep: SikayetSebebi): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    if (uid === this.uid || !(SIKAYET_SEBEPLERI as readonly string[]).includes(sebep)) {
      return basarisiz('gecersiz', 'Şikâyet gönderilemedi.')
    }
    this.d.sikayetler.push({ kimden: this.uid, hedef: uid, sebep, zaman: this.d.saat() })
    this.yaz()
    return tamamBos()
  }

  async ozetYaz(o: OzetGirdisi): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    const ben = this.d.profiller.get(this.uid)
    if (!ben) return basarisiz('gecersiz', 'Önce bir kullanıcı adı seçmelisin.')
    if (o.uid !== this.uid || !ozetGecerliMi(o)) return basarisiz('gecersiz', 'Özet geçersiz.')
    const anahtar = `${this.uid}/${o.haftaKodu}`
    this.oku()
    const eski = this.d.ozetler.get(anahtar) ?? null
    const birlesik = ozetleriBirlestir(eski, o)
    this.d.ozetler.set(anahtar, { ...birlesik, kullaniciAdi: ben.kullaniciAdi, guncelleme: this.d.saat() })
    this.yaz()
    if (o.resim) this.d.kodResimleri.set(this.uid, o.resim)
    else this.d.kodResimleri.delete(this.uid)
    this.d.kartlar.set(this.uid, { rozetler: o.vitrin ?? [], ...(o.resim ? { resim: o.resim } : {}) })
    return tamamBos()
  }

  async siralamaOku(haftaKodu: string, uidler: string[]): Promise<Sonuc<HaftalikOzet[]>> {
    const h = this.basla()
    if (h) return h
    const sonuc: HaftalikOzet[] = []
    for (const uid of uidler) {
      if (uid === this.uid) this.oku()
      else if (this.d.arkadaslar.get(this.uid)?.has(uid)) this.oku(2) // belge + arkadaşlık denetimi (exists)
      else continue
      if (this.d.arkadaslar.get(uid)?.get(this.uid)?.gizli) continue
      const o = this.d.ozetler.get(`${uid}/${haftaKodu}`)
      if (o) sonuc.push({ ...o, gunler: o.gunler.map((g) => ({ ...g })), rekorlar: o.rekorlar.map((r) => ({ ...r })) })
    }
    return tamam(sonuc)
  }

  async kartlariOku(uidler: string[]): Promise<Sonuc<Map<string, ProfilKarti>>> {
    const h = this.basla()
    if (h) return h
    const sonuc = new Map<string, ProfilKarti>()
    for (const uid of uidler) {
      if (!this.d.arkadaslar.get(this.uid)?.has(uid) && !this.d.istekler.get(this.uid)?.has(uid)) continue
      this.oku()
      const k = this.d.kartlar.get(uid)
      if (k) sonuc.set(uid, { ...k, rozetler: [...k.rozetler] })
    }
    return tamam(sonuc)
  }

  async calismamiGizle(uid: string, gizli: boolean): Promise<Sonuc<void>> {
    const h = this.basla()
    if (h) return h
    const bag = this.d.arkadaslar.get(this.uid)?.get(uid)
    if (!bag) return basarisiz('bulunamadi', 'Bu kişi arkadaşın değil.')
    bag.gizli = gizli
    this.yaz()
    return tamamBos()
  }

  async hesapVerisiniSil(): Promise<Sonuc<void>> {
    const h = this.basla(false)
    if (h) return h
    const p = this.d.profiller.get(this.uid)
    if (p) {
      this.d.adlar.delete(p.kullaniciAdi)
      this.d.kodlar.delete(p.kod)
    }
    this.d.profiller.delete(this.uid)
    this.d.kartlar.delete(this.uid)
    for (const diger of this.d.arkadaslar.get(this.uid)?.keys() ?? []) this.d.arkadaslar.get(diger)?.delete(this.uid)
    this.d.arkadaslar.delete(this.uid)
    this.d.istekler.delete(this.uid)
    // Giden bekleyen istekler (başkalarının gelen kutusunda).
    for (const gelen of this.d.istekler.values()) gelen.delete(this.uid)
    this.d.engeller.delete(this.uid)
    for (const a of [...this.d.ozetler.keys()]) if (a.startsWith(`${this.uid}/`)) this.d.ozetler.delete(a)
    this.yaz()
    return tamamBos()
  }
}
