import {
  Timestamp,
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore'
import type {
  ArkadasKaydi,
  ArkadasServisi,
  EngelKaydi,
  GelenIstek,
  HaftalikOzet,
  KodKarti,
  OyunRekoru,
  OzetGirdisi,
  Profil,
  ProfilKarti,
} from '../arayuzler/arkadas'
import { BulutHatasi, basarisiz, tamam, tamamBos, type Sonuc } from '../hata'
import { adDegisimiKalanMs, kullaniciAdiniDogrula } from '../arkadas/kullanici-adi'
import { kodNormallestir, kodUret } from '../arkadas/kod'
import { ozetGecerliMi, ozetleriBirlestir } from '../arkadas/ozet-hesap'
import {
  ARKADASLAR_KOLEKSIYONU,
  ENGELLER_KOLEKSIYONU,
  GELEN_KOLEKSIYONU,
  HAFTALAR_KOLEKSIYONU,
  ISTEKLER_KOLEKSIYONU,
  KARTLAR_KOLEKSIYONU,
  KODLAR_KOLEKSIYONU,
  KULLANICI_ADLARI_KOLEKSIYONU,
  LISTE_KOLEKSIYONU,
  OZETLER_KOLEKSIYONU,
  ROZET_KIMLIGI_DESENI,
  SIKAYETLER_KOLEKSIYONU,
  SIKAYET_SEBEPLERI,
  type SikayetSebebi,
} from '../sozlesme/arkadas-yollar'
import { denemelerOku, denemelerYaz, gunlerOku, gunlerYaz } from '../sozlesme/arkadas-dto'
import { KULLANICILAR_KOLEKSIYONU } from '../sozlesme/yollar'
import { kapidanYaz } from '../silme-kapisi'
import { firestoreAl } from './baslat'
import { firebaseHatasiniEsle } from './hata-esle'
import { silmeAdimi } from './silme-adimi'
import { profilResmiBicimiGecerli } from '../../profil-resmi'
import { VITRIN_EN_COK } from '../../rozet-vitrini'

/**
 * `ArkadasServisi`nin Firestore uygulaması (Faz 2). Yollar ve alan adları
 * `sozlesme/arkadas-yollar.ts` ile `firestore.rules`ta tanımlı; Firestore
 * tipleri (`Timestamp`, hata nesneleri) bu dosyadan dışarı çıkmaz.
 *
 * İki yönlü yazımlar (ad ayırma + profil, arkadaşlık kabulü, engelleme) tek
 * `writeBatch`tir: Rules `getAfter`/`existsAfter` ile bunları birlikte arar.
 */

/** Arkadaş bağlamında hata eşleme: izin hatası "yetki" (çağıran bağlama göre metni değiştirir). */
export function arkadasHatasiniEsle(hata: unknown): BulutHatasi {
  if (hata instanceof BulutHatasi) return hata
  const kod = String((hata as { code?: unknown })?.code ?? '').toLowerCase()
  if (kod.includes('permission-denied') || kod.includes('unauthenticated')) {
    return new BulutHatasi('yetki', 'İşlem yapılamadı. E-postanın doğrulandığından ve bağlantının olduğundan emin ol.', hata)
  }
  return firebaseHatasiniEsle(hata)
}

async function sarmala<T>(is: () => Promise<T>): Promise<Sonuc<T>> {
  try {
    return tamam(await is())
  } catch (hata) {
    return { tamam: false, hata: arkadasHatasiniEsle(hata) }
  }
}

export const ms = (z: unknown): number => (z instanceof Timestamp ? z.toMillis() : typeof (z as { toMillis?: unknown })?.toMillis === 'function' ? (z as Timestamp).toMillis() : 0)

// --- DTO (saf, SDK'sız sınanabilir kısımlar) -----------------------------------

/** Özetin Firestore belgesi (zaman alanları hariç). Günler tek dizge (`arkadas-dto.ts`). */
export function ozetBelgesi(o: OzetGirdisi, kullaniciAdi: string): Record<string, unknown> {
  return {
    kullanici_adi: kullaniciAdi,
    rozet_sayisi: o.rozetSayisi,
    seri: o.seri,
    rekorlar: o.rekorlar.map((r) => ({ o: r.oyun, d: r.dogru })),
    gunler: gunlerYaz(o.gunler),
    // Anahtar kapalıysa ya da deneme yoksa alan hiç yazılmaz; belge bütün
    // olarak değiştiği için eski netler de düşer.
    ...(o.denemeler && o.denemeler.length > 0 ? { denemeler: denemelerYaz(o.denemeler) } : {}),
    ...(profilResmiBicimiGecerli(o.resim) ? { resim: o.resim } : {}),
  }
}

/** Belgeden özet; `baslangicMs`/`guncellemeMs` adapter'ın zamandan çevirdiği sayılardır. */
export function belgedenOzet(uid: string, haftaKodu: string, d: DocumentData, baslangicMs: number, guncellemeMs: number): HaftalikOzet | null {
  if (typeof d.kullanici_adi !== 'string') return null
  const rekorlar: OyunRekoru[] = []
  if (Array.isArray(d.rekorlar)) {
    for (const r of d.rekorlar as Array<Record<string, unknown>>) {
      if (typeof r?.o === 'string' && typeof r?.d === 'number') rekorlar.push({ oyun: r.o, dogru: r.d })
    }
  }
  const denemeler = denemelerOku(d.denemeler)
  return {
    uid,
    kullaniciAdi: d.kullanici_adi,
    haftaKodu,
    baslangic: baslangicMs,
    gunler: gunlerOku(d.gunler),
    rozetSayisi: typeof d.rozet_sayisi === 'number' ? d.rozet_sayisi : 0,
    seri: typeof d.seri === 'number' ? d.seri : 0,
    rekorlar,
    ...(denemeler.length > 0 ? { denemeler } : {}),
    ...(profilResmiBicimiGecerli(d.resim) ? { resim: d.resim } : {}),
    guncelleme: guncellemeMs,
  }
}

/** Geçici ret (iOS'ta jeton yenilenirken) sonrası beklenen süre. */
const YETKI_BEKLEME_MS = 1500

/**
 * Yazım `yetki` ile reddedilirse aynı içerikle BİR kez daha dener. Eskiden
 * reddedilen yazımdan önce resim, sonra netler düşürülüyor ve bu oturumda bir
 * daha gönderilmiyordu: iOS'ta jeton yenilenirken gelen tek geçici ret,
 * arkadaşın gördüğü profil resmini uygulama kapanana kadar yok ediyordu.
 */
export async function yetkideYinele(yaz: () => Promise<unknown>, bekle = YETKI_BEKLEME_MS): Promise<void> {
  try {
    await yaz()
  } catch (hata) {
    if (arkadasHatasiniEsle(hata).kod !== 'yetki') throw hata
    await new Promise((coz) => setTimeout(coz, bekle))
    await yaz()
  }
}

/** Profil kartı belgesi → kart; bozuk alan sessizce düşer. */
export function kartDto(d: DocumentData): ProfilKarti {
  const desen = new RegExp(ROZET_KIMLIGI_DESENI)
  const rozetler = Array.isArray(d.rozetler) ? d.rozetler.filter((r): r is string => typeof r === 'string' && desen.test(r)) : []
  return { rozetler: rozetler.slice(0, VITRIN_EN_COK), ...(profilResmiBicimiGecerli(d.resim) ? { resim: d.resim } : {}) }
}

export function belgedenOzetTam(uid: string, haftaKodu: string, d: DocumentData): HaftalikOzet | null {
  return belgedenOzet(uid, haftaKodu, d, ms(d.baslangic), ms(d.guncelleme))
}

export function profilDto(uid: string, d: DocumentData): Profil | null {
  if (typeof d.kullanici_adi !== 'string' || typeof d.kod !== 'string') return null
  return {
    uid,
    kullaniciAdi: d.kullanici_adi,
    kod: d.kod,
    adDegisim: ms(d.ad_degisim),
  }
}

/** Gelen istek belgesi → kayıt. */
export function istekDto(uid: string, d: DocumentData): GelenIstek {
  return { uid, kullaniciAdi: String(d.gonderen_adi ?? ''), zaman: ms(d.olusturma) }
}

/** Listedeki bağ belgesi → kayıt. */
export function arkadasDto(uid: string, d: DocumentData): ArkadasKaydi {
  return { uid, kullaniciAdi: String(d.ad ?? ''), zaman: ms(d.olusturma), ...(d.gizli === true ? { gizli: true } : {}) }
}

// --- Servis ---------------------------------------------------------------------

class FirestoreArkadas implements ArkadasServisi {
  private profilOnbellegi: Profil | null = null
  constructor(
    private readonly uid: string,
    private readonly dogrulanmis: () => boolean,
    private readonly secenek: ArkadasSecenegi = {},
  ) {}

  private db() {
    return firestoreAl()
  }
  private kapi(dogrulamaGerek = true): Sonuc<never> | null {
    if (dogrulamaGerek && !this.dogrulanmis()) {
      return basarisiz('dogrulanmamis', 'Arkadaşlık özellikleri için e-postanı doğrulaman gerekiyor.')
    }
    return null
  }
  private profilRef(uid = this.uid) {
    return doc(this.db(), KULLANICILAR_KOLEKSIYONU, uid)
  }
  private listeRef(ana: string, uid: string, diger: string) {
    return doc(this.db(), ana, uid, LISTE_KOLEKSIYONU, diger)
  }
  private kodRef(kod: string) {
    return doc(this.db(), KODLAR_KOLEKSIYONU, kod)
  }
  private istekRef(hedef: string, gonderen: string) {
    return doc(this.db(), ISTEKLER_KOLEKSIYONU, hedef, GELEN_KOLEKSIYONU, gonderen)
  }

  /**
   * Profilin değişmeyen alanları ham hâliyle: ad değişikliği profili bütün
   * olarak yazar, `olusturma` (Timestamp) ve eski sürümün yazdığı `davet_eden`
   * aynen geri yazılmalı (kural ikisinin de değişmesine izin vermez).
   */
  private sabitProfilAlanlari: Record<string, unknown> = {}

  private async kendiProfil(): Promise<Sonuc<Profil | null>> {
    if (this.profilOnbellegi) return tamam(this.profilOnbellegi)
    return sarmala(async () => {
      const s = await getDoc(this.profilRef())
      const d = s.exists() ? s.data() : null
      const p = d ? profilDto(this.uid, d) : null
      this.profilOnbellegi = p
      this.sabitProfilAlanlari = {}
      if (d && d.olusturma !== undefined) this.sabitProfilAlanlari.olusturma = d.olusturma
      if (d && typeof d.davet_eden === 'string') this.sabitProfilAlanlari.davet_eden = d.davet_eden
      return p
    })
  }

  profilOku(): Promise<Sonuc<Profil | null>> {
    this.profilOnbellegi = null
    return this.kendiProfil()
  }

  async kullaniciAdiKoy(adHam: string, zorunluDegisim = false): Promise<Sonuc<Profil>> {
    const kapi = this.kapi()
    if (kapi) return kapi
    const k = kullaniciAdiniDogrula(adHam)
    if (!k.tamam) return basarisiz('gecersiz', k.mesaj)
    const m = await this.profilOku()
    if (!m.tamam) return m
    const mevcut = m.deger
    if (mevcut?.kullaniciAdi === k.ad) {
      return zorunluDegisim ? basarisiz('gecersiz', 'Yeni bir kullanıcı adı seçmelisin.') : tamam(mevcut)
    }
    // Yönetici ad değişimi istediyse 7 günlük bekleme aranmaz (Rules: zorunluAdDegisimi()).
    if (mevcut && !zorunluDegisim) {
      const kalan = adDegisimiKalanMs(mevcut.adDegisim, Date.now())
      if (kalan > 0) {
        const gun = Math.ceil(kalan / 86_400_000)
        return basarisiz('adBeklemede', `Adını yakın zamanda değiştirdin. ${gun} gün sonra tekrar değiştirebilirsin.`)
      }
    }
    const alinmis = () => basarisiz<Profil>('adAlinmis', 'Bu kullanıcı adı alınmış. Başka bir ad dene.')

    try {
      let kod = mevcut?.kod
      if (!kod) {
        // Boş bir kod bul (okuma serbest, tek belge); çakışma çok nadir.
        for (let i = 0; i < 4 && !kod; i++) {
          const aday = kodUret()
          if (!(await getDoc(this.kodRef(aday))).exists()) kod = aday
        }
        if (!kod) return basarisiz('bilinmeyen', 'Arkadaş kodu üretilemedi. Tekrar dene.')
      }
      const kodRef = this.kodRef(kod)
      const yaz = (kartli: boolean) => {
        const b = writeBatch(this.db())
        b.set(doc(this.db(), KULLANICI_ADLARI_KOLEKSIYONU, k.ad), { uid: this.uid, olusturma: serverTimestamp() })
        if (mevcut) {
          b.delete(doc(this.db(), KULLANICI_ADLARI_KOLEKSIYONU, mevcut.kullaniciAdi))
          // Linkin kartında eski ad bir an bile kalmasın.
          if (kartli) b.update(kodRef, { ad: k.ad })
        } else b.set(kodRef, { uid: this.uid, olusturma: serverTimestamp(), ...(kartli ? { ad: k.ad } : {}) })
        b.set(this.profilRef(), {
          kullanici_adi: k.ad,
          kod,
          ad_degisim: serverTimestamp(),
          sema_surumu: 1,
          // Yeni profil: açılış anı. Ad değişince aynen korunur.
          ...(mevcut ? this.sabitProfilAlanlari : { olusturma: serverTimestamp() }),
        })
        return b.commit()
      }
      try {
        await yaz(true)
      } catch (hata) {
        // Yayındaki kural kart alanlarını henüz tanımıyor olabilir: ad seçimi bozulmasın.
        if (arkadasHatasiniEsle(hata).kod !== 'yetki') throw hata
        await yaz(false)
      }
    } catch (hata) {
      const e = arkadasHatasiniEsle(hata)
      // Doğrulama ve bekleme ön kontrollerden geçti: izin hatası = ad başkasında (ya da yarışta kapıldı).
      if (e.kod === 'yetki') return alinmis()
      return { tamam: false, hata: e }
    }
    return this.profilOku().then((p) => (p.tamam && p.deger ? tamam(p.deger) : basarisiz('bilinmeyen', 'Profil okunamadı. Tekrar dene.')))
  }

  async kodum(): Promise<Sonuc<string>> {
    const p = await this.kendiProfil()
    if (!p.tamam) return p
    return p.deger ? tamam(p.deger.kod) : basarisiz('bulunamadi', 'Önce bir kullanıcı adı seç.')
  }

  async kodKarti(kodHam: string): Promise<Sonuc<KodKarti>> {
    const kapi = this.kapi()
    if (kapi) return kapi
    const kod = kodNormallestir(kodHam)
    if (!kod) return basarisiz('gecersiz', 'Kod 8 karakter olmalı (ör. ABCD-2345).')
    try {
      const s = await getDoc(this.kodRef(kod))
      const d = s.exists() ? s.data() : null
      if (typeof d?.uid !== 'string') return basarisiz('bulunamadi', 'Bu kodla bir kullanıcı bulunamadı.')
      return tamam({
        uid: d.uid,
        ...(typeof d.ad === 'string' && d.ad !== '' ? { kullaniciAdi: d.ad } : {}),
        ...(profilResmiBicimiGecerli(d.resim) ? { resim: d.resim } : {}),
      })
    } catch (hata) {
      const e = arkadasHatasiniEsle(hata)
      return e.kod === 'yetki' ? basarisiz('yetki', 'Bu hesaba şu anda istek gönderilemiyor.') : { tamam: false, hata: e }
    }
  }

  /** Son eşitlenen kartlar: oturumda birer okuma yeter. */
  private esitlenenKod: string | null = null
  private esitlenenKart: string | null = null

  /**
   * Arkadaş kodunun kartını (ad, resim) güncel tutar. Eski sürümün açtığı kodu
   * tamamlar, eski sürümde değişmiş adı düzeltir.
   */
  private async kodKartiniEsitle(p: Profil, resim: string | undefined): Promise<void> {
    const imza = `${p.kullaniciAdi}|${resim ?? ''}`
    if (this.esitlenenKod === imza) return
    const s = await getDoc(this.kodRef(p.kod))
    if (!s.exists()) return
    const d = s.data()
    if (d.ad !== p.kullaniciAdi || d.resim !== resim) {
      await yetkideYinele(() => updateDoc(this.kodRef(p.kod), { ad: p.kullaniciAdi, resim: resim ?? deleteField() }))
    }
    this.esitlenenKod = imza
  }

  /** Profil kartını (resim, rozet vitrini) güncel tutar. */
  private async profilKartiniEsitle(resim: string | undefined, rozetler: string[]): Promise<void> {
    const imza = `${resim ?? ''}|${rozetler.join(',')}`
    if (this.esitlenenKart === imza) return
    const ref = doc(this.db(), KARTLAR_KOLEKSIYONU, this.uid)
    const s = await getDoc(ref)
    const eski = s.exists() ? kartDto(s.data()) : null
    if (!eski || `${eski.resim ?? ''}|${eski.rozetler.join(',')}` !== imza) {
      await yetkideYinele(() => setDoc(ref, { rozetler, ...(resim ? { resim } : {}) }))
    }
    this.esitlenenKart = imza
  }

  async kodlaIstekGonder(kodHam: string): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return kapi
    const kod = kodNormallestir(kodHam)
    if (!kod) return basarisiz('gecersiz', 'Kod 8 karakter olmalı (ör. ABCD-2345).')
    const m = await this.kendiProfil()
    if (!m.tamam) return m
    const ben = m.deger
    if (!ben) return basarisiz('gecersiz', 'Önce bir kullanıcı adı seçmelisin.')
    const yok = () => basarisiz<void>('bulunamadi', 'Bu kodla bir kullanıcı bulunamadı.')
    try {
      const k = await this.kodKarti(kod)
      if (!k.tamam) return k
      const hedef = k.deger.uid
      if (hedef === this.uid) return basarisiz('gecersiz', 'Bu senin kendi kodun.')
      if ((await getDoc(this.listeRef(ARKADASLAR_KOLEKSIYONU, this.uid, hedef))).exists()) {
        return basarisiz('zatenVar', 'Bu kişiyle zaten arkadaşsınız.')
      }
      if ((await getDoc(this.istekRef(hedef, this.uid))).exists()) return basarisiz('zatenVar', 'Bu kişiye zaten istek gönderdin.')
      if ((await getDoc(this.istekRef(this.uid, hedef))).exists()) {
        return basarisiz('zatenVar', 'Bu kişi sana zaten istek göndermiş. İstekler bölümünden kabul edebilirsin.')
      }
      try {
        await setDoc(this.istekRef(hedef, this.uid), { gonderen_adi: ben.kullaniciAdi, olusturma: serverTimestamp() })
      } catch (hata) {
        // Engel (iki yönde de), silinmiş hesap: hangisi olduğu belli edilmez.
        if (arkadasHatasiniEsle(hata).kod === 'yetki') return yok()
        throw hata
      }
      // Yazım sunucuda onaylandı: alıcıya anlık bildirim (beklenmez, hata yutulur).
      this.secenek.istekGonderildi?.(hedef)
      return tamamBos()
    } catch (hata) {
      return { tamam: false, hata: arkadasHatasiniEsle(hata) }
    }
  }

  gelenIstekler(): Promise<Sonuc<GelenIstek[]>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(async () => {
      const s = await getDocs(collection(this.db(), ISTEKLER_KOLEKSIYONU, this.uid, GELEN_KOLEKSIYONU))
      return s.docs
        .map((d) => istekDto(d.id, d.data()))
        .filter((i) => i.kullaniciAdi !== '')
        .sort((a, b) => b.zaman - a.zaman)
    })
  }

  async istegiYanitla(uid: string, kabul: boolean): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return kapi
    if (!kabul) return sarmala(() => deleteDoc(this.istekRef(this.uid, uid)))
    const m = await this.kendiProfil()
    if (!m.tamam) return m
    const ben = m.deger
    if (!ben) return basarisiz('gecersiz', 'Önce bir kullanıcı adı seçmelisin.')
    try {
      const s = await getDoc(this.istekRef(this.uid, uid))
      if (!s.exists()) return basarisiz('bulunamadi', 'İstek bulunamadı (geri çekilmiş olabilir).')
      const gonderenAdi = String(s.data().gonderen_adi ?? '')
      try {
        const b = writeBatch(this.db())
        b.set(this.listeRef(ARKADASLAR_KOLEKSIYONU, this.uid, uid), { ad: gonderenAdi, olusturma: serverTimestamp() })
        b.set(this.listeRef(ARKADASLAR_KOLEKSIYONU, uid, this.uid), { ad: ben.kullaniciAdi, olusturma: serverTimestamp() })
        b.delete(this.istekRef(this.uid, uid))
        await b.commit()
      } catch (hata) {
        if (arkadasHatasiniEsle(hata).kod === 'yetki') {
          return basarisiz('yetki', 'İstek kabul edilemedi: engel, silinmiş hesap ya da ad değişikliği olabilir. İsteği reddedip yeniden iste.')
        }
        throw hata
      }
      return tamamBos()
    } catch (hata) {
      return { tamam: false, hata: arkadasHatasiniEsle(hata) }
    }
  }

  arkadaslar(): Promise<Sonuc<ArkadasKaydi[]>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(async () => {
      const s = await getDocs(collection(this.db(), ARKADASLAR_KOLEKSIYONU, this.uid, LISTE_KOLEKSIYONU))
      return s.docs
        .map((d) => arkadasDto(d.id, d.data()))
        .sort((a, b) => a.kullaniciAdi.localeCompare(b.kullaniciAdi, 'tr'))
    })
  }

  arkadasiCikar(uid: string): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(async () => {
      const b = writeBatch(this.db())
      b.delete(this.listeRef(ARKADASLAR_KOLEKSIYONU, this.uid, uid))
      b.delete(this.listeRef(ARKADASLAR_KOLEKSIYONU, uid, this.uid))
      await b.commit()
    })
  }

  engelle(uid: string, kullaniciAdi: string): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    if (uid === this.uid) return Promise.resolve(basarisiz('gecersiz', 'Kendini engelleyemezsin.'))
    return sarmala(async () => {
      const b = writeBatch(this.db())
      b.set(this.listeRef(ENGELLER_KOLEKSIYONU, this.uid, uid), { ad: kullaniciAdi, olusturma: serverTimestamp() })
      b.delete(this.listeRef(ARKADASLAR_KOLEKSIYONU, this.uid, uid))
      b.delete(this.listeRef(ARKADASLAR_KOLEKSIYONU, uid, this.uid))
      b.delete(this.istekRef(this.uid, uid))
      b.delete(this.istekRef(uid, this.uid))
      await b.commit()
    })
  }

  engeliKaldir(uid: string): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(() => deleteDoc(this.listeRef(ENGELLER_KOLEKSIYONU, this.uid, uid)))
  }

  engellenenler(): Promise<Sonuc<EngelKaydi[]>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(async () => {
      const s = await getDocs(collection(this.db(), ENGELLER_KOLEKSIYONU, this.uid, LISTE_KOLEKSIYONU))
      return s.docs.map((d) => ({ uid: d.id, kullaniciAdi: String(d.data().ad ?? ''), zaman: ms(d.data().olusturma) }))
    })
  }

  sikayetEt(uid: string, sebep: SikayetSebebi): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    if (uid === this.uid || !(SIKAYET_SEBEPLERI as readonly string[]).includes(sebep)) {
      return Promise.resolve(basarisiz('gecersiz', 'Şikâyet gönderilemedi.'))
    }
    return sarmala(async () => {
      await addDoc(collection(this.db(), SIKAYETLER_KOLEKSIYONU), { kimden: this.uid, hedef: uid, sebep, zaman: serverTimestamp() })
    })
  }

  async ozetYaz(o: OzetGirdisi): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return kapi
    if (o.uid !== this.uid || !ozetGecerliMi(o)) return basarisiz('gecersiz', 'Özet geçersiz.')
    const m = await this.kendiProfil()
    if (!m.tamam) return m
    if (!m.deger) return basarisiz('gecersiz', 'Önce bir kullanıcı adı seçmelisin.')
    const profil = m.deger
    const ad = profil.kullaniciAdi
    return kapidanYaz(this.uid, () => sarmala(async () => {
      const ref = doc(this.db(), OZETLER_KOLEKSIYONU, this.uid, HAFTALAR_KOLEKSIYONU, o.haftaKodu)
      const eskiBelge = await getDoc(ref)
      let eski: OzetGirdisi | null = null
      if (eskiBelge.exists()) {
        const e = belgedenOzetTam(this.uid, o.haftaKodu, eskiBelge.data())
        if (e) eski = { uid: e.uid, haftaKodu: e.haftaKodu, baslangic: e.baslangic, gunler: e.gunler, rozetSayisi: e.rozetSayisi, seri: e.seri, rekorlar: e.rekorlar }
      }
      const birlesik = ozetleriBirlestir(eski, o)
      await yetkideYinele(() =>
        setDoc(ref, {
          ...ozetBelgesi(birlesik, ad),
          baslangic: Timestamp.fromMillis(o.baslangic),
          guncelleme: serverTimestamp(),
        }),
      )
      // Kartlardan biri yazılamazsa hata döner: yayıncı içeriği "gitti" saymaz, yeniden dener.
      const resim = profilResmiBicimiGecerli(o.resim) ? o.resim : undefined
      await this.kodKartiniEsitle(profil, resim)
      await this.profilKartiniEsitle(resim, o.vitrin ?? [])
    }))
  }

  siralamaOku(haftaKodu: string, uidler: string[]): Promise<Sonuc<HaftalikOzet[]>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(async () => {
      const sonuc = await Promise.all(
        uidler.map(async (u) => {
          try {
            const s = await getDoc(doc(this.db(), OZETLER_KOLEKSIYONU, u, HAFTALAR_KOLEKSIYONU, haftaKodu))
            return s.exists() ? belgedenOzetTam(u, haftaKodu, s.data()) : null
          } catch (hata) {
            // Arkadaşlığı koparmış ya da engelle kapanmış belge: listede görünmez.
            if (arkadasHatasiniEsle(hata).kod === 'yetki') return null
            throw hata
          }
        }),
      )
      return sonuc.filter((o): o is HaftalikOzet => o !== null)
    })
  }

  kartlariOku(uidler: string[]): Promise<Sonuc<Map<string, ProfilKarti>>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(async () => {
      const kartlar = new Map<string, ProfilKarti>()
      await Promise.all(
        uidler.map(async (u) => {
          try {
            const s = await getDoc(doc(this.db(), KARTLAR_KOLEKSIYONU, u))
            if (s.exists()) kartlar.set(u, kartDto(s.data()))
          } catch (hata) {
            // İstek geri çekilmiş, bağ kopmuş ya da hesap askıda: kart yok.
            if (arkadasHatasiniEsle(hata).kod !== 'yetki') throw hata
          }
        }),
      )
      return kartlar
    })
  }

  calismamiGizle(uid: string, gizli: boolean): Promise<Sonuc<void>> {
    const kapi = this.kapi()
    if (kapi) return Promise.resolve(kapi)
    return sarmala(() => updateDoc(this.listeRef(ARKADASLAR_KOLEKSIYONU, this.uid, uid), { gizli }))
  }

  async hesapVerisiniSil(): Promise<Sonuc<void>> {
    return sarmala(async () => {
      const db = this.db()
      const sil = async (refler: Array<ReturnType<typeof doc>>) => {
        for (let i = 0; i < refler.length; i += 400) {
          const b = writeBatch(db)
          for (const r of refler.slice(i, i + 400)) b.delete(r)
          await silmeAdimi(b.commit())
        }
      }
      // Okumalar sunucudan: bağlantı yokken boş önbellek "silinecek bir şey yok" sanılmasın.
      const profil = await silmeAdimi(getDocFromServer(this.profilRef()))
      const ozetler = await silmeAdimi(getDocsFromServer(collection(db, OZETLER_KOLEKSIYONU, this.uid, HAFTALAR_KOLEKSIYONU)))
      await sil(ozetler.docs.map((d) => d.ref))
      // Karşı taraftaki bağ da silinir (iki taraf da silebilir).
      const arkadaslar = await silmeAdimi(getDocsFromServer(collection(db, ARKADASLAR_KOLEKSIYONU, this.uid, LISTE_KOLEKSIYONU)))
      await sil([...arkadaslar.docs.map((d) => d.ref), ...arkadaslar.docs.map((d) => this.listeRef(ARKADASLAR_KOLEKSIYONU, d.id, this.uid))])
      const engeller = await silmeAdimi(getDocsFromServer(collection(db, ENGELLER_KOLEKSIYONU, this.uid, LISTE_KOLEKSIYONU)))
      await sil(engeller.docs.map((d) => d.ref))
      const gelen = await silmeAdimi(getDocsFromServer(collection(db, ISTEKLER_KOLEKSIYONU, this.uid, GELEN_KOLEKSIYONU)))
      await sil(gelen.docs.map((d) => d.ref))
      if (profil.exists()) {
        const p = profilDto(this.uid, profil.data())
        // Giden (başkalarına gönderilmiş, bekleyen) istekler: istekler/{hedef}/gelen/{ben}.
        // Hedefler bilinmediği için koleksiyon grubu sorgusu; kural ve dizin konsolda
        // yayımlanmamışsa bu adım sessizce atlanır (hesap silme engellenmez).
        if (p) {
          try {
            const giden = await silmeAdimi(getDocsFromServer(query(collectionGroup(db, GELEN_KOLEKSIYONU), where('gonderen_adi', '==', p.kullaniciAdi))))
            await sil(giden.docs.filter((d) => d.id === this.uid).map((d) => d.ref))
          } catch {
            // Kural/dizin henüz yok ya da çevrimdışı: giden istekler kalabilir.
          }
        }
        const refler = [this.profilRef(), doc(db, KARTLAR_KOLEKSIYONU, this.uid)]
        if (p) refler.push(doc(db, KULLANICI_ADLARI_KOLEKSIYONU, p.kullaniciAdi), this.kodRef(p.kod))
        await sil(refler)
      }
      this.profilOnbellegi = null
      this.esitlenenKod = this.esitlenenKart = null
    })
  }
}

export type ArkadasSecenegi = {
  /** İstek belgesi yazılınca çağrılır (anlık bildirim, `kablolama.ts`). */
  istekGonderildi?: (hedef: string) => void
}

/** `dogrulanmis`: Rules `dogrulanmis()` ile aynı (e-posta doğrulanmış ya da Google/Apple). */
export function firebaseArkadasOlustur(uid: string, dogrulanmis: () => boolean, secenek: ArkadasSecenegi = {}): ArkadasServisi {
  return new FirestoreArkadas(uid, dogrulanmis, secenek)
}
