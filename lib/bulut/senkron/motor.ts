import type { BelgeYazimi, BelgeZarfi, BulutDepo } from '../arayuzler/depo'
import type { BulutHatasi } from '../hata'
import { icerigiGocEt } from '../sozlesme/goc'
import { defterKaydi, giderAnahtarlar, type Gider } from '../sozlesme/kayit-defteri'
import { BELGE_EN_COK, BELGE_UYARI, baytBoyu, belgeKimligi } from '../sozlesme/yollar'
import { parcalara, parcalardan, type Parca } from './bolme'
import { bosDurum, gunAnahtari, type DurumDeposu, type KaliciDurum } from './durum'
import { karma } from './karma'

/**
 * Senkron motoru: yerel → bulut yansıtma ve birleştiren bulut → yerel geri yükleme
 * (plan §5). Saf mantık; zamanlayıcı, React ve Firebase bilmez. Bağımlılıklar
 * (bulut deposu, yerel erişim, durum deposu, saat) dışarıdan verilir; testler
 * bellek adapter'ıyla koşar.
 *
 * İlkeler:
 *  - Yerel depo tek doğru kaynak; motor yerel yazmayı asla beklemez/bozmaz.
 *  - İzin (giriş + geçerli rıza) her işlemin başında yeniden sorulur; yoksa
 *    buluta tek çağrı bile yapılmaz.
 *  - Değişmeyen belge gönderilmez (karma); günlük yazma tavanı aşılmaz;
 *    kota hatası o gün otomatik gönderimi durdurur.
 *  - Çakışma (plan §5.2): yalnız eklenen listeler birleşir; öbürlerinde
 *    "yeni olan kazanır" (bu cihazdaki değişim zamanı ↔ buluttaki güncelleme).
 *    Bulut daha yeniyse üzerine yazılmaz; yönetici bir sonraki açılışta
 *    `geriYukle` ile kendiliğinden birleştirir; veri hiçbir yönde sessizce silinmez.
 */

/** Günlük belge yazma tavanı (plan §5.3, kullanıcı başına ≈ 30). */
export const GUNLUK_TAVAN = 30
/** İlk yedeğin günü: bütün anahtarlar + yıllar bir kerede gider. */
export const ILK_YEDEK_TAVANI = 120

export interface YerelErisim {
  /** Ham JSON dizgisi; yoksa `null`. */
  oku(yerelAnahtar: string): string | null
  /** Ham yazım; depo kancasını tetiklemez (döngü olmasın). */
  yaz(yerelAnahtar: string, ham: string): void
}

export type GonderimTuru =
  | 'tamam'
  | 'degisiklikYok'
  | 'izinYok'
  | 'mesgul'
  | 'geriYuklemeBekliyor'
  | 'tavan'
  | 'kota'
  | 'cevrimdisi'
  | 'cakisma'
  | 'hata'

export type GonderimSonucu = { tur: GonderimTuru; yazilan: number; bekleyen: number; mesaj?: string }

export type GeriYuklemeSonucu =
  | { tur: 'tamam'; anahtarSayisi: number; elenenYanlisSoru: number }
  | { tur: 'bos' | 'izinYok' | 'mesgul' }
  | { tur: 'hata'; kod: string; mesaj: string }

/**
 * Birleşmiş değerleri yerel depoya yazan işlev (üretimde `yedegiUygula`
 * yolundan, önce otomatik yerel yedekle; `yerel-uygula.ts`).
 */
export type GeriYuklemeUygulayici = (degerler: Record<string, unknown>) => Promise<{ elenenYanlisSoru: number }>

export interface MotorBagimliliklari {
  uid: string
  depo: BulutDepo
  yerel: YerelErisim
  durumDeposu: DurumDeposu
  /** Giriş var mı, aynı hesap mı, rıza geçerli mi: her işlemde sorulur. */
  izinVar: () => boolean
  saat?: () => number
  gunlukTavan?: number
  ilkYedekTavani?: number
  /** Kişisel veri içermeyen uyarı günlüğü (belge adı ve boyu). */
  uyar?: (mesaj: string) => void
}

type Aday = {
  anahtar: string
  yerelAnahtar: string
  kayit: Gider
  yil?: number
  veri: unknown
  icerik: string
  /** Yerel parçanın karması (eşitlendi mi ölçütü). */
  karma: string
}

type HazirYazim = { aday: Aday; yazim: BelgeYazimi }

export class SenkronMotoru {
  private calisiyor = false
  private readonly saat: () => number
  private readonly gunlukTavan: number
  private readonly ilkYedekTavani: number
  private readonly yerelAnahtardanAda: Map<string, string>

  constructor(private readonly b: MotorBagimliliklari) {
    this.saat = b.saat ?? (() => Date.now())
    this.gunlukTavan = b.gunlukTavan ?? GUNLUK_TAVAN
    this.ilkYedekTavani = b.ilkYedekTavani ?? ILK_YEDEK_TAVANI
    this.yerelAnahtardanAda = new Map(giderAnahtarlar().map((g) => [g.yerelAnahtar, g.anahtar]))
  }

  /** Kalıcı durum (yoksa ya da başka hesabınsa sıfırdan). Gün değiştiyse sayaç sıfırlanır. */
  durum(): KaliciDurum {
    const bugun = gunAnahtari(this.saat())
    const kayitli = this.b.durumDeposu.oku()
    const d = kayitli && kayitli.uid === this.b.uid ? kayitli : bosDurum(this.b.uid, bugun)
    if (d.gun !== bugun) {
      d.gun = bugun
      d.yazilan = 0
    }
    return d
  }

  private kaydet(d: KaliciDurum): void {
    this.b.durumDeposu.yaz(d)
  }

  /** `lib/depo.ts` `yaz()` kancasından: yerel anahtar değişti. Ağ yok, yalnız zaman damgası. */
  degisti(yerelAnahtar: string): boolean {
    const anahtar = this.yerelAnahtardanAda.get(yerelAnahtar)
    if (!anahtar) return false
    const d = this.durum()
    d.degisim[anahtar] = this.saat()
    this.kaydet(d)
    return true
  }

  /**
   * Kirli belgeleri gönderir. Bulutta yedek varken ilk eşleşme yapılmamışsa
   * göndermez (`geriYuklemeBekliyor`): önce `geriYukle` ile birleştirilir.
   */
  async gonder(): Promise<GonderimSonucu> {
    if (!this.b.izinVar()) return { tur: 'izinYok', yazilan: 0, bekleyen: 0 }
    if (this.calisiyor) return { tur: 'mesgul', yazilan: 0, bekleyen: 0 }
    this.calisiyor = true
    try {
      return await this.gonderIc()
    } finally {
      this.calisiyor = false
    }
  }

  private async gonderIc(): Promise<GonderimSonucu> {
    const d = this.durum()
    const bugun = d.gun
    if (d.kotaGunu === bugun) return { tur: 'kota', yazilan: 0, bekleyen: 0 }

    if (!d.ilkEslesme) {
      const liste = await this.b.depo.listele()
      if (!liste.tamam) return this.hatayiIsle(d, liste.hata)
      if (liste.deger.length > 0) {
        this.kaydet(d)
        return { tur: 'geriYuklemeBekliyor', yazilan: 0, bekleyen: 0 }
      }
      d.ilkEslesme = true
      d.ilkYedekGunu = bugun
      this.kaydet(d)
    }

    const adaylar = this.adaylar(d)
    if (adaylar.length === 0) {
      d.sonSenkron = this.saat()
      this.kaydet(d)
      return { tur: 'degisiklikYok', yazilan: 0, bekleyen: 0 }
    }

    const tavan = d.ilkYedekGunu === bugun ? Math.max(this.ilkYedekTavani, this.gunlukTavan) : this.gunlukTavan
    const kalan = tavan - d.yazilan
    if (kalan <= 0) {
      this.kaydet(d)
      return { tur: 'tavan', yazilan: 0, bekleyen: adaylar.length }
    }
    const secilen = adaylar.slice(0, kalan)
    const bekleyen = adaylar.length - secilen.length

    const hazir: HazirYazim[] = []
    for (const aday of secilen) {
      const h = await this.yazimHazirla(d, aday, null)
      if (h === 'atla') continue
      if ('hata' in h) return this.hatayiIsle(d, h.hata)
      hazir.push(h)
    }

    let sonuc = await this.yaz(d, hazir)
    if (sonuc === 'cakisma') {
      // Çakışan belgeleri yeniden oku, çöz, bir kez daha dene (plan §5.2).
      const cozulen: HazirYazim[] = []
      for (const { aday } of hazir) {
        const bulut = await this.b.depo.oku(aday.anahtar, aday.yil)
        if (!bulut.tamam) return this.hatayiIsle(d, bulut.hata)
        const h = await this.yazimHazirla(d, aday, bulut.deger ?? 'yok')
        if (h === 'atla') continue
        if ('hata' in h) return this.hatayiIsle(d, h.hata)
        cozulen.push(h)
      }
      sonuc = await this.yaz(d, cozulen)
      if (sonuc === 'cakisma') {
        this.kaydet(d)
        return { tur: 'cakisma', yazilan: 0, bekleyen: adaylar.length }
      }
      hazir.splice(0, hazir.length, ...cozulen)
    }
    if (typeof sonuc === 'object') return this.hatayiIsle(d, sonuc.hata)

    d.sonSenkron = this.saat()
    this.kaydet(d)
    return { tur: bekleyen > 0 ? 'tavan' : 'tamam', yazilan: hazir.length, bekleyen }
  }

  /** Toplu yazma; başarıda durumu günceller. */
  private async yaz(d: KaliciDurum, hazir: HazirYazim[]): Promise<'tamam' | 'cakisma' | { hata: BulutHatasi }> {
    if (hazir.length === 0) return 'tamam'
    const r = await this.b.depo.yazToplu(hazir.map((h) => h.yazim))
    if (!r.tamam) return r.hata.kod === 'cakisma' ? 'cakisma' : { hata: r.hata }
    for (const { aday, yazim } of hazir) {
      const id = belgeKimligi(aday.anahtar, aday.yil)
      d.belgeler[id] = { surum: yazim.zarf.surum, karma: aday.karma }
      delete d.bulutYeni[id]
      d.buyukBelgeler = d.buyukBelgeler.filter((b) => b !== id)
    }
    d.yazilan += hazir.length
    return 'tamam'
  }

  /**
   * Bir adayı yazıma çevirir. `bulut`: `null` = henüz okunmadı (bilinen
   * sürümle dene), `'yok'` = okundu ve belge yok, zarf = okunan belge.
   * Yalnız eklenen listeler her zaman önce okunur ve birleştirilir.
   */
  private async yazimHazirla(
    d: KaliciDurum,
    aday: Aday,
    bulut: BelgeZarfi | 'yok' | null,
  ): Promise<HazirYazim | 'atla' | { hata: BulutHatasi }> {
    const id = belgeKimligi(aday.anahtar, aday.yil)
    let icerik = aday.icerik
    let beklenen: number | null = d.belgeler[id]?.surum ?? null

    if (aday.kayit.yuklemedeBirlestir && bulut === null) {
      const r = await this.b.depo.oku(aday.anahtar, aday.yil)
      if (!r.tamam) return { hata: r.hata }
      bulut = r.deger ?? 'yok'
    }

    if (bulut === 'yok') {
      beklenen = null
    } else if (bulut) {
      beklenen = bulut.surum
      const bulutVeri = this.coz(bulut)
      if ('hata' in bulutVeri) return bulutVeri
      if (aday.kayit.yuklemedeBirlestir) {
        // Ağ okunurken yeni bir seans/tur kaydedilmiş olabilir. Eski adayla
        // birleştirmek o kaydı yerelden de silerdi; yeniden denemede de günceli oku.
        const parcalar = this.yerelParcalar(aday.kayit, aday.yerelAnahtar)
        if (!parcalar) return 'atla'
        const parca = parcalar.find((p) => p.yil === aday.yil)
        const yerelVeri = parca ? parca.veri : []
        const birlesik = aday.kayit.yuklemedeBirlestir(yerelVeri, bulutVeri.veri)
        icerik = JSON.stringify(birlesik)
        if (icerik !== JSON.stringify(yerelVeri)) {
          // Öbür cihazın kayıtları bu cihaza da yazılır (yalnız ekleme; silme yok).
          this.yerelParcayiGuncelle(aday, birlesik)
        }
        aday.veri = birlesik
        aday.icerik = icerik
        aday.karma = karma(icerik)
      } else if (karma(bulut.icerik) !== aday.karma) {
        const yerelZaman = d.degisim[aday.anahtar] ?? 0
        if (yerelZaman < bulut.guncelleme) {
          // Bulut daha yeni: üzerine yazma. Bu cihazda yeni bir değişiklik
          // olana kadar bekler (karma eşitlendi sayılır); yönetici açılışta
          // buluttakini birleştirir.
          d.belgeler[id] = { surum: bulut.surum, karma: aday.karma }
          d.bulutYeni[id] = bulut.guncelleme
          return 'atla'
        }
      }
      if (icerik === bulut.icerik) {
        d.belgeler[id] = { surum: bulut.surum, karma: aday.karma }
        delete d.bulutYeni[id]
        return 'atla'
      }
    }

    const boyut = baytBoyu(icerik)
    if (boyut > BELGE_EN_COK) {
      // Parçalamak yerine anlamlı uyarı: bu belge gönderilmez, yerelde durur.
      if (!d.buyukBelgeler.includes(id)) d.buyukBelgeler.push(id)
      this.b.uyar?.(`Yedek belgesi sınırı aştı, gönderilmedi: ${id} (${boyut} bayt)`)
      return 'atla'
    }
    if (boyut > BELGE_UYARI) this.b.uyar?.(`Yedek belgesi sınıra yaklaşıyor: ${id} (${boyut} bayt)`)

    return {
      aday,
      yazim: {
        zarf: {
          anahtar: aday.anahtar,
          ...(aday.yil === undefined ? {} : { yil: aday.yil }),
          semaSurumu: aday.kayit.semaSurumu,
          surum: (beklenen ?? 0) + 1,
          icerik,
          boyut,
        },
        beklenenSurum: beklenen,
      },
    }
  }

  /** Bulut belgesini çözer ve göç zincirinden geçirir. */
  private coz(z: BelgeZarfi): { veri: unknown } | { hata: BulutHatasi } {
    let ham: unknown
    try {
      ham = JSON.parse(z.icerik)
    } catch {
      ham = null
    }
    const g = icerigiGocEt(z.anahtar, z.semaSurumu, ham)
    return g.tamam ? { veri: g.deger } : { hata: g.hata }
  }

  /** Eşitlenmemiş belgeler: her gidecek anahtarın her parçası için karma karşılaştırması. */
  private adaylar(d: KaliciDurum): Aday[] {
    const sonuc: Aday[] = []
    for (const g of giderAnahtarlar()) {
      const parcalar = this.yerelParcalar(g.kayit, g.yerelAnahtar)
      if (!parcalar) continue
      const gorulen = new Set<string>()
      const ekle = (p: Parca) => {
        const icerik = JSON.stringify(p.veri)
        const k = karma(icerik)
        const id = belgeKimligi(g.anahtar, p.yil)
        gorulen.add(id)
        if (d.belgeler[id]?.karma === k) return
        sonuc.push({ anahtar: g.anahtar, yerelAnahtar: g.yerelAnahtar, kayit: g.kayit, yil: p.yil, veri: p.veri, icerik, karma: k })
      }
      parcalar.forEach(ekle)
      if (g.kayit.tarih) {
        // Bu cihazda bütün kayıtları silinen yıl: bulutta boş liste olarak güncellenir.
        const onEk = `${g.anahtar}-`
        for (const id of Object.keys(d.belgeler)) {
          if (!id.startsWith(onEk) || gorulen.has(id)) continue
          const yil = Number(id.slice(onEk.length))
          if (Number.isInteger(yil)) ekle({ yil, veri: [] })
        }
      }
    }
    return sonuc
  }

  /** Yerel değerin parçaları; anahtar hiç yazılmamışsa ya da bozuksa `null` (gönderilmez). */
  private yerelParcalar(kayit: Gider, yerelAnahtar: string): Parca[] | null {
    const ham = this.b.yerel.oku(yerelAnahtar)
    if (ham === null) return null
    let veri: unknown
    try {
      veri = JSON.parse(ham)
    } catch {
      return null
    }
    return parcalara(kayit, veri)
  }

  private yerelParcayiGuncelle(aday: Aday, yeni: unknown): void {
    const parcalar = this.yerelParcalar(aday.kayit, aday.yerelAnahtar) ?? []
    let deger: unknown
    if (!aday.kayit.tarih) {
      deger = yeni
    } else {
      const digerleri = parcalar.filter((p) => p.yil !== aday.yil)
      deger = parcalardan(aday.kayit, [...digerleri, { yil: aday.yil, veri: yeni }])
    }
    this.b.yerel.yaz(aday.yerelAnahtar, JSON.stringify(deger))
  }

  private hatayiIsle(d: KaliciDurum, hata: BulutHatasi): GonderimSonucu {
    if (hata.kod === 'kota') d.kotaGunu = d.gun
    this.kaydet(d)
    const tur: GonderimTuru = hata.kod === 'kota' ? 'kota' : hata.kod === 'cevrimdisi' ? 'cevrimdisi' : 'hata'
    return { tur, yazilan: 0, bekleyen: 0, mesaj: hata.message }
  }

  /**
   * Buluttan geri yükleme (yönetici kendiliğinden çağırır; plan §5.3). Bütün belgeler
   * okunur, göç edilir, yerel veriyle **birleştirilir** (kayıp yok) ve
   * `uygula` ile yazılır. Sonra birleşmiş hâl bir sonraki gönderimde buluta
   * da çıkar (bu cihazdaki fazlalık bulutta da olsun).
   */
  async geriYukle(uygula: GeriYuklemeUygulayici): Promise<GeriYuklemeSonucu> {
    if (!this.b.izinVar()) return { tur: 'izinYok' }
    if (this.calisiyor) return { tur: 'mesgul' }
    this.calisiyor = true
    try {
      const d = this.durum()
      const r = await this.b.depo.tumunuOku()
      if (!r.tamam) {
        this.hatayiIsle(d, r.hata)
        return { tur: 'hata', kod: r.hata.kod, mesaj: r.hata.message }
      }
      if (r.deger.length === 0) {
        d.ilkEslesme = true
        this.kaydet(d)
        return { tur: 'bos' }
      }
      const gruplar = new Map<string, { kayit: Gider; parcalar: Parca[] }>()
      for (const z of r.deger) {
        const kayit = defterKaydi(z.anahtar)
        if (!kayit) continue
        const c = this.coz(z)
        if ('hata' in c) return { tur: 'hata', kod: c.hata.kod, mesaj: c.hata.message }
        const g = gruplar.get(z.anahtar) ?? { kayit, parcalar: [] }
        g.parcalar.push({ yil: z.yil, veri: c.veri })
        gruplar.set(z.anahtar, g)
      }
      const degerler: Record<string, unknown> = {}
      for (const ga of giderAnahtarlar()) {
        const g = gruplar.get(ga.anahtar)
        if (!g) continue
        const bulut = parcalardan(g.kayit, g.parcalar)
        let yerel: unknown = null
        const ham = this.b.yerel.oku(ga.yerelAnahtar)
        if (ham !== null) {
          try {
            yerel = JSON.parse(ham)
          } catch {
            yerel = null
          }
        }
        degerler[ga.anahtar] = yerel === null ? bulut : g.kayit.geriYuklemedeBirlestir(yerel, bulut)
      }
      const { elenenYanlisSoru } = await uygula(degerler)

      const simdi = this.saat()
      for (const z of r.deger) {
        d.belgeler[belgeKimligi(z.anahtar, z.yil)] = { surum: z.surum, karma: karma(z.icerik) }
      }
      for (const anahtar of Object.keys(degerler)) d.degisim[anahtar] = simdi
      d.bulutYeni = {}
      d.ilkEslesme = true
      this.kaydet(d)
      return { tur: 'tamam', anahtarSayisi: Object.keys(degerler).length, elenenYanlisSoru }
    } finally {
      this.calisiyor = false
    }
  }
}
