import type { KimlikSaglayici } from '../arayuzler/kimlik'
import { bulutDepoAl } from '../kablolama'
import { cevrimiciKullanilabilirMi } from '../kullanilabilir'
import { rizaGecerliMi } from '../riza'
import { yerelRizaDeposu } from '../yerel-riza'
import { bosDurum, gunAnahtari, yerelDurumDeposu } from './durum'
import { SenkronMotoru, type YerelErisim } from './motor'
import { yenilemeKapisi } from './yenileme-kapisi'
import { senkronYoneticisi, type OtomatikBirlestirme } from './yonetici'

/**
 * Motoru üretim bağımlılıklarıyla kurup yöneticiye verir. Yalnız giriş +
 * geçerli rıza varken çağrılır; izin her işlemde yeniden sorulur.
 */

const tarayiciYerel: YerelErisim = {
  oku(k) {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  yaz(k, ham) {
    try {
      localStorage.setItem(k, ham)
    } catch {
      // Yer yoksa birleşen kayıtlar bu cihaza yazılamaz; bulutta durur.
    }
  },
}

export function izinVarMi(kimlik: KimlikSaglayici, uid: string): boolean {
  const k = kimlik.mevcut()
  return k?.uid === uid && cevrimiciKullanilabilirMi(k, kimlik.epostaDogrulandiMi()) && rizaGecerliMi(yerelRizaDeposu.oku(uid))
}

/**
 * Buluttaki yedek kendiliğinden birleşir; ekranlar veriyi açılışta okuduğu
 * için sonra sayfa yenilenir (dosyadan yedek geri yüklemedeki gibi). Kurulum,
 * açılış animasyonu ya da tanıtım sürerken yenileme bitene kadar beklenir
 * (`yenilemeKapisi`); yoksa kullanıcı turun ortasında başa atılıyordu.
 */
const OTOMATIK_BIRLESTIRME: OtomatikBirlestirme = {
  uygulayici: async () => (await import('./yerel-uygula')).varsayilanYerelUygulayici(),
  birlesti: () => yenilemeKapisi.iste(() => window.location.reload()),
}

export async function senkronuBaslat(kimlik: KimlikSaglayici, uid: string): Promise<boolean> {
  if (!izinVarMi(kimlik, uid)) return false
  if (senkronYoneticisi().aktifUid() === uid) return true
  const depo = await bulutDepoAl(uid)
  if (!depo || !izinVarMi(kimlik, uid)) return false
  const durumDeposu = yerelDurumDeposu()
  const motor = new SenkronMotoru({
    uid,
    depo,
    yerel: tarayiciYerel,
    durumDeposu,
    izinVar: () => izinVarMi(kimlik, uid),
    // Belge adı ve boyu; içerik ve kimlik yok (plan §8.8).
    uyar: (m) => console.warn(`[bulut] ${m}`),
  })
  const d = motor.durum()
  d.aktif = true
  durumDeposu.yaz(d)
  senkronYoneticisi().baslat(motor, uid, OTOMATIK_BIRLESTIRME)
  return true
}

/** Çıkışta: senkron durur ve arka plan bir sonraki açılışta başlamaz (kuyruk durumu kalır). */
export function senkronuDurdur(): void {
  senkronYoneticisi().durdur()
  const depo = yerelDurumDeposu()
  const d = depo.oku()
  if (d) depo.yaz({ ...d, aktif: false })
}

/** Hesap silindi: senkron durumu tamamen silinir. */
export function senkronDurumunuSil(): void {
  senkronYoneticisi().durdur()
  yerelDurumDeposu().temizle()
}

/**
 * Kurulumda giriş + rıza tamamlandı: senkron hemen BAŞLAMAZ (otomatik
 * birleştirme sayfayı yenileyip kurulumu yarıda keserdi), yalnız arka plan
 * başlatıcısı kurulum bitince başlatsın diye işaretlenir.
 */
export function senkronuIsaretle(uid: string): void {
  const depo = yerelDurumDeposu()
  const d = depo.oku()
  depo.yaz(d && d.uid === uid ? { ...d, aktif: true } : bosDurum(uid, gunAnahtari(Date.now())))
}

/** Arka planda başlatılacak hesap (son oturumda senkron açıktı); yoksa `null`. */
export function arkaPlanAdayi(): string | null {
  const d = yerelDurumDeposu().oku()
  return d?.aktif ? d.uid : null
}
