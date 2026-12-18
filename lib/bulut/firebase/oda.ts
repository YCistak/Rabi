import {
  child,
  get,
  goOffline,
  goOnline,
  onDisconnect,
  onValue,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
  update,
} from 'firebase/database'
import {
  Timestamp,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp as fsSunucuZamani,
  setDoc,
  where,
} from 'firebase/firestore'
import { OdadanCikarilma, type OdaDavetiKaydi, type OdaDurumu, type OdaGorunumu, type OdaServisi, type SayacIstegi, type SureOnerisi } from '../arayuzler/oda'
import { BulutHatasi, basarisiz, tamam, tamamBos, type Sonuc } from '../hata'
import { bosSlot, izinliOku, odaGorunumuOku, sayacOku, sayacYaz, sureOnerisiOku, sureOnerileriniOku, uyeYaz } from '../oda/dto'
import type { OdaJetonu } from '../oda/anlik'
import { kapanisGorevleri } from '../oda/kapanis-gorevi'
import { kapanisAni, kopukSonAni, odaBayatMi, odaKoduUret, sahipDevralmaliMi, sayacGecisi, sonCikanSilerMi } from '../oda/mantik'
import { sayacSuresiniDegistir, sureOnerisiGuncelMi, sureOnerisiKimligiUret } from '../oda/sure-onerisi'
import { ODALAR_YOLU, ODA_ATILAN, ODA_JETONLARI_YOLU, ODA_SURE_KABULLERI_YOLU, ODA_SURE_ONERILERI_YOLU, ODA_DAVETLERI_KOLEKSIYONU, ODA_DAVET_LISTE, ODA_KAPANIS, ODA_KOPUK, ODA_RESIM, SAHIP_ODA_YOLU } from '../sozlesme/oda-yollar'
import { firestoreAl } from './baslat'
import { firebaseHatasiniEsle } from './hata-esle'
import { veritabaniAl } from './veritabani'

/**
 * `OdaServisi`nin Realtime Database (oda, presence, sayaç) + Firestore (davet)
 * uygulaması. Yollar ve alan adları `sozlesme/oda-yollar.ts`, `database.rules.json`
 * ve `firestore.rules`ta tanımlı. Firebase tipleri bu dosyadan dışarı çıkmaz.
 *
 * RTDB çevrimdışıyken yazma/okuma bekler (hata vermez): her işlem zaman
 * aşımıyla sarılır ve `cevrimdisi` döner.
 */

const ISLEM_ZAMAN_ASIMI_MS = 12_000
/** Ölü soketi anlamak için; aşılırsa bağlantı baştan kurulur. */
const YOKLAMA_ZAMAN_ASIMI_MS = 5_000

/** RTDB `PERMISSION_DENIED` (alt çizgili) ile Firestore `permission-denied` birlikte ele alınır. */
export function odaHatasiniEsle(hata: unknown): BulutHatasi {
  if (hata instanceof BulutHatasi) return hata
  const metin = `${String((hata as { code?: unknown })?.code ?? '')} ${String((hata as { message?: unknown })?.message ?? '')}`.toLowerCase()
  if (/permission[-_ ]denied|unauthenticated/.test(metin)) {
    return new BulutHatasi('yetki', 'İşlem yapılamadı: yetkin yok, oda süresi dolmuş ya da e-postan doğrulanmamış.', hata)
  }
  if (/offline|disconnect|network|unavailable|zaman/.test(metin)) {
    return new BulutHatasi('cevrimdisi', 'Bağlantı yok. İnternetini kontrol edip tekrar dene.', hata)
  }
  return firebaseHatasiniEsle(hata)
}

function zamanAsimli<T>(is: Promise<T>, sure = ISLEM_ZAMAN_ASIMI_MS): Promise<T> {
  return new Promise<T>((coz, red) => {
    const sayac = setTimeout(() => red(new BulutHatasi('cevrimdisi', 'Zaman aşımı: bağlantı yok ya da yoğunluk var.')), sure)
    is.then(
      (d) => {
        clearTimeout(sayac)
        coz(d)
      },
      (h) => {
        clearTimeout(sayac)
        red(h)
      },
    )
  })
}

async function sarmala<T>(is: () => Promise<T>): Promise<Sonuc<T>> {
  try {
    return tamam(await zamanAsimli(is()))
  } catch (hata) {
    return { tamam: false, hata: odaHatasiniEsle(hata) }
  }
}

const yetkiYok = (hata: unknown) => odaHatasiniEsle(hata).kod === 'yetki'
const ms = (z: unknown): number => (z instanceof Timestamp ? z.toMillis() : 0)

class RtdbOda implements OdaServisi {
  private ofset = 0
  private ofsetAboneligi: (() => void) | null = null
  private kod: string | null = null
  private devralmaDeneniyor = false
  private baglantiAboneligi: (() => void) | null = null
  private bagli = false
  private durum: OdaDurumu = 'calisiyor'
  private resim: string | null = null
  /** Kopan bağlantıdan sonra odaya yeniden giriş; `tazele` bunu bekler. */
  private yenidenGiris: Promise<void> | null = null
  private girisBekleyenler: Array<() => void> = []
  /** Bu istemcinin davet ettiği ve odada hiç görülmemiş uidler. */
  private readonly bekleyenDavetler = new Set<string>()
  /** `sahipOda` işareti yazılmış oda. */
  private isaretliKod: string | null = null

  constructor(
    private readonly uid: string,
    private readonly ad: string,
    private readonly dogrulanmis: () => boolean,
  ) {}

  private db() {
    return veritabaniAl()
  }

  baglan(): void {
    goOnline(this.db())
    this.ofsetAboneligi ??= onValue(ref(this.db(), '.info/serverTimeOffset'), (s) => {
      const v = s.val()
      if (typeof v === 'number') this.ofset = v
    })
    // `onDisconnect` üyeliği siler, SDK yeniden bağlanınca geri yazmaz: burada yazılır.
    this.baglantiAboneligi ??= onValue(ref(this.db(), '.info/connected'), (s) => {
      const bagli = s.val() === true
      if (bagli === this.bagli) return
      this.bagli = bagli
      if (!bagli) return
      if (this.kod) this.yenidenGir()
      for (const coz of this.girisBekleyenler.splice(0)) coz()
    })
  }

  askiyaAl(): void {
    goOffline(this.db())
  }

  private yenidenGir(): Promise<void> {
    const kod = this.kod
    if (!kod) return Promise.resolve()
    const is = (async () => {
      const uyeRef = this.uyeRef(kod)
      await onDisconnect(uyeRef).remove()
      // Bu sırada ayrılındıysa üyeliği geri yazma.
      if (this.kod !== kod) return
      await this.kopuklukKur(kod)
      await set(uyeRef, uyeYaz(this.ad, this.durum, serverTimestamp()))
      this.geriGeldim(kod)
      this.resmiYaz(kod)
    })()
    this.yenidenGiris = is
    // Oda silinmiş ya da izin kalkmışsa bunu `odayiDinle` bildirir.
    is.catch(() => undefined)
    return is
  }

  async tazele(): Promise<Sonuc<void>> {
    const kod = this.kod
    if (!kod) return basarisiz('bulunamadi', 'Odada değilsin.')
    return sarmala(async () => {
      if (this.bagli) {
        try {
          // Önce süren yeniden giriş; ardından yazma onayı. Sunucu sırayı koruduğu
          // için onay geldiğinde daha eski bütün değişiklikler de gelmiştir.
          const yokla = async () => {
            await this.yenidenGiris?.catch(() => undefined)
            await update(this.uyeRef(kod), { durum: this.durum })
          }
          return await zamanAsimli(yokla(), YOKLAMA_ZAMAN_ASIMI_MS)
        } catch (hata) {
          // Üyelik düşmüş: yeniden gir.
          if (yetkiYok(hata)) return this.yenidenGir()
          goOffline(this.db())
        }
      }
      const baglandi = new Promise<void>((coz) => this.girisBekleyenler.push(coz))
      goOnline(this.db())
      await baglandi
      await this.yenidenGiris
    })
  }

  /**
   * Profil resmi en iyi çabayla yazılır: kural henüz yayımlanmamışsa (eski
   * kural `resim`i tanımıyor) yazım reddedilir, odaya giriş etkilenmez.
   */
  private resmiYaz(kod: string, silinsin = false): void {
    const r = ref(this.db(), `${ODALAR_YOLU}/${kod}/${ODA_RESIM}/${this.uid}`)
    if (this.resim) void set(r, this.resim).catch(() => undefined)
    else if (silinsin) void remove(r).catch(() => undefined)
  }

  private kopukRef(kod: string, uid = this.uid) {
    return ref(this.db(), `${ODALAR_YOLU}/${kod}/${ODA_KOPUK}/${uid}`)
  }

  /**
   * Bağlantı kopunca kopma anı yazılsın (öteki üyeler "Bağlantısı koptu" görür,
   * `KOPUK_BEKLEME_MS` sonra çıkarır). En iyi çaba: kural yayımlanmamışsa
   * reddedilir, oda bugünkü gibi çalışır.
   */
  private async kopuklukKur(kod: string): Promise<void> {
    await onDisconnect(this.kopukRef(kod)).set(serverTimestamp()).catch(() => undefined)
  }

  /** Geri geldim: kopukluk kaydım ve (boş oda için yazılmış) kapanış anı kalkar. */
  private geriGeldim(kod: string): void {
    void remove(this.kopukRef(kod)).catch(() => undefined)
    void remove(ref(this.db(), `${ODALAR_YOLU}/${kod}/${ODA_KAPANIS}`)).catch(() => undefined)
  }

  private jetonRef(kod: string, uid = this.uid) {
    return ref(this.db(), `${ODA_JETONLARI_YOLU}/${kod}/${uid}`)
  }

  async jetonYaz(odaKodu: string, jeton: OdaJetonu): Promise<Sonuc<void>> {
    return sarmala(() =>
      set(this.jetonRef(odaKodu), {
        platform: jeton.platform,
        fcm: jeton.fcm,
        ...(jeton.etkinlik ? { etkinlik: jeton.etkinlik } : {}),
        ad: this.ad,
        zaman: serverTimestamp(),
      }),
    )
  }

  resmimiBildir(resim: string | null): void {
    if (resim === this.resim) return
    this.resim = resim
    if (this.kod) this.resmiYaz(this.kod, true)
  }

  private uyeRef(kod: string) {
    return ref(this.db(), `${ODALAR_YOLU}/${kod}/uyeler/${this.uid}`)
  }

  async kapat(): Promise<void> {
    await this.ayril()
    this.ofsetAboneligi?.()
    this.ofsetAboneligi = null
    this.baglantiAboneligi?.()
    this.baglantiAboneligi = null
    this.bagli = false
    goOffline(this.db())
  }

  /** Yerel saat + RTDB `serverTimeOffset`: geri sayımın tek zaman kaynağı. */
  sunucuSimdi(): number {
    return Date.now() + this.ofset
  }

  private kapi(): Sonuc<never> | null {
    return this.dogrulanmis() ? null : basarisiz('dogrulanmamis', 'Çalışma Odası için e-postanı doğrulaman gerekiyor.')
  }

  private odaRef(kod: string) {
    return ref(this.db(), `${ODALAR_YOLU}/${kod}`)
  }

  private async atildimMi(kod: string): Promise<boolean> {
    try {
      return (await get(child(this.odaRef(kod), `${ODA_ATILAN}/${this.uid}`))).exists()
    } catch (hata) {
      // Eski kuralda bu dal okunamaz.
      if (yetkiYok(hata)) return false
      throw hata
    }
  }

  private davetRef(alici: string, kod: string) {
    return doc(firestoreAl(), ODA_DAVETLERI_KOLEKSIYONU, alici, ODA_DAVET_LISTE, kod)
  }

  /** Oda yok ya da okuma yetkisi yoksa (silinmiş/izin kalkmış) `null`: ikisi kullanıcıya aynı. */
  private async odayiOku(kod: string): Promise<OdaGorunumu | null> {
    try {
      const s = await zamanAsimli(get(this.odaRef(kod)))
      return odaGorunumuOku(kod, s.val())
    } catch (hata) {
      if (yetkiYok(hata)) return null
      throw hata
    }
  }

  /** Davet belgelerini (yalnız gönderenin silebildiği) en iyi çabayla siler. */
  private async davetleriSil(kod: string, uidler: string[]): Promise<void> {
    await Promise.all(uidler.filter((u) => u !== this.uid).map((u) => deleteDoc(this.davetRef(u, kod)).catch(() => undefined)))
  }

  private async odayiKaldir(o: OdaGorunumu): Promise<void> {
    await this.davetleriSil(o.kod, o.izinli)
    try {
      await update(ref(this.db()), {
        [`${ODALAR_YOLU}/${o.kod}`]: null,
        [`${ODA_JETONLARI_YOLU}/${o.kod}`]: null,
        [`${ODA_SURE_ONERILERI_YOLU}/${o.kod}`]: null,
        [`${ODA_SURE_KABULLERI_YOLU}/${o.kod}`]: null,
      })
    } catch (hata) {
      // Eski kural `odaJetonlari`nı tanımıyor: oda yine silinsin.
      if (!yetkiYok(hata)) throw hata
      await update(ref(this.db()), {
        [`${ODALAR_YOLU}/${o.kod}`]: null,
        [`${ODA_JETONLARI_YOLU}/${o.kod}`]: null,
      }).catch(async (ikinci) => {
        if (!yetkiYok(ikinci)) throw ikinci
        await remove(this.odaRef(o.kod))
      })
    }
    if (o.sahip === this.uid) await remove(ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`)).catch(() => undefined)
  }

  async odaOlustur(): Promise<Sonuc<string>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const isaret = (await get(ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`))).val()
      if (typeof isaret === 'string') {
        const var_ = await this.odayiOku(isaret)
        if (var_ && var_.sahip === this.uid) {
          if (!odaBayatMi(var_.olusturma, this.sunucuSimdi())) return isaret
          await this.odayiKaldir(var_)
        }
      }
      // Kod çakışması çok nadir (32^10); yine de kural var olan odanın üzerine yazdırmaz.
      for (let deneme = 0; ; deneme++) {
        const kod = odaKoduUret()
        try {
          await set(this.odaRef(kod), { sahip: this.uid, olusturma: serverTimestamp(), izinli: { u0: this.uid } })
          await set(ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`), kod)
          this.isaretliKod = kod
          return kod
        } catch (hata) {
          if (!(yetkiYok(hata) && deneme < 2)) throw hata
        }
      }
    })
  }

  async davetEt(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const o = await this.odayiOku(odaKodu)
      if (!o) throw new BulutHatasi('bulunamadi', 'Oda bulunamadı.')
      if (o.sahip !== this.uid) throw new BulutHatasi('yetki', 'Yalnız oda sahibi davet edebilir.')
      if (o.atilanlar.includes(uid)) throw new BulutHatasi('yetki', 'Bu arkadaş bu odaya yeniden davet edilemez.')
      const izinli = izinliOku((await get(child(this.odaRef(odaKodu), 'izinli'))).val())
      if (izinli.some((i) => i.uid === uid)) throw new BulutHatasi('zatenVar', 'Bu arkadaşın zaten davetli.')
      const slot = bosSlot(izinli)
      if (!slot) throw new BulutHatasi('kota', 'Oda dolu.')
      // Önce Firestore: arkadaşlık doğrulaması davet kuralındadır (RTDB bakamaz).
      try {
        await setDoc(this.davetRef(uid, odaKodu), { gonderen: this.uid, gonderen_ad: this.ad, zaman: fsSunucuZamani() })
      } catch (hata) {
        if (yetkiYok(hata)) throw new BulutHatasi('yetki', 'Yalnız arkadaşlarını davet edebilirsin.', hata)
        throw hata
      }
      try {
        await set(ref(this.db(), `${ODALAR_YOLU}/${odaKodu}/izinli/${slot}`), uid)
        this.bekleyenDavetler.add(uid)
      } catch (hata) {
        await deleteDoc(this.davetRef(uid, odaKodu)).catch(() => undefined)
        throw hata
      }
    })
  }

  async davetiGeriAl(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      if (uid === this.uid) throw new BulutHatasi('gecersiz', 'Kendini çıkaramazsın.')
      const izinli = izinliOku((await get(child(this.odaRef(odaKodu), 'izinli'))).val())
      const slot = izinli.find((i) => i.uid === uid)?.slot
      if (slot) {
        await update(ref(this.db()), {
          [`${ODALAR_YOLU}/${odaKodu}/izinli/${slot}`]: null,
          [`${ODALAR_YOLU}/${odaKodu}/uyeler/${uid}`]: null,
        })
      }
      await deleteDoc(this.davetRef(uid, odaKodu)).catch(() => undefined)
    })
  }

  async gelenDavetler(): Promise<Sonuc<OdaDavetiKaydi[]>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const s = await getDocs(collection(firestoreAl(), ODA_DAVETLERI_KOLEKSIYONU, this.uid, ODA_DAVET_LISTE))
      const liste: OdaDavetiKaydi[] = []
      for (const d of s.docs) {
        const v = d.data()
        if (typeof v.gonderen !== 'string' || typeof v.gonderen_ad !== 'string') continue
        liste.push({ odaKodu: d.id, gonderen: v.gonderen, gonderenAd: v.gonderen_ad, zaman: ms(v.zaman) })
      }
      return liste.sort((a, b) => b.zaman - a.zaman)
    })
  }

  async davetiReddet(odaKodu: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      await deleteDoc(this.davetRef(this.uid, odaKodu))
      const izinli = izinliOku((await get(child(this.odaRef(odaKodu), 'izinli')).catch(() => null))?.val())
      const slot = izinli.find((i) => i.uid === this.uid)?.slot
      if (slot) await remove(ref(this.db(), `${ODALAR_YOLU}/${odaKodu}/izinli/${slot}`)).catch(() => undefined)
    })
  }

  async katil(odaKodu: string, durum: OdaDurumu): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    if (this.kod && this.kod !== odaKodu) await this.ayril()
    return sarmala(async () => {
      const o = await this.odayiOku(odaKodu)
      if (!o || odaBayatMi(o.olusturma, this.sunucuSimdi())) {
        await deleteDoc(this.davetRef(this.uid, odaKodu)).catch(() => undefined)
        if (await this.atildimMi(odaKodu)) throw new OdadanCikarilma()
        throw new BulutHatasi('bulunamadi', 'Oda artık yok.')
      }
      if (!o.izinli.includes(this.uid)) throw new BulutHatasi('yetki', 'Bu odaya davetli değilsin.')
      const uyeRef = this.uyeRef(odaKodu)
      // Önce bağlantı kopunca silinecek kaydı kur, sonra presence'ı yaz.
      try {
        await onDisconnect(uyeRef).remove()
        await this.kopuklukKur(odaKodu)
        await set(uyeRef, uyeYaz(this.ad, durum, serverTimestamp()))
      } catch (hata) {
        if (yetkiYok(hata) && await this.atildimMi(odaKodu)) throw new OdadanCikarilma()
        throw hata
      }
      this.geriGeldim(odaKodu)
      this.kod = odaKodu
      this.durum = durum
      this.yenidenGiris = null
      this.resmiYaz(odaKodu)
      await deleteDoc(this.davetRef(this.uid, odaKodu)).catch(() => undefined)
    })
  }

  async durumGuncelle(d: OdaDurumu): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const kod = this.kod
    if (!kod) return basarisiz('bulunamadi', 'Odada değilsin.')
    this.durum = d
    return sarmala(() => update(this.uyeRef(kod), { durum: d }))
  }

  odayiDinle(odaKodu: string, fn: (o: OdaGorunumu | null, neden?: OdadanCikarilma) => void): () => void {
    let dinliyor = true
    let kapaniyor = false
    const bildir = (atildi: boolean) => {
      if (!dinliyor) return
      dinliyor = false
      if (atildi && this.kod === odaKodu) this.kod = null
      fn(null, atildi ? new OdadanCikarilma() : undefined)
    }
    const odaKapandi = async () => {
      if (kapaniyor) return
      kapaniyor = true
      const atildi = await zamanAsimli(this.atildimMi(odaKodu)).catch(() => false)
      bildir(atildi)
    }
    const isaretiBirak = onValue(
      child(this.odaRef(odaKodu), `${ODA_ATILAN}/${this.uid}`),
      (s) => { if (s.exists()) bildir(true) },
      () => undefined,
    )
    const birak = onValue(
      this.odaRef(odaKodu),
      (s) => {
        if (!dinliyor) return
        const g = odaGorunumuOku(odaKodu, s.val())
        if (!g || !g.izinli.includes(this.uid)) {
          void odaKapandi()
          return
        }
        for (const u of g?.uyeler ?? []) this.bekleyenDavetler.delete(u.uid)
        fn(g)
        // Sahiplik elle devredildi: yeni sahip kendi işaretini yazar.
        if (g && this.kod === odaKodu && g.sahip === this.uid && this.isaretliKod !== odaKodu) {
          this.isaretliKod = odaKodu
          void set(ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`), odaKodu).catch(() => undefined)
        }
        // Sahip devri: sahip bağlı değilse en eski bağlı üye devralır (kural: bağlı bir izinli üye).
        if (g && this.bagli && !this.devralmaDeneniyor && sahipDevralmaliMi(g, this.uid)) {
          this.devralmaDeneniyor = true
          void (async () => {
            try {
              // İşareti, sahipliği gösteren sonraki anlık görüntü yazar.
              await set(ref(this.db(), `${ODALAR_YOLU}/${odaKodu}/sahip`), this.uid)
            } catch {
              // Başkası önce devraldı ya da bağlantı gitti: sonraki anlık görüntü durumu düzeltir.
            } finally {
              this.devralmaDeneniyor = false
            }
          })()
        }
      },
      () => void odaKapandi(),
    )
    return () => {
      dinliyor = false
      birak()
      isaretiBirak()
    }
  }

  async odaOku(odaKodu: string): Promise<Sonuc<OdaGorunumu | null>> {
    return sarmala(async () => {
      const o = await this.odayiOku(odaKodu)
      if (!o && await this.atildimMi(odaKodu)) throw new OdadanCikarilma()
      return o
    })
  }

  async sahipligiDevret(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      try {
        await set(ref(this.db(), `${ODALAR_YOLU}/${odaKodu}/sahip`), uid)
      } catch (hata) {
        if (yetkiYok(hata)) throw new BulutHatasi('yetki', 'Devredilemedi: arkadaşının bağlantısı kopmuş olabilir.', hata)
        throw hata
      }
      this.isaretliKod = null
      await remove(ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`)).catch(() => undefined)
    })
  }

  async sayacIstegiYap(odaKodu: string, istek: SayacIstegi): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const sayacRef = child(this.odaRef(odaKodu), 'sayac')
      const onceki = sayacOku((await get(sayacRef)).val())
      const g = sayacGecisi(onceki, istek, this.sunucuSimdi())
      if (!g.tamam) throw g.hata
      const { yeniTur, ...alanlar } = g.deger
      try {
        await set(sayacRef, sayacYaz(alanlar, serverTimestamp(), yeniTur || !onceki ? serverTimestamp() : onceki.turBaslangic))
      } catch (hata) {
        if (yetkiYok(hata)) throw new BulutHatasi('yetki', 'Sayacı yalnız oda sahibi değiştirir.', hata)
        throw hata
      }
    })
  }

  async sureOner(odaKodu: string, surum: number, toplamSn: number): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const o = await this.odayiOku(odaKodu)
      if (!o || o.sahip === this.uid || !o.uyeler.some((u) => u.uid === this.uid)) {
        throw new BulutHatasi('yetki', 'Yalnız odadaki katılımcılar süre önerebilir.')
      }
      const sonuc = sayacSuresiniDegistir(o.sayac, surum, toplamSn, this.sunucuSimdi())
      if (!sonuc.tamam) throw sonuc.hata
      await set(ref(this.db(), `${ODA_SURE_ONERILERI_YOLU}/${odaKodu}/${this.uid}`), {
        toplamSn,
        surum,
        kimlik: sureOnerisiKimligiUret(),
        zaman: serverTimestamp(),
      })
    })
  }

  sureOnerileriniDinle(odaKodu: string, fn: (oneriler: SureOnerisi[]) => void): () => void {
    return onValue(
      ref(this.db(), `${ODA_SURE_ONERILERI_YOLU}/${odaKodu}`),
      (s) => fn(sureOnerileriniOku(s.val())),
      () => fn([]),
    )
  }

  async sureOnerisiniYanitla(odaKodu: string, oneri: SureOnerisi, kabul: boolean): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    const yol = `${ODA_SURE_ONERILERI_YOLU}/${odaKodu}/${oneri.uid}`
    return sarmala(async () => {
      if (!kabul) {
        const hedef = ref(this.db(), yol)
        // İşlem ilk yerel görüntüyü kullanmadan önce önerinin sunucudaki hâlini al.
        await get(hedef)
        await runTransaction(hedef, (v) => sureOnerisiOku(oneri.uid, v)?.kimlik === oneri.kimlik ? null : undefined, { applyLocally: false })
        return
      }
      const o = await this.odayiOku(odaKodu)
      if (!o || o.sahip !== this.uid || !o.uyeler.some((u) => u.uid === this.uid)) {
        throw new BulutHatasi('yetki', 'Öneriyi yalnız sayacı yöneten kişi kabul edebilir.')
      }
      const onceki = o.sayac
      const simdi = this.sunucuSimdi()
      if (!onceki || !sureOnerisiGuncelMi(oneri, onceki, simdi)) {
        throw new BulutHatasi('cakisma', 'Bu önerinin süresi doldu.')
      }
      const g = sayacSuresiniDegistir(onceki, oneri.surum, oneri.toplamSn, simdi)
      if (!g.tamam) throw g.hata
      // Kural eski sayaç ve öneri kimliğini aynı yazımda sınar.
      await update(ref(this.db()), {
        [yol]: null,
        [`${ODA_SURE_KABULLERI_YOLU}/${odaKodu}`]: { uid: oneri.uid, kimlik: oneri.kimlik, baslangic: onceki.baslangic },
        [`${ODALAR_YOLU}/${odaKodu}/sayac`]: sayacYaz(g.deger, serverTimestamp(), onceki.turBaslangic),
      })
    })
  }

  async uyeCikar(odaKodu: string, uid: string): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const o = await this.odayiOku(odaKodu)
      if (!o || o.sahip !== this.uid || uid === this.uid) {
        throw new BulutHatasi('yetki', 'Katılımcıları yalnız oda sahibi çıkarabilir.')
      }
      const yol = `${ODALAR_YOLU}/${odaKodu}`
      const izinli = izinliOku((await get(child(this.odaRef(odaKodu), 'izinli'))).val())
      const slotlar = izinli.filter((i) => i.uid === uid)
      if (slotlar.length === 0 || (!o.uyeler.some((u) => u.uid === uid) && o.kopuklar[uid] === undefined)) {
        throw new BulutHatasi('bulunamadi', 'Bu katılımcı artık odada değil.')
      }
      await update(ref(this.db()), {
        [`${yol}/${ODA_ATILAN}/${uid}`]: serverTimestamp(),
        ...Object.fromEntries(slotlar.map(({ slot }) => [`${yol}/izinli/${slot}`, null])),
        [`${yol}/uyeler/${uid}`]: null,
        [`${yol}/${ODA_KOPUK}/${uid}`]: null,
        [`${yol}/${ODA_RESIM}/${uid}`]: null,
        [`${ODA_SURE_ONERILERI_YOLU}/${odaKodu}/${uid}`]: null,
        [`${ODA_JETONLARI_YOLU}/${odaKodu}/${uid}`]: null,
      })
      this.bekleyenDavetler.delete(uid)
      await deleteDoc(this.davetRef(uid, odaKodu)).catch(() => undefined)
    })
  }

  async ayril(): Promise<Sonuc<void>> {
    const kod = this.kod
    if (!kod) return tamamBos()
    this.kod = null
    return this.birak(kod)
  }

  async birak(kod: string): Promise<Sonuc<void>> {
    return sarmala(async () => {
      const uyeRef = this.uyeRef(kod)
      await onDisconnect(uyeRef).cancel()
      // İsteyerek çıkan kopuk görünmesin.
      await onDisconnect(this.kopukRef(kod)).cancel().catch(() => undefined)
      await remove(uyeRef)
      await remove(this.kopukRef(kod)).catch(() => undefined)
      await remove(this.jetonRef(kod)).catch(() => undefined)
      const o = await this.odayiOku(kod)
      if (!o) return
      const simdi = this.sunucuSimdi()
      if (sonCikanSilerMi(o, this.uid, this.bekleyenDavetler, simdi)) {
        // Son çıkan siler (kural: bağlı kimse yoksa izinli üye silebilir).
        await this.odayiKaldir(o)
        return
      }
      if (o.uyeler.length === 0) {
        // Kopuk biri dönebilir: oda kalır. Dönmezse silinsin diye kapanış anı
        // yazılır, bu cihaz o an geçince odayı siler (`kapanisTemizle`).
        const an = kapanisAni(o, this.uid, this.bekleyenDavetler, simdi)
        try {
          await set(ref(this.db(), `${ODALAR_YOLU}/${kod}/${ODA_KAPANIS}`), an)
          kapanisGorevleri.koy({ uid: this.uid, kod, an, saatFarki: this.ofset })
        } catch {
          // Eski kural: oda, kopuk dönünce ya da 12 saatlik ömürle gider.
        }
      }
      const izinli = izinliOku((await get(child(this.odaRef(kod), 'izinli'))).val())
      if (o.uyeler.length === 0 && o.sahip === this.uid) {
        // Oda yalnız kopuk üyeler için kalıyor: cevaplanmamış davetler geri alınır.
        for (const i of izinli) {
          if (!this.bekleyenDavetler.has(i.uid)) continue
          await remove(ref(this.db(), `${ODALAR_YOLU}/${kod}/izinli/${i.slot}`)).catch(() => undefined)
          await deleteDoc(this.davetRef(i.uid, kod)).catch(() => undefined)
        }
      }
      // Odada başkaları var: iznimi bırakırım; sahipsem en eski üye devralır.
      const slot = izinli.find((i) => i.uid === this.uid)?.slot
      if (slot) await remove(ref(this.db(), `${ODALAR_YOLU}/${kod}/izinli/${slot}`))
      if (o.sahip === this.uid) await remove(ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`)).catch(() => undefined)
    })
  }

  async kopuklariCikar(odaKodu: string, uidler: readonly string[]): Promise<Sonuc<string[]>> {
    return sarmala(async () => {
      const o = await this.odayiOku(odaKodu)
      if (!o) return []
      const izinli = izinliOku((await get(child(this.odaRef(odaKodu), 'izinli'))).val())
      const simdi = this.sunucuSimdi()
      const cikan: string[] = []
      for (const u of uidler) {
        // Sahip kuralda her izni silebilir; süre burada da denetlenir.
        const son = kopukSonAni(o, u)
        if (son === null || son >= simdi) continue
        const slot = izinli.find((i) => i.uid === u)?.slot
        if (!slot) continue
        try {
          // Kural süreyi sunucu saatiyle yeniden hesaplar; erken ya da ikinci deneme reddedilir.
          await remove(ref(this.db(), `${ODALAR_YOLU}/${odaKodu}/izinli/${slot}`))
        } catch {
          continue
        }
        cikan.push(u)
        await Promise.all([
          remove(this.kopukRef(odaKodu, u)).catch(() => undefined),
          remove(ref(this.db(), `${ODALAR_YOLU}/${odaKodu}/${ODA_RESIM}/${u}`)).catch(() => undefined),
          remove(this.jetonRef(odaKodu, u)).catch(() => undefined),
        ])
      }
      return cikan
    })
  }

  async kapanisTemizle(odaKodu: string): Promise<Sonuc<void>> {
    return sarmala(async () => {
      try {
        await update(ref(this.db()), {
          [`${ODALAR_YOLU}/${odaKodu}`]: null,
          [`${ODA_SURE_ONERILERI_YOLU}/${odaKodu}`]: null,
          [`${ODA_SURE_KABULLERI_YOLU}/${odaKodu}`]: null,
        })
      } catch (hata) {
        if (!yetkiYok(hata)) throw hata
        try {
          await remove(this.odaRef(odaKodu))
        } catch (ikinci) {
          // Birisi döndüyse görev sona erer.
          if (!yetkiYok(ikinci)) throw ikinci
          return
        }
      }
      // Oda gitti: kalan jetonlar da (kural odası olmayanı kodu bilene sildirir).
      await remove(ref(this.db(), `${ODA_JETONLARI_YOLU}/${odaKodu}`)).catch(() => undefined)
    })
  }

  async bayatTemizle(): Promise<Sonuc<void>> {
    const k = this.kapi()
    if (k) return k
    return sarmala(async () => {
      const isaretRef = ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`)
      const isaret = (await get(isaretRef)).val()
      if (typeof isaret !== 'string') return
      const o = await this.odayiOku(isaret)
      if (!o || o.sahip !== this.uid) await remove(isaretRef)
      else if (odaBayatMi(o.olusturma, this.sunucuSimdi())) await this.odayiKaldir(o)
    })
  }

  /**
   * Hesap silmede: gelen davetler (Firestore, güvenilir) önce; sonra RTDB'de
   * presence, sahibi olunan oda ve davetleri. Adımlar birbirinden bağımsız:
   * biri (ör. RTDB henüz kurulu değil/çevrimdışı) düşse de öbürleri yapılır;
   * ilk hata en sonda döner.
   */
  async hesapVerisiniSil(): Promise<Sonuc<void>> {
    let ilkHata: unknown = null
    const dene = async (is: () => Promise<unknown>) => {
      try {
        await zamanAsimli(is())
      } catch (hata) {
        ilkHata ??= hata
      }
    }
    await dene(async () => {
      const gelen = await getDocs(collection(firestoreAl(), ODA_DAVETLERI_KOLEKSIYONU, this.uid, ODA_DAVET_LISTE))
      await Promise.all(gelen.docs.map((d) => deleteDoc(d.ref)))
    })
    // Gönderdiğim davetler (oda_davetleri/{alıcı}/liste/{kod}): alıcılar başka
    // hesaplar; koleksiyon grubu sorgusuyla bulunur (kural/dizin: firestore.rules).
    await dene(async () => {
      const giden = await getDocs(query(collectionGroup(firestoreAl(), ODA_DAVET_LISTE), where('gonderen', '==', this.uid)))
      await Promise.all(giden.docs.map((d) => deleteDoc(d.ref)))
    })
    await dene(async () => {
      const s = await this.ayril()
      if (!s.tamam) throw s.hata
    })
    await dene(async () => {
      const isaretRef = ref(this.db(), `${SAHIP_ODA_YOLU}/${this.uid}`)
      const isaret = (await get(isaretRef)).val()
      if (typeof isaret === 'string') {
        const o = await this.odayiOku(isaret)
        if (o && o.sahip === this.uid) await this.odayiKaldir(o)
      }
      await remove(isaretRef).catch(() => undefined)
    })
    return ilkHata === null ? tamamBos() : { tamam: false, hata: odaHatasiniEsle(ilkHata) }
  }
}

/** `dogrulanmis`: Rules `dogrulanmis()` ile aynı (e-posta doğrulanmış ya da Google/Apple). */
export function firebaseOdaOlustur(uid: string, kullaniciAdi: string, dogrulanmis: () => boolean): OdaServisi {
  return new RtdbOda(uid, kullaniciAdi, dogrulanmis)
}
