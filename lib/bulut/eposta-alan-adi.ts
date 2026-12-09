/**
 * Hesap açmadan önce e-posta alan adı denetimi (DNS-over-HTTPS, Cloudflare).
 *
 * Neden: "gmial.com", "hotmial.com" gibi yazım hataları hesabı açtırıp
 * doğrulama e-postasını hiçbir yere göndermiyordu; öğrenci doğrulama kartında
 * takılı kalıyordu. Alan adının e-posta alabilen bir sunucusu (MX) var mı diye
 * bakılır; MX yoksa A kaydına bakılır (RFC 5321 §5.1: MX yoksa A kaydı
 * örtük e-posta sunucusudur).
 *
 * Gizlilik: yalnız `@` sonrası alan adı gönderilir, e-postanın kendisi asla.
 * Ağ hatası, zaman aşımı ya da belirsiz DNS cevabı kaydı ENGELLEMEZ
 * (fail-open): son kapı zaten doğrulama e-postası. Ağ istisnası olarak
 * `docs/kurallar/ag-ve-gizlilik.md` 6. maddede yazılı.
 */

export const DOH_ADRESI = 'https://cloudflare-dns.com/dns-query'
export const ALAN_ADI_ZAMAN_ASIMI_MS = 4000

/** `gecersiz` yalnız DNS kesin "yok" dediğinde; öbür her durum `bilinmiyor` (engellemez). */
export type AlanAdiSonucu = 'gecerli' | 'gecersiz' | 'bilinmiyor'

/** DNS kayıt türleri (RFC 1035): A = 1, MX = 15. */
const TUR_A = 1
const TUR_MX = 15
/** DNS cevap kodları: 0 = NOERROR, 3 = NXDOMAIN (alan adı yok). */
const DURUM_TAMAM = 0
const DURUM_YOK = 3

type DohCevabi = { Status?: number; Answer?: Array<{ type?: number; data?: string }> }

/** E-postadan küçük harf alan adı; biçim bozuksa `null`. */
export function alanAdiAl(eposta: string): string | null {
  const t = eposta.trim().toLowerCase()
  const at = t.lastIndexOf('@')
  if (at <= 0) return null
  const alan = t.slice(at + 1).replace(/\.$/, '')
  // Etiketler harf/rakam/tire; en az bir nokta; uzunluk sınırı RFC 1035.
  if (alan.length < 3 || alan.length > 253 || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(alan)) return null
  return alan
}

type Getir = (adres: string, ayar: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{ ok: boolean; json: () => Promise<unknown> }>

async function sor(getir: Getir, alan: string, tur: 'MX' | 'A', signal: AbortSignal): Promise<DohCevabi | null> {
  const adres = `${DOH_ADRESI}?name=${encodeURIComponent(alan)}&type=${tur}`
  const yanit = await getir(adres, { headers: { accept: 'application/dns-json' }, signal })
  if (!yanit.ok) return null
  const veri = (await yanit.json()) as DohCevabi
  return veri && typeof veri === 'object' && typeof veri.Status === 'number' ? veri : null
}

/** Cevapta istenen türde (CNAME zinciri hariç) kayıt var mı. */
function kayitVar(c: DohCevabi, tur: number): boolean {
  return (c.Answer ?? []).some((k) => {
    if (k.type !== tur) return false
    // "Null MX" (RFC 7505: `0 .`) alan adının e-posta almadığını açıkça söyler.
    if (tur === TUR_MX && /^\s*\d+\s+\.?\s*$/.test(k.data ?? '')) return false
    return true
  })
}

function nullMxVar(c: DohCevabi): boolean {
  return (c.Answer ?? []).some((k) => k.type === TUR_MX && /^\s*\d+\s+\.?\s*$/.test(k.data ?? ''))
}

/**
 * Alan adı e-posta alabiliyor mu. Saf (ağ `getir` ile verilir), testli.
 * Biçimi bozuk e-posta `bilinmiyor` döner: biçim denetimi formun işi.
 */
export async function alanAdiDenetle(
  eposta: string,
  secenek: { getir?: Getir; zamanAsimiMs?: number } = {},
): Promise<AlanAdiSonucu> {
  const alan = alanAdiAl(eposta)
  if (!alan) return 'bilinmiyor'
  const getir = secenek.getir ?? (globalThis.fetch as unknown as Getir | undefined)
  if (!getir) return 'bilinmiyor'
  const denetci = new AbortController()
  const zaman = setTimeout(() => denetci.abort(), secenek.zamanAsimiMs ?? ALAN_ADI_ZAMAN_ASIMI_MS)
  try {
    const mx = await sor(getir, alan, 'MX', denetci.signal)
    if (!mx) return 'bilinmiyor'
    if (mx.Status === DURUM_YOK) return 'gecersiz'
    if (mx.Status !== DURUM_TAMAM) return 'bilinmiyor'
    if (kayitVar(mx, TUR_MX)) return 'gecerli'
    if (nullMxVar(mx)) return 'gecersiz'
    const a = await sor(getir, alan, 'A', denetci.signal)
    if (!a) return 'bilinmiyor'
    if (a.Status === DURUM_YOK) return 'gecersiz'
    if (a.Status !== DURUM_TAMAM) return 'bilinmiyor'
    return kayitVar(a, TUR_A) ? 'gecerli' : 'gecersiz'
  } catch {
    // Çevrimdışı, CORS, zaman aşımı: engelleme.
    return 'bilinmiyor'
  } finally {
    clearTimeout(zaman)
  }
}

export const GECERSIZ_EPOSTA_METNI = 'Bu e-posta adresi geçerli görünmüyor.'
