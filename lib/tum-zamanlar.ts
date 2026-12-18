import type { YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'
import { gunOzeti } from './hesap'
import { AY_ADLARI } from './ozet'
import { tariheYaz } from './utils'

/**
 * Sayfam'daki "Çalışma Takvimi" kartına dokununca açılan tüm zamanlar görünümü.
 * Yeni okuma yok: takvimin zaten kullandığı yerel veriden (`yerelOzetVerisiniOku`)
 * hesaplanır, günlük "soru" tanımı takvimle aynı (Soru Takibi + Soru Bankası,
 * `hafta-karti.ts`), süre Pomodoro dakikasıdır.
 */
export const TUM_ZAMANLAR_AY = 6

export type AyToplami = { kod: string; ad: string; soru: number; dakika: number }

export type TumZamanlar = {
  toplamSoru: number
  toplamDakika: number
  /** Soru ya da süre kaydı olan gün sayısı. */
  calisilanGun: number
  /** İlk kayıt günü (`YYYY-AA-GG`); hiç kayıt yoksa `null`. */
  ilkGun: string | null
  enYogunGun: { iso: string; soru: number } | null
  denemeSayisi: number
  /** Son `TUM_ZAMANLAR_AY` ay, eskiden yeniye; kayıtsız aylar da var. */
  aylar: AyToplami[]
}

export function tumZamanlariHesapla(veri: YerelOzetVerisi, bugunIso: string): TumZamanlar {
  const gunler = new Map<string, { soru: number; dakika: number }>()
  const gun = (iso: string) => {
    let g = gunler.get(iso)
    if (!g) gunler.set(iso, (g = { soru: 0, dakika: 0 }))
    return g
  }
  for (const k of veri.gunlukKayitlar) gun(k.tarih).soru += gunOzeti(k).toplam
  for (const [iso, n] of Object.entries(veri.soruSayaci)) if (n > 0) gun(iso).soru += n
  for (const s of veri.pomodoroGecmis) {
    // Gün yerel saate çevrilir (özet hesabıyla aynı).
    const d = new Date(s.baslangic)
    if (Number.isNaN(d.getTime())) continue
    gun(tariheYaz(d)).dakika += s.dakika || 0
  }

  let toplamSoru = 0
  let toplamDakika = 0
  let calisilanGun = 0
  let ilkGun: string | null = null
  let enYogunGun: TumZamanlar['enYogunGun'] = null
  for (const [iso, g] of gunler) {
    if (g.soru <= 0 && g.dakika <= 0) continue
    if (iso > bugunIso) continue
    toplamSoru += g.soru
    toplamDakika += g.dakika
    calisilanGun += 1
    if (ilkGun === null || iso < ilkGun) ilkGun = iso
    if (g.soru > 0 && (enYogunGun === null || g.soru > enYogunGun.soru)) enYogunGun = { iso, soru: g.soru }
  }

  const [yil, ay] = bugunIso.split('-').map(Number)
  const aylar: AyToplami[] = Array.from({ length: TUM_ZAMANLAR_AY }, (_, i) => {
    const d = new Date(yil!, ay! - 1 - (TUM_ZAMANLAR_AY - 1 - i), 1)
    const kod = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    return { kod, ad: AY_ADLARI[d.getMonth()]!, soru: 0, dakika: 0 }
  })
  for (const [iso, g] of gunler) {
    if (iso > bugunIso) continue
    const a = aylar.find((x) => iso.startsWith(x.kod))
    if (a) {
      a.soru += g.soru
      a.dakika += g.dakika
    }
  }

  return { toplamSoru, toplamDakika, calisilanGun, ilkGun, enYogunGun, denemeSayisi: veri.denemeler.length, aylar }
}
