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
import { basarisiz, type Sonuc } from '../hata'
import { ARKADAS_EN_COK, type SikayetSebebi } from '../sozlesme/arkadas-yollar'

/** Okuma önbelleği süresi: Spark 50 bin okuma/gün sınırı için (plan §3, §11). */
export const ONBELLEK_SURESI = 5 * 60_000

type Girdi<T> = { deger: T; zaman: number }

/**
 * `ArkadasServisi` sarmalayıcısı: arkadaş listesi ve sıralama okumalarını
 * kısa süre bellekte tutar (ekran açılıp kapanınca ya da metrik değişince
 * yeniden okuma olmasın). Arkadaş kümesini değiştiren her işlem önbelleği
 * boşaltır; "Yenile" `zorla` ile atlar. Yalnız bellekte, diske yazılmaz.
 */
export class ArkadasOnbellegi implements ArkadasServisi {
  private liste: Girdi<ArkadasKaydi[]> | null = null
  private sira = new Map<string, Girdi<HaftalikOzet[]>>()
  /** `null`: kart yok (yeniden sorulmasın). */
  private kartlar = new Map<string, Girdi<ProfilKarti | null>>()

  constructor(
    private readonly ic: ArkadasServisi,
    private readonly simdi: () => number = () => Date.now(),
    private readonly sure: number = ONBELLEK_SURESI,
  ) {}

  /** Canlı dinleyiciden gelen liste: sınır denetimi ve ekranlar ek okuma yapmasın. */
  listeyiYaz(l: ArkadasKaydi[]): void {
    this.liste = { deger: l, zaman: this.simdi() }
  }

  /** Tüm okuma önbelleğini boşaltır. */
  temizle(): void {
    this.liste = null
    this.sira.clear()
  }

  private taze<T>(g: Girdi<T> | null | undefined): g is Girdi<T> {
    return Boolean(g) && this.simdi() - (g as Girdi<T>).zaman < this.sure
  }

  private async sonra<T>(is: Promise<Sonuc<T>>): Promise<Sonuc<T>> {
    const s = await is
    if (s.tamam) this.temizle()
    return s
  }

  profilOku(): Promise<Sonuc<Profil | null>> {
    return this.ic.profilOku()
  }
  kullaniciAdiKoy(ad: string, zorunluDegisim?: boolean): Promise<Sonuc<Profil>> {
    // Ad değişince önbellekteki özetlerdeki ad eskir.
    return this.sonra(this.ic.kullaniciAdiKoy(ad, zorunluDegisim))
  }
  kodum(): Promise<Sonuc<string>> {
    return this.ic.kodum()
  }
  kodKarti(kod: string): Promise<Sonuc<KodKarti>> {
    return this.ic.kodKarti(kod)
  }
  /** Rules sayamaz; arkadaş sınırı burada (önbellekli liste, ek okuma yok). */
  private async sinirAsildiMi(): Promise<boolean> {
    const l = await this.arkadaslar()
    return l.tamam && l.deger.length >= ARKADAS_EN_COK
  }
  async kodlaIstekGonder(kod: string): Promise<Sonuc<void>> {
    if (await this.sinirAsildiMi()) return basarisiz('gecersiz', `En çok ${ARKADAS_EN_COK} arkadaş ekleyebilirsin.`)
    return this.ic.kodlaIstekGonder(kod)
  }
  gelenIstekler(): Promise<Sonuc<GelenIstek[]>> {
    return this.ic.gelenIstekler()
  }
  async istegiYanitla(uid: string, kabul: boolean): Promise<Sonuc<void>> {
    if (kabul && (await this.sinirAsildiMi())) return basarisiz('gecersiz', `En çok ${ARKADAS_EN_COK} arkadaş ekleyebilirsin.`)
    return this.sonra(this.ic.istegiYanitla(uid, kabul))
  }
  async arkadaslar(zorla = false): Promise<Sonuc<ArkadasKaydi[]>> {
    if (!zorla && this.taze(this.liste)) return { tamam: true, deger: this.liste.deger }
    const s = await this.ic.arkadaslar()
    if (s.tamam) this.liste = { deger: s.deger, zaman: this.simdi() }
    return s
  }
  arkadasiCikar(uid: string): Promise<Sonuc<void>> {
    return this.sonra(this.ic.arkadasiCikar(uid))
  }
  engelle(uid: string, ad: string): Promise<Sonuc<void>> {
    return this.sonra(this.ic.engelle(uid, ad))
  }
  engeliKaldir(uid: string): Promise<Sonuc<void>> {
    return this.ic.engeliKaldir(uid)
  }
  engellenenler(): Promise<Sonuc<EngelKaydi[]>> {
    return this.ic.engellenenler()
  }
  sikayetEt(uid: string, sebep: SikayetSebebi): Promise<Sonuc<void>> {
    return this.ic.sikayetEt(uid, sebep)
  }
  async ozetYaz(o: OzetGirdisi): Promise<Sonuc<void>> {
    const s = await this.ic.ozetYaz(o)
    // Kendi satırım eskimesin: Sayfam'daki toplamla sıralamadaki aynı olmalı.
    // Yayın zaten en çok 5 dakikada bir (`yayinci.ts`), ek okuma küçük.
    if (s.tamam) this.sira.clear()
    return s
  }
  async siralamaOku(haftaKodu: string, uidler: string[], zorla = false): Promise<Sonuc<HaftalikOzet[]>> {
    const anahtar = `${haftaKodu}|${[...uidler].sort().join(',')}`
    const var_ = this.sira.get(anahtar)
    if (!zorla && this.taze(var_)) return { tamam: true, deger: var_.deger }
    const s = await this.ic.siralamaOku(haftaKodu, uidler)
    if (s.tamam) this.sira.set(anahtar, { deger: s.deger, zaman: this.simdi() })
    return s
  }
  /** Yalnız bilinmeyen ya da eskimiş kartlar okunur. */
  async kartlariOku(uidler: string[], zorla = false): Promise<Sonuc<Map<string, ProfilKarti>>> {
    const eksik = uidler.filter((u) => zorla || !this.taze(this.kartlar.get(u)))
    if (eksik.length > 0) {
      const s = await this.ic.kartlariOku(eksik)
      if (!s.tamam) return s
      for (const u of eksik) this.kartlar.set(u, { deger: s.deger.get(u) ?? null, zaman: this.simdi() })
    }
    const sonuc = new Map<string, ProfilKarti>()
    for (const u of uidler) {
      const k = this.kartlar.get(u)?.deger
      if (k) sonuc.set(u, k)
    }
    return { tamam: true, deger: sonuc }
  }
  calismamiGizle(uid: string, gizli: boolean): Promise<Sonuc<void>> {
    return this.sonra(this.ic.calismamiGizle(uid, gizli))
  }
  async hesapVerisiniSil(): Promise<Sonuc<void>> {
    const s = await this.ic.hesapVerisiniSil()
    this.temizle()
    this.kartlar.clear()
    return s
  }
}
