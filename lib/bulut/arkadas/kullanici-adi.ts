import { AD_DEGISIM_BEKLEME_GUN, AD_EN_AZ, AD_EN_COK } from '../sozlesme/arkadas-yollar'
import { YASAKLI_KOK, YASAKLI_TAM } from './yasakli'

/**
 * Kullanıcı adı doğrulaması (kullanıcı kendisi seçer).
 *
 * Karar — Türkçe karakterler ASCII'ye KATLANIR (ç→c, ğ→g, ı/İ→i, ö→o, ş→s,
 * ü→u) ve ad küçük harfe çevrilir; saklanan ve benzersizlik için kullanılan
 * biçim budur. Gerekçe: (1) `cagri` ile `çağrı` ya da `Ali` ile `ali` ayrı
 * kullanıcı sayılırsa taklit kolaylaşır; (2) Rules'taki regex ve belge
 * kimliği (`kullanici_adlari/{ad}`) tek bir sade alfabeyle denetlenir;
 * (3) ekranda okunan ile yazılan arasında klavye farkı kalmaz.
 * Kullanıcıya katlanmış hâl yazarken gösterilir.
 *
 * İzinli karakterler: a-z, 0-9, alt çizgi, nokta. Baş ve son harf harf/rakam;
 * art arda nokta yok. Rules aynı kalıbı tekrarlar (`firestore.rules`).
 */

const KATLAMA: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

/** Türkçe duyarlı küçük harf + ASCII katlama. Başındaki/sonundaki boşluk atılır. */
export function adiKatla(ham: string): string {
  const kucuk = ham.normalize('NFC').replace(/\u0307/g, '').trim().replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
  return Array.from(kucuk, (h) => KATLAMA[h] ?? h).join('')
}

/** Rules'taki kalıpla aynı (biçim). */
export const AD_DESENI = /^[a-z0-9][a-z0-9_.]{1,18}[a-z0-9]$/

export type AdHatasi =
  | 'kisa'
  | 'uzun'
  | 'karakter'
  | 'bicim'
  | 'kisisel'
  | 'telefon'
  | 'yasakli'

export const AD_HATA_METINLERI: Record<AdHatasi, string> = {
  kisa: `Kullanıcı adı en az ${AD_EN_AZ} karakter olmalı.`,
  uzun: `Kullanıcı adı en çok ${AD_EN_COK} karakter olabilir.`,
  karakter: 'Yalnız harf, rakam, alt çizgi (_) ve nokta (.) kullanabilirsin. Boşluk ve özel işaret yok.',
  bicim: 'Ad harf ya da rakamla başlayıp bitmeli; art arda iki nokta olmaz.',
  kisisel: 'Adda e-posta, bağlantı ya da sosyal medya adı olmasın; kimliğin görünmesin.',
  telefon: 'Adda telefon numarası gibi uzun rakam dizisi olmasın.',
  yasakli: 'Bu ad uygun değil. Başka bir ad seç.',
}

export type AdSonucu = { tamam: true; ad: string } | { tamam: false; hata: AdHatasi; mesaj: string }

const hata = (h: AdHatasi): AdSonucu => ({ tamam: false, hata: h, mesaj: AD_HATA_METINLERI[h] })

/** Kişisel bilgi/bağlantı belirtileri: ham girdide aranır (katlamadan önce `@` görünsün). */
const KISISEL_DESEN =
  /@|https?|www|\.(?:com|net|org|tr|io|me|gg|ly|co|app|xyz|info)\b|(?:^|[^a-z])(?:wa|t)\.me|whatsapp|telegram|instagram|insta(?:gram)?[_.]|snapchat|snap[_.]|discord|tiktok|facebook|twitter/i

/** Okunuşu bozmadan "l33t" rakamlarını harfe çevirir (yasak söz denetimi için). */
function harfeCevir(ad: string): string {
  const harita: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', $: 's' }
  return Array.from(ad, (h) => harita[h] ?? h).join('')
}

/** Yasak söz içeriyor mu? `ad` katlanmış küçük harf olmalı. */
export function yasakliMi(ad: string): boolean {
  // Sözcük sınırları: `_`, `.` ve rakam öbekleri ayraçtır ("ali_amk_12").
  const sozcukler = ad.split(/[._]+|(?<=\D)(?=\d)|(?<=\d)(?=\D)/).filter(Boolean)
  const sozcukHarf = sozcukler.map(harfeCevir)
  for (const s of [...sozcukler, ...sozcukHarf]) {
    if (YASAKLI_TAM.includes(s)) return true
  }
  // Kök araması: ayraçlar kaldırılıp yan yana yazılmış hâlde ve l33t çözülmüş hâlde.
  const bitisik = ad.replace(/[._]/g, '')
  for (const aday of new Set([bitisik, harfeCevir(bitisik)])) {
    if (YASAKLI_KOK.some((k) => aday.includes(k))) return true
  }
  return false
}

/**
 * Ham girdiyi doğrular. Başarıda katlanmış (saklanacak) ad döner.
 * İstemci filtresidir; kurallar yalnız biçimi ve uzunluğu zorlar.
 */
export function kullaniciAdiniDogrula(ham: string): AdSonucu {
  const kirpik = ham.trim()
  if (KISISEL_DESEN.test(kirpik)) return hata('kisisel')
  const ad = adiKatla(kirpik)
  if (ad.length < AD_EN_AZ) return hata('kisa')
  if (ad.length > AD_EN_COK) return hata('uzun')
  if (!/^[a-z0-9_.]+$/.test(ad)) return hata('karakter')
  if (!AD_DESENI.test(ad) || ad.includes('..')) return hata('bicim')
  // Telefon: toplam rakam ≥ 7 (Rules yalnız ardışık 7'yi keser; istemci daha sıkı).
  if ((ad.match(/\d/g) ?? []).length >= 7) return hata('telefon')
  if (yasakliMi(ad)) return hata('yasakli')
  return { tamam: true, ad }
}

/** Ad değiştirme: en az bekleme dolmadan değişmez. `sonDegisim` epoch ms. */
export function adDegisimiKalanMs(sonDegisim: number | null, simdi: number): number {
  if (sonDegisim === null) return 0
  const bekleme = AD_DEGISIM_BEKLEME_GUN * 24 * 60 * 60 * 1000
  return Math.max(0, sonDegisim + bekleme - simdi)
}

/**
 * Kayıtlı addan (kurulumdaki "adın ne?") kullanıcı adı önerisi: Türkçe
 * harfler katlanır, boşluklar alt çizgi olur, izinsiz işaretler atılır.
 * Kurallara uymayan öneri verilmez (boş dizgi): öğrenci boş alana kendisi yazar.
 */
export function adOnerisi(kayitliAd: string): string {
  const aday = adiKatla(kayitliAd)
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/[_.]{2,}/g, '_')
    .replace(/^[_.]+|[_.]+$/g, '')
    .slice(0, AD_EN_COK)
    .replace(/[_.]+$/, '')
  const sonuc = kullaniciAdiniDogrula(aday)
  return sonuc.tamam ? sonuc.ad : ''
}
