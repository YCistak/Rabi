import type {
  OdaDavetiKaydi,
  OdaDurumu,
  OdaGorunumu,
  OdaSayaci,
  OdaServisi,
  OdaUyesi,
  SayacIstegi,
  SureOnerisi,
} from '../arayuzler/oda'
import { OdadanCikarilma } from '../arayuzler/oda'
import { basarisiz, tamam, tamamBos, type BulutHataKodu, type Sonuc } from '../hata'
import { kapanisAni, kopukSonAni, odaBayatMi, odaKoduUret, sahipDevralmaliMi, sayacGecisi, sonCikanSilerMi, uyeleriSirala } from '../oda/mantik'
import { ODA_KAPASITESI } from '../sozlesme/oda-yollar'
import type { OdaJetonu } from '../oda/anlik'
import { sayacSuresiniDegistir, sureOnerisiGuncelMi, sureOnerisiKimligiUret } from '../oda/sure-onerisi'

type Uye = { kullaniciAdi: string; durum: OdaDurumu; katilma: number }
type Oda = {
  sahip: string
  olusturma: number
  izinli: Set<string>
  uyeler: Map<string, Uye>
  sayac: OdaSayaci | null
  resimler: Map<string, string>
  kopuklar: Map<string, number>
  atilanlar: Set<string>
  oneriler: Map<string, SureOnerisi>
  /** Kopuklar beklenirken boş bırakıldı: bu andan sonra kodu bilen siler. */
  kapanis: number | null
}

/**
 * Bellek içi sahte oda "bulutu" — testler ve ön izleme için. Birden çok kullanıcı
 * AYNI merkezi paylaşır (`servis(uid, ad)`); gerçek adapter'ın (RTDB + Firestore
 * davetleri) gözlemlenebilir kurallarını taklit eder: `izinli` olmadan giriş yok,
 * yalnız sahip sayaç yazar, davet için arkadaşlık şart, kapasite, oda ömrü,
 * bağlantı kopunca presence düşer (`baglantiKopar` = `onDisconnect`). Kuralların
 * kendisi emülatörde sınanır (`kurallar-test/oda.kurallar.test.ts`).
 */
export class BellekOdaMerkezi {
  readonly odalar = new Map<string, Oda>()
  readonly sahipOda = new Map<string, string>()
  /** `kod/uid` → bildirim jetonu (gerçekte yalnız Worker okur). */
  readonly jetonlar = new Map<string, OdaJetonu>()
  /** alıcı → oda kodu → davet. */
  readonly davetler = new Map<string, Map<string, OdaDavetiKaydi>>()
  private readonly dinleyiciler = new Map<string, Set<() => void>>()
  private readonly arkadaslik = new Set<string>()
  cevrimdisi = false
  siradakiHata: BulutHataKodu | null = null

  constructor(
    /** SUNUCU saati. */
    readonly saat: () => number = () => Date.now(),
    private readonly kaynak?: (n: number) => Uint8Array,
  ) {}

  /** İki hesabı arkadaş yapar (Firestore `arkadaslar/…` bağının karşılığı). */
  arkadasYap(a: string, b: string): void {
    this.arkadaslik.add(`${a}|${b}`)
    this.arkadaslik.add(`${b}|${a}`)
  }

  arkadasMi(a: string, b: string): boolean {
    return this.arkadaslik.has(`${a}|${b}`)
  }

  /**
   * `yerelSaat`: bu istemcinin (kaymış olabilen) telefon saati; verilmezse sunucu
   * saatiyle aynıdır. Sunucu saatini ancak `baglan()` ofsetiyle bilir.
   */
  servis(uid: string, kullaniciAdi: string, yerelSaat?: () => number): BellekOda {
    return new BellekOda(this, uid, kullaniciAdi, yerelSaat ?? this.saat)
  }

  /** Bağlantı koptu: `onDisconnect` bu kullanıcının presence'ını siler (izin kalır). */
  baglantiKopar(uid: string): void {
    for (const [kod, o] of this.odalar) {
      if (!o.uyeler.delete(uid)) continue
      // `onDisconnect`: kopma anı yazılır (öteki üyeler "Bağlantısı koptu" görür).
      o.kopuklar.set(uid, this.saat())
      this.bildir(kod)
    }
  }

  private readonly kopuklar = new Set<string>()

  kopukMu(uid: string): boolean {
    return this.kopuklar.has(uid)
  }

  /** Telefon kilitlendi: istemci kopuk, hiçbir değişikliği görmez. `BellekOda.tazele` geri bağlar. */
  uyut(uid: string): void {
    this.kopuklar.add(uid)
    this.baglantiKopar(uid)
  }

  uyandir(uid: string): void {
    this.kopuklar.delete(uid)
  }

  dinle(kod: string, fn: () => void): () => void {
    let k = this.dinleyiciler.get(kod)
    if (!k) this.dinleyiciler.set(kod, (k = new Set()))
    k.add(fn)
    return () => k.delete(fn)
  }

  bildir(kod: string): void {
    for (const fn of [...(this.dinleyiciler.get(kod) ?? [])]) fn()
  }

  gorunum(kod: string): OdaGorunumu | null {
    const o = this.odalar.get(kod)
    if (!o) return null
    const uyeler: OdaUyesi[] = [...o.uyeler].map(([uid, u]) => ({ uid, ...u }))
    return {
      kod,
      sahip: o.sahip,
      olusturma: o.olusturma,
      izinli: [...o.izinli],
      uyeler: uyeleriSirala(uyeler),
      sayac: o.sayac ? { ...o.sayac } : null,
      resimler: Object.fromEntries(o.resimler),
      kopuklar: Object.fromEntries(o.kopuklar),
      atilanlar: [...o.atilanlar],
    }
  }

  /** Odayı, izinlilere gönderilmiş davetleri ve sahip kaydını siler. */
  odayiSil(kod: string): void {
    const o = this.odalar.get(kod)
    if (!o) return
    for (const uid of o.izinli) this.davetler.get(uid)?.delete(kod)
    if (this.sahipOda.get(o.sahip) === kod) this.sahipOda.delete(o.sahip)
    for (const a of [...this.jetonlar.keys()]) if (a.startsWith(`${kod}/`)) this.jetonlar.delete(a)
    this.odalar.delete(kod)
    this.bildir(kod)
  }

  yeniKod(): string {
    for (let i = 0; i < 10; i++) {
      const kod = odaKoduUret(this.kaynak)
      if (!this.odalar.has(kod)) return kod
    }
    return odaKoduUret(this.kaynak)
  }
}

class BellekOda implements OdaServisi {
  private bagli = false
  private ofset = 0
  private kod: string | null = null
  private durum: OdaDurumu = 'calisiyor'
  private resim: string | null = null

  constructor(
    private readonly m: BellekOdaMerkezi,
    private readonly uid: string,
    private readonly ad: string,
    private readonly yerelSaat: () => number,
  ) {}

  baglan(): void {
    this.ofset = this.m.saat() - this.yerelSaat()
    this.bagli = true
  }

  askiyaAl(): void {
    this.bagli = false
    this.m.uyut(this.uid)
  }

  async tazele(): Promise<Sonuc<void>> {
    const kod = this.kod
    if (!kod) return basarisiz('bulunamadi', 'Odada değilsin.')
    if (this.m.cevrimdisi) return basarisiz('cevrimdisi', 'Bağlantı yok.')
    this.bagli = true
    this.m.uyandir(this.uid)
    const o = this.m.odalar.get(kod)
    if (o?.izinli.has(this.uid) && !o.uyeler.has(this.uid)) {
      o.uyeler.set(this.uid, { kullaniciAdi: this.ad, durum: this.durum, katilma: this.m.saat() })
      o.kopuklar.delete(this.uid)
      o.kapanis = null
    }
    this.m.bildir(kod)
    return o?.izinli.has(this.uid) ? tamamBos() : basarisiz('yetki', 'Oda artık yok.')
  }

  async kapat(): Promise<void> {
    await this.ayril()
    this.bagli = false
  }

  sunucuSimdi(): number {
    return this.yerelSaat() + this.ofset
  }

  /** İşlem kapısı: bağlı değilse, çevrimdışıysa ya da enjekte hata varsa. */
  private kapi(): Sonuc<void> | null {
    if (!this.bagli || this.m.cevrimdisi) return basarisiz('cevrimdisi', 'Bağlantı yok.')
    const h = this.m.siradakiHata
    if (h) {
      this.m.siradakiHata = null
      return basarisiz(h, 'Hata (sınama).')
    }
    return null
  }

  async odaOlustur(): Promise<Sonuc<string>> {
    const k = this.kapi()
    if (k) return k as Sonuc<string>
    const var_ = this.m.sahipOda.get(this.uid)
    if (var_) {
      const o = this.m.odalar.get(var_)
      if (o && !odaBayatMi(o.olusturma, this.m.saat())) return tamam(var_)
      this.m.odayiSil(var_)
      this.m.sahipOda.delete(this.uid)
    }
    const kod = this.m.yeniKod()
    this.m.odalar.set(kod, {
      sahip: this.uid,
      olusturma: this.m.saat(),
      izinli: new Set([this.uid]),
      uyeler: new Map(),
      sayac: null,
      resimler: new Map(),
      kopuklar: new Map(),
      atilanlar: new Set(),
      oneriler: new Map(),
      kapanis: null,
    })
    this.m.sahipOda.set(this.uid, kod)
    return tamam(kod)
  }

  async davetEt(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o) return basarisiz('bulunamadi', 'Oda bulunamadı.')
    if (o.sahip !== this.uid) return basarisiz('yetki', 'Yalnız oda sahibi davet edebilir.')
    if (o.atilanlar.has(uid)) return basarisiz('yetki', 'Bu arkadaş bu odaya yeniden davet edilemez.')
    if (!this.m.arkadasMi(this.uid, uid)) return basarisiz('yetki', 'Yalnız arkadaşlarını davet edebilirsin.')
    if (o.izinli.has(uid)) return basarisiz('zatenVar', 'Bu arkadaşın zaten davetli.')
    if (o.izinli.size >= ODA_KAPASITESI) return basarisiz('kota', `Oda en çok ${ODA_KAPASITESI} kişilik.`)
    o.izinli.add(uid)
    let l = this.m.davetler.get(uid)
    if (!l) this.m.davetler.set(uid, (l = new Map()))
    l.set(odaKodu, { odaKodu, gonderen: this.uid, gonderenAd: this.ad, zaman: this.m.saat() })
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  async davetiGeriAl(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o) return basarisiz('bulunamadi', 'Oda bulunamadı.')
    if (o.sahip !== this.uid) return basarisiz('yetki', 'Yalnız oda sahibi geri alabilir.')
    if (uid === this.uid) return basarisiz('gecersiz', 'Kendini çıkaramazsın.')
    o.izinli.delete(uid)
    o.uyeler.delete(uid)
    this.m.davetler.get(uid)?.delete(odaKodu)
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  async gelenDavetler(): Promise<Sonuc<OdaDavetiKaydi[]>> {
    const k = this.kapi()
    if (k) return k as Sonuc<OdaDavetiKaydi[]>
    return tamam([...(this.m.davetler.get(this.uid)?.values() ?? [])].sort((a, b) => b.zaman - a.zaman))
  }

  async davetiReddet(odaKodu: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    this.m.davetler.get(this.uid)?.delete(odaKodu)
    const o = this.m.odalar.get(odaKodu)
    if (o && o.sahip !== this.uid && !o.uyeler.has(this.uid)) {
      o.izinli.delete(this.uid)
      this.m.bildir(odaKodu)
    }
    return tamamBos()
  }

  async katil(odaKodu: string, durum: OdaDurumu): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o || odaBayatMi(o.olusturma, this.m.saat())) {
      this.m.davetler.get(this.uid)?.delete(odaKodu)
      return basarisiz('bulunamadi', 'Oda artık yok.')
    }
    if (o.atilanlar.has(this.uid)) return { tamam: false, hata: new OdadanCikarilma() }
    if (!o.izinli.has(this.uid)) return basarisiz('yetki', 'Bu odaya davetli değilsin.')
    if (this.kod && this.kod !== odaKodu) await this.ayril()
    o.uyeler.set(this.uid, { kullaniciAdi: this.ad, durum, katilma: this.m.saat() })
    o.kopuklar.delete(this.uid)
    o.kapanis = null
    if (this.resim) o.resimler.set(this.uid, this.resim)
    else o.resimler.delete(this.uid)
    this.kod = odaKodu
    this.durum = durum
    this.m.davetler.get(this.uid)?.delete(odaKodu)
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  resmimiBildir(resim: string | null): void {
    this.resim = resim
    const o = this.kod ? this.m.odalar.get(this.kod) : undefined
    if (!o?.izinli.has(this.uid) || !this.kod) return
    if (resim) o.resimler.set(this.uid, resim)
    else o.resimler.delete(this.uid)
    this.m.bildir(this.kod)
  }

  async jetonYaz(odaKodu: string, jeton: OdaJetonu): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o?.izinli.has(this.uid)) return basarisiz('yetki', 'Odada değilsin.')
    this.m.jetonlar.set(`${odaKodu}/${this.uid}`, jeton)
    return tamamBos()
  }

  async durumGuncelle(d: OdaDurumu): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const u = this.kod ? this.m.odalar.get(this.kod)?.uyeler.get(this.uid) : undefined
    if (!this.kod || !u) return basarisiz('bulunamadi', 'Odada değilsin.')
    u.durum = this.durum = d
    this.m.bildir(this.kod)
    return tamamBos()
  }

  odayiDinle(odaKodu: string, fn: (o: OdaGorunumu | null, neden?: OdadanCikarilma) => void): () => void {
    const yay = () => {
      if (this.m.kopukMu(this.uid)) return
      const g = this.m.gorunum(odaKodu)
      if (g?.atilanlar.includes(this.uid)) {
        if (this.kod === odaKodu) this.kod = null
        fn(null, new OdadanCikarilma())
        return
      }
      // Sahip devri: sahip bağlı değilse en eski bağlı üye devralır (RTDB adapter'ıyla aynı karar).
      if (g && this.bagli && sahipDevralmaliMi(g, this.uid)) {
        const o = this.m.odalar.get(odaKodu)!
        o.sahip = this.uid
        this.m.sahipOda.set(this.uid, odaKodu)
        fn(this.m.gorunum(odaKodu))
        return
      }
      fn(g)
    }
    const iptal = this.m.dinle(odaKodu, yay)
    yay()
    return iptal
  }

  async odaOku(odaKodu: string): Promise<Sonuc<OdaGorunumu | null>> {
    if (this.m.cevrimdisi) return basarisiz('cevrimdisi', 'Bağlantı yok.')
    const o = this.m.odalar.get(odaKodu)
    if (o?.atilanlar.has(this.uid)) return { tamam: false, hata: new OdadanCikarilma() }
    return tamam(o?.izinli.has(this.uid) ? this.m.gorunum(odaKodu) : null)
  }

  async sahipligiDevret(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o || o.sahip !== this.uid || uid === this.uid || !o.uyeler.has(this.uid) || !o.uyeler.has(uid)) {
      return basarisiz('yetki', 'Devredilemedi: arkadaşının bağlantısı kopmuş olabilir.')
    }
    o.sahip = uid
    this.m.sahipOda.delete(this.uid)
    this.m.sahipOda.set(uid, odaKodu)
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  async sayacIstegiYap(odaKodu: string, istek: SayacIstegi): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o) return basarisiz('bulunamadi', 'Oda bulunamadı.')
    if (o.sahip !== this.uid || !o.uyeler.has(this.uid)) return basarisiz('yetki', 'Sayacı yalnız oda sahibi değiştirir.')
    const g = sayacGecisi(o.sayac, istek, this.m.saat())
    if (!g.tamam) return g
    const { yeniTur, ...alanlar } = g.deger
    const simdi = this.m.saat()
    o.sayac = { ...alanlar, baslangic: simdi, turBaslangic: yeniTur ? simdi : (o.sayac?.turBaslangic ?? simdi) }
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  async sureOner(odaKodu: string, surum: number, toplamSn: number): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o || o.sahip === this.uid || !o.uyeler.has(this.uid)) {
      return basarisiz('yetki', 'Yalnız odadaki katılımcılar süre önerebilir.')
    }
    const zaman = this.m.saat()
    const sonuc = sayacSuresiniDegistir(o.sayac, surum, toplamSn, zaman)
    if (!sonuc.tamam) return sonuc
    o.oneriler.set(this.uid, { uid: this.uid, toplamSn, surum, zaman, kimlik: sureOnerisiKimligiUret() })
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  sureOnerileriniDinle(odaKodu: string, fn: (oneriler: SureOnerisi[]) => void): () => void {
    const yay = () => {
      const o = this.m.odalar.get(odaKodu)
      fn(o?.sahip === this.uid && o.uyeler.has(this.uid) ? [...o.oneriler.values()] : [])
    }
    const birak = this.m.dinle(odaKodu, yay)
    yay()
    return birak
  }

  async sureOnerisiniYanitla(odaKodu: string, oneri: SureOnerisi, kabul: boolean): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o || o.sahip !== this.uid || !o.uyeler.has(this.uid)) {
      return basarisiz('yetki', 'Öneriyi yalnız sayacı yöneten kişi yanıtlayabilir.')
    }
    const guncel = o.oneriler.get(oneri.uid)
    if (!guncel || oneri.kimlik !== guncel.kimlik) {
      return kabul ? basarisiz('cakisma', 'Bu öneri değişti.') : tamamBos()
    }
    if (kabul) {
      const simdi = this.m.saat()
      if (!sureOnerisiGuncelMi(guncel, o.sayac, simdi) || !o.izinli.has(guncel.uid) || guncel.uid === this.uid) {
        return basarisiz('cakisma', 'Bu öneri artık geçerli değil.')
      }
      const g = sayacSuresiniDegistir(o.sayac, guncel.surum, guncel.toplamSn, simdi)
      if (!g.tamam) return g
      o.sayac = g.deger
    }
    o.oneriler.delete(oneri.uid)
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  async uyeCikar(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const o = this.m.odalar.get(odaKodu)
    if (!o || o.sahip !== this.uid || !o.uyeler.has(this.uid) || uid === this.uid) {
      return basarisiz('yetki', 'Katılımcıları yalnız oda sahibi çıkarabilir.')
    }
    if (!o.izinli.has(uid) || (!o.uyeler.has(uid) && !o.kopuklar.has(uid))) {
      return basarisiz('bulunamadi', 'Bu katılımcı artık odada değil.')
    }
    o.atilanlar.add(uid)
    o.izinli.delete(uid)
    o.uyeler.delete(uid)
    o.kopuklar.delete(uid)
    o.resimler.delete(uid)
    o.oneriler.delete(uid)
    this.m.jetonlar.delete(`${odaKodu}/${uid}`)
    this.m.davetler.get(uid)?.delete(odaKodu)
    this.m.bildir(odaKodu)
    return tamamBos()
  }

  async ayril(): Promise<Sonuc<void>> {
    const kod = this.kod
    if (!kod) return tamamBos()
    this.kod = null
    return this.birak(kod)
  }

  async birak(kod: string): Promise<Sonuc<void>> {
    const o = this.m.odalar.get(kod)
    if (!o || o.atilanlar.has(this.uid)) return tamamBos()
    o.uyeler.delete(this.uid)
    o.kopuklar.delete(this.uid)
    this.m.jetonlar.delete(`${kod}/${this.uid}`)
    const bekleyen = new Set([...o.izinli].filter((u) => this.m.davetler.get(u)?.has(kod)))
    const g = this.m.gorunum(kod)!
    const sil = sonCikanSilerMi(g, this.uid, bekleyen, this.m.saat())
    if (!sil && o.uyeler.size === 0) o.kapanis = kapanisAni(g, this.uid, bekleyen, this.m.saat())
    o.izinli.delete(this.uid)
    if (this.m.sahipOda.get(this.uid) === kod) this.m.sahipOda.delete(this.uid)
    // Son çıkan siler (kopuk üye yoksa); sahip çıktıysa en eski üye devralır (dinleyici).
    if (sil) this.m.odayiSil(kod)
    else {
      if (o.uyeler.size === 0) {
        for (const u of bekleyen) {
          o.izinli.delete(u)
          this.m.davetler.get(u)?.delete(kod)
        }
      }
      this.m.bildir(kod)
    }
    return tamamBos()
  }

  async kopuklariCikar(odaKodu: string, uidler: readonly string[]): Promise<Sonuc<string[]>> {
    const k = this.kapi()
    if (k) return k as Sonuc<string[]>
    const o = this.m.odalar.get(odaKodu)
    const g = this.m.gorunum(odaKodu)
    if (!o || !g || !o.uyeler.has(this.uid)) return basarisiz('yetki', 'Odada değilsin.')
    const simdi = this.m.saat()
    const cikan = uidler.filter((u) => {
      const son = kopukSonAni(g, u)
      return son !== null && son < simdi
    })
    for (const u of cikan) {
      o.izinli.delete(u)
      o.kopuklar.delete(u)
      o.resimler.delete(u)
      this.m.jetonlar.delete(`${odaKodu}/${u}`)
    }
    if (cikan.length) this.m.bildir(odaKodu)
    return tamam(cikan)
  }

  async kapanisTemizle(odaKodu: string): Promise<Sonuc<void>> {
    if (this.m.cevrimdisi) return basarisiz('cevrimdisi', 'Bağlantı yok.')
    const o = this.m.odalar.get(odaKodu)
    if (o && o.kapanis !== null && o.kapanis < this.m.saat() && o.uyeler.size === 0) this.m.odayiSil(odaKodu)
    return tamamBos()
  }

  async bayatTemizle(): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const kod = this.m.sahipOda.get(this.uid)
    if (!kod) return tamamBos()
    const o = this.m.odalar.get(kod)
    if (!o) this.m.sahipOda.delete(this.uid)
    else if (odaBayatMi(o.olusturma, this.m.saat())) this.m.odayiSil(kod)
    return tamamBos()
  }

  async hesapVerisiniSil(): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    await this.ayril()
    const kod = this.m.sahipOda.get(this.uid)
    if (kod) this.m.odayiSil(kod)
    this.m.sahipOda.delete(this.uid)
    this.m.davetler.delete(this.uid)
    // Gönderdiği davetler başkalarının gelen kutusundan da silinir.
    for (const liste of this.m.davetler.values()) {
      for (const [kod, d] of [...liste]) if (d.gonderen === this.uid) liste.delete(kod)
    }
    // Başkalarının odalarındaki `izinli` kaydı burada bilinmez (gerçek adapter'da da öyle):
    // oda ömrüyle (en çok 12 saat) ya da son çıkanın silmesiyle gider.
    return tamamBos()
  }
}
