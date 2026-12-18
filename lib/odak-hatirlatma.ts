/*
  Odak koruması hatırlatması (kullanıcı istedi, 2026-12-16).

  Koruma kapalıyken Pomodoro'ya girilince arada bir nazik bir hatırlatma çıkar; amaç
  açtırmak, rahatsız etmek değil. Kural: her 3. girişte bir ve **günde en fazla bir kez**;
  "Bir daha gösterme" kalıcı susturur. Sayaç cihaza özgü yerel kayıtta durur (buluta
  gitmez, ayarlara karışmaz). Karar saf; depoya dokunan kısım aşağıda ayrı.
*/

export const HATIRLATMA_ANAHTARI = 'rabi-odak-hatirlatma-v1'

/** Her kaç girişte bir hatırlatılır. */
export const HATIRLATMA_ARALIGI = 3

export type HatirlatmaDurumu = {
  /** Koruma kapalıyken sayılan Pomodoro girişleri. */
  giris: number
  /** Son gösterildiği gün (YYYY-AA-GG); yoksa `null`. */
  sonGosterim: string | null
  /** "Bir daha gösterme" denildi mi. */
  susturuldu: boolean
}

export const BOS_HATIRLATMA: HatirlatmaDurumu = { giris: 0, sonGosterim: null, susturuldu: false }

/** Bozuk ya da eksik kaydı güvenli duruma çevirir. */
export function hatirlatmaNormalize(ham: unknown): HatirlatmaDurumu {
  if (typeof ham !== 'object' || ham === null) return { ...BOS_HATIRLATMA }
  const o = ham as Record<string, unknown>
  const giris = typeof o.giris === 'number' && Number.isFinite(o.giris) && o.giris >= 0 ? Math.floor(o.giris) : 0
  const sonGosterim = typeof o.sonGosterim === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.sonGosterim) ? o.sonGosterim : null
  return { giris, sonGosterim, susturuldu: o.susturuldu === true }
}

/**
 * Bir Pomodoro girişi: sayacı bir artırır, bu girişte hatırlatma çıksın mı söyler.
 * Yalnız koruma **kapalıyken** çağrılır (açıkken giriş sayılmaz).
 */
export function hatirlatmaGirisi(durum: HatirlatmaDurumu, bugunIso: string): { goster: boolean; yeni: HatirlatmaDurumu } {
  if (durum.susturuldu) return { goster: false, yeni: durum }
  const giris = durum.giris + 1
  const sira = giris % HATIRLATMA_ARALIGI === 0
  const bugunGosterildi = durum.sonGosterim === bugunIso
  if (sira && !bugunGosterildi) return { goster: true, yeni: { ...durum, giris, sonGosterim: bugunIso } }
  return { goster: false, yeni: { ...durum, giris } }
}

export function hatirlatmaSustur(durum: HatirlatmaDurumu): HatirlatmaDurumu {
  return { ...durum, susturuldu: true }
}

export function hatirlatmaOku(depo: Pick<Storage, 'getItem'> = localStorage): HatirlatmaDurumu {
  try {
    return hatirlatmaNormalize(JSON.parse(depo.getItem(HATIRLATMA_ANAHTARI) ?? 'null'))
  } catch {
    return { ...BOS_HATIRLATMA }
  }
}

export function hatirlatmaYaz(durum: HatirlatmaDurumu, depo: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    depo.setItem(HATIRLATMA_ANAHTARI, JSON.stringify(durum))
  } catch {
    // Yer yoksa hatırlatma sayacı ilerlemez; uygulamayı bozmaz.
  }
}
