import { ANAHTARLAR, ayarlariNormalize, depo } from '../../depo'
import type { Deneme, GunlukKayit, KazanilanRozet, OyunKayitlari, OyunTurKaydi, PomodoroSeans, Sablon } from '../../types'
import type { YerelOzetVerisi } from './ozet-hesap'
import { sayaciCoz } from './soru-sayaci'
import { sablonlariBirlestir } from '../../sablonlar'
import { vitrinRozetleri } from '../../rozet-vitrini'

/**
 * Özetin dayandığı yerel veriyi `localStorage`tan okur (yalnız okur). Bozuk
 * kayıt özeti bozmasın: her liste dizi değilse boş sayılır.
 */
const dizi = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])

export function yerelOzetVerisiniOku(): YerelOzetVerisi {
  const oyunlarHam = depo.oku<unknown>(ANAHTARLAR.oyunlar, {})
  const ayarlar = ayarlariNormalize(depo.oku(ANAHTARLAR.ayarlar, null))
  const rozetler = dizi<KazanilanRozet>(depo.oku(ANAHTARLAR.rozetler, []))
  return {
    gunlukKayitlar: dizi<GunlukKayit>(depo.oku(ANAHTARLAR.gunlukKayitlar, [])),
    soruSayaci: sayaciCoz(depo.oku<unknown>(ANAHTARLAR.soruSayaci, {})),
    oyunGecmisi: dizi<OyunTurKaydi>(depo.oku(ANAHTARLAR.oyunGecmisi, [])),
    pomodoroGecmis: dizi<PomodoroSeans>(depo.oku(ANAHTARLAR.pomodoroGecmis, [])),
    oyunlar: oyunlarHam && typeof oyunlarHam === 'object' && !Array.isArray(oyunlarHam) ? (oyunlarHam as OyunKayitlari) : {},
    rozetSayisi: rozetler.length,
    gunlukHedef: ayarlar.gunlukHedef,
    denemeler: dizi<Deneme>(depo.oku(ANAHTARLAR.denemeler, [])),
    // Depoda yalnız kullanıcının kendi şablonları durur; hazır TYT/AYT
    // şablonları koddan gelir. Birleştirilmezse hazır şablonla girilen
    // denemelerin türü bulunamaz ve netler özete hiç girmez (2026-12-16 hatası).
    sablonlar: sablonlariBirlestir(dizi<Sablon>(depo.oku(ANAHTARLAR.sablonlar, []))),
    denemePaylas: ayarlar.denemePaylas,
    profilResmi: ayarlar.profilResmi,
    vitrin: vitrinRozetleri(ayarlar.sergilenenRozetler, rozetler).map((r) => r.id),
  }
}
