import { ANAHTARLAR } from './depo'
import type { MaskotPozu } from './maskot'

/**
 * Ana sayfadaki "Bugün ne çözdün?" kartının tavşanları ve örnek cümleleri.
 * Yalnız başı çubuğun arkasından görününce de okunan pozlar (kullanıcı seçti).
 */
export const ANLAT_POZLARI: readonly { poz: MaskotPozu; ornek: string }[] = [
  { poz: 'kucak-acan', ornek: '40 matematik, 5 yanlış' },
  { poz: 'megafonlu', ornek: '30 paragraf, 3 yanlış' },
  { poz: 'durbunlu', ornek: '20 fizik, hepsi doğru' },
  { poz: 'kupali', ornek: '50 problem, 8 yanlış' },
  { poz: 'el-sallayan', ornek: '25 kimya, 4 yanlış' },
  { poz: 'alkislayan', ornek: '35 biyoloji, 6 yanlış' },
]

/** Kayıtlı sıradan bir sonraki; kayıt yoksa ya da bozuksa baştan. */
export function sonrakiAnlatSirasi(kayit: string | null): number {
  const onceki = kayit === null || kayit === '' ? NaN : Number(kayit)
  if (!Number.isInteger(onceki) || onceki < 0) return 0
  return (onceki + 1) % ANLAT_POZLARI.length
}

/**
 * Sırayı ilerletir ve yenisini verir. Rastgele değil sırayla: rastgele seçim
 * arada aynı tavşanı üst üste getirir, "değişmedi" gibi dururdu.
 */
export function anlatSirasiniIlerlet(): number {
  try {
    const sira = sonrakiAnlatSirasi(localStorage.getItem(ANAHTARLAR.anlatPozu))
    localStorage.setItem(ANAHTARLAR.anlatPozu, String(sira))
    return sira
  } catch {
    return 0
  }
}
