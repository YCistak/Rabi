import type { Deneme, GunlukKayit, OyunKayitlari, OyunTurKaydi, PomodoroSeans, Sablon } from '../../types'
import { gunKaydir, tariheCevir, tariheYaz } from '../../utils'
import { denemeOzeti, gunOzeti, tarihSirala } from '../../hesap'
import { hedefSerisi } from '../../gunun-hali'
import type { GunOzeti, HaftalikOzet, OyunRekoru, OzetGirdisi, PaylasilanDeneme } from '../arayuzler/arkadas'
import { DENEME_NET_EN_COK, DENEME_NOKTA_EN_COK, GUN_ALANLARI, GUN_TAVANLARI, OYUN_KIMLIKLERI_KURAL, REKOR_EN_COK, REKOR_EN_SAYI, ROZET_EN_COK, SERI_EN_COK } from '../sozlesme/arkadas-yollar'
import type { SoruSayaci } from './soru-sayaci'
import { profilResmiBicimiGecerli } from '../../profil-resmi'

/**
 * Arkadaş özetinin hesabı — saf, yerel veriden. Sunucu yok: Rules yalnız
 * gönderilen sayılara tavan koyar (plan §4.2), bu yüzden burada da aynı
 * tavanlarla kırpılır (kırpılmış değer kuraldan geçer).
 *
 * Elle girilen Soru Takibi sıralamaya KATILIR (kullanıcı kararı); Soru
 * Takibi, Soru Bankası ve oyunda cevaplanan soru ayrı alanlardır, toplamı
 * görüntü katmanı alır.
 */

export type YerelOzetVerisi = {
  gunlukKayitlar: GunlukKayit[]
  soruSayaci: SoruSayaci
  oyunGecmisi: OyunTurKaydi[]
  pomodoroGecmis: PomodoroSeans[]
  oyunlar: OyunKayitlari
  /** Kazanılmış rozet sayısı (`rabi-rozetler` uzunluğu). */
  rozetSayisi: number
  gunlukHedef: number
  /** Deneme netleri yalnız `denemePaylas` açıksa özete girer. */
  denemeler: Deneme[]
  sablonlar: Sablon[]
  /** Ayarlar → "Deneme netlerim" (varsayılan açık, `Ayarlar.denemePaylas`). */
  denemePaylas: boolean
  /** Ayarlar → profil resmi; seçilmediyse `null`. */
  profilResmi?: string | null
  /** Sergilenen rozet kimlikleri (kazanılmış olanlar). */
  vitrin?: string[]
}

const bosGun = (): GunOzeti => ({ st: 0, sb: 0, oy: 0, pdk: 0, pad: 0, tur: 0, osn: 0 })

const kirp = (n: number, tavan: number): number => (Number.isFinite(n) ? Math.min(tavan, Math.max(0, Math.round(n))) : 0)

/** Verilen günün haftasının Pazartesi'si (`YYYY-AA-GG`). Hafta Pazartesi başlar. */
export function haftaKodu(gun: string): string {
  const fark = (tariheCevir(gun).getDay() + 6) % 7
  return gunKaydir(gun, -fark)
}

/** Haftanın yedi günü, Pazartesi'den. */
export function haftaGunleri(kod: string): string[] {
  return Array.from({ length: 7 }, (_, i) => gunKaydir(kod, i))
}

/** Geçen hafta kodu. */
export const oncekiHafta = (kod: string): string => gunKaydir(kod, -7)

export function haftalikOzetHesapla(veri: YerelOzetVerisi, bugunIso: string, uid: string): OzetGirdisi {
  const kod = haftaKodu(bugunIso)
  const gunler = haftaGunleri(kod)
  const indeks = new Map(gunler.map((g, i) => [g, i]))
  const hafta: GunOzeti[] = gunler.map(bosGun)

  for (const k of veri.gunlukKayitlar) {
    const i = indeks.get(k.tarih)
    if (i !== undefined) hafta[i].st += gunOzeti(k).toplam
  }
  for (const [g, n] of Object.entries(veri.soruSayaci)) {
    const i = indeks.get(g)
    if (i !== undefined) hafta[i].sb += n
  }
  for (const t of veri.oyunGecmisi) {
    const i = indeks.get(t.tarih)
    if (i === undefined) continue
    // Eski kayıtlarda `yanlis` yok; yalnız doğru sayılır (isabeti şişirmez, toplamı eksik bırakır).
    hafta[i].oy += (t.dogru || 0) + (t.yanlis ?? 0)
    hafta[i].tur += 1
    hafta[i].osn += t.saniye || 0
  }
  for (const s of veri.pomodoroGecmis) {
    // Gün yerel saate çevrilerek bulunur (UTC damgasının ilk 10 hanesi gece seansını kaydırır).
    const d = new Date(s.baslangic)
    if (Number.isNaN(d.getTime())) continue
    const i = indeks.get(tariheYaz(d))
    if (i === undefined) continue
    hafta[i].pdk += s.dakika || 0
    hafta[i].pad += 1
  }
  for (const g of hafta) for (const a of GUN_ALANLARI) g[a] = kirp(g[a], GUN_TAVANLARI[a])

  // Seri: dünle biten hedef serisi + bugün hedefe ulaştıysa bir gün.
  const bugunToplam = gunOzeti(veri.gunlukKayitlar.find((k) => k.tarih === bugunIso)).toplam
  const seri =
    veri.gunlukHedef > 0
      ? hedefSerisi(veri.gunlukKayitlar, bugunIso, veri.gunlukHedef) + (bugunToplam >= veri.gunlukHedef ? 1 : 0)
      : 0

  const adaylar: OyunRekoru[] = []
  for (const id of OYUN_KIMLIKLERI_KURAL) {
    const r = veri.oyunlar[id as keyof OyunKayitlari]?.enIyiDogru
    if (typeof r === 'number' && r > 0) adaylar.push({ oyun: id, dogru: kirp(r, REKOR_EN_COK) })
  }
  const rekorlar = enIyiRekorlar(adaylar)
  const denemeler = veri.denemePaylas ? paylasilanDenemeler(veri.denemeler, veri.sablonlar) : []

  return {
    uid,
    haftaKodu: kod,
    baslangic: tariheCevir(kod).getTime(),
    gunler: hafta,
    rozetSayisi: kirp(veri.rozetSayisi, ROZET_EN_COK),
    seri: kirp(seri, SERI_EN_COK),
    rekorlar,
    ...(denemeler.length > 0 ? { denemeler } : {}),
    ...(profilResmiBicimiGecerli(veri.profilResmi) ? { resim: veri.profilResmi } : {}),
    ...(veri.vitrin && veri.vitrin.length > 0 ? { vitrin: veri.vitrin } : {}),
  }
}

/**
 * Arkadaşla paylaşılan netler: tür başına (TYT, AYT) son girilen denemenin
 * şablonundaki son en çok 6 deneme. Şablonlar karışmaz (AYT Sayısal ile EA
 * netleri aynı çizgiye girmez); ders netleri ve deneme adı gitmez.
 */
export function paylasilanDenemeler(denemeler: readonly Deneme[], sablonlar: readonly Sablon[]): PaylasilanDeneme[] {
  const sonuc: PaylasilanDeneme[] = []
  for (const tur of ['tyt', 'ayt'] as const) {
    const turunkiler = tarihSirala(denemeler.filter((d) => sablonlar.find((s) => s.id === d.sablonId)?.tur === tur))
    const son = turunkiler[turunkiler.length - 1]
    if (!son) continue
    const sablon = sablonlar.find((s) => s.id === son.sablonId)!
    const noktalar = turunkiler
      .filter((d) => d.sablonId === sablon.id && /^20\d{2}-\d{2}-\d{2}$/.test(d.tarih))
      .slice(-DENEME_NOKTA_EN_COK)
      .map((d) => {
        const net = denemeOzeti(d, sablon).toplamNet
        return { iso: d.tarih, net: Number.isFinite(net) ? Math.max(-DENEME_NET_EN_COK, Math.min(DENEME_NET_EN_COK, Math.round(net * 100) / 100)) : 0 }
      })
    if (noktalar.length > 0) sonuc.push({ tur, noktalar })
  }
  return sonuc
}

/** Büyükten küçüğe en çok `REKOR_EN_SAYI` rekor; eşitlikte oyun kimliğine göre kararlı. */
export function enIyiRekorlar(liste: OyunRekoru[]): OyunRekoru[] {
  const en = new Map<string, number>()
  for (const r of liste) en.set(r.oyun, Math.max(en.get(r.oyun) ?? 0, r.dogru))
  return [...en]
    .map(([oyun, dogru]) => ({ oyun, dogru }))
    .sort((a, b) => b.dogru - a.dogru || a.oyun.localeCompare(b.oyun))
    .slice(0, REKOR_EN_SAYI)
}

/** İçerik karması: değişmediyse yazma (Spark yazma bütçesi). */
export function ozetImzasi(o: OzetGirdisi): string {
  return JSON.stringify([
    o.haftaKodu,
    o.gunler.map((g) => GUN_ALANLARI.map((a) => g[a])),
    o.rozetSayisi,
    o.seri,
    o.rekorlar.map((r) => [r.oyun, r.dogru]),
    o.denemeler ?? null,
    o.resim ?? null,
    o.vitrin ?? null,
  ])
}

/**
 * Bulutaki özetle yeniyi gün gün `max` ile birleştirir: başka telefonun eksik
 * verisi daha yüksek sayıyı ezmesin. Bedeli: yerelde silinen kayıt sayıyı
 * düşürmez (sıralama yalnız artar; kabul edilmiş, plan §4.2 dürüst sınır).
 */
export function ozetleriBirlestir(eski: OzetGirdisi | null, yeni: OzetGirdisi): OzetGirdisi {
  if (!eski || eski.haftaKodu !== yeni.haftaKodu) return yeni
  const gunler = yeni.gunler.map((g, i) => {
    const e = eski.gunler[i]
    if (!e) return g
    const s = bosGun()
    for (const a of GUN_ALANLARI) s[a] = Math.max(g[a], e[a])
    return s
  })
  // Rekor yalnız artar: iki listeden oyun başına büyüğü, sonra en iyi 3.
  const rekorlar = enIyiRekorlar([...eski.rekorlar, ...yeni.rekorlar])
  return {
    ...yeni,
    gunler,
    rozetSayisi: Math.max(eski.rozetSayisi, yeni.rozetSayisi),
    seri: yeni.seri,
    rekorlar,
    // Netler birleştirilmez: son yazan cihazın listesi geçer; anahtar
    // kapatılınca alan düşer (yazım belgeyi bütün olarak değiştirir).
    denemeler: yeni.denemeler,
    // Resim de son yazanınki: kaldırılınca alan düşer.
    resim: yeni.resim,
  }
}

// --- Sıralama ---------------------------------------------------------------

export type Metrik = 'soru' | 'pomodoro' | 'oyun' | 'seri' | 'rozet'

export const METRIK_ADLARI: Record<Metrik, string> = {
  soru: 'Çözülen soru',
  pomodoro: 'Pomodoro (dk)',
  oyun: 'Oyunda cevap',
  seri: 'Seri (gün)',
  rozet: 'Rozet',
}

const topla = (o: HaftalikOzet, a: keyof GunOzeti): number => o.gunler.reduce((t, g) => t + g[a], 0)

/** Haftalık toplamlar (kartta gösterilir). */
export function haftalikToplamlar(o: HaftalikOzet) {
  return {
    soruTakip: topla(o, 'st'),
    soruBanka: topla(o, 'sb'),
    oyunSoru: topla(o, 'oy'),
    soru: topla(o, 'st') + topla(o, 'sb'),
    pomodoroDk: topla(o, 'pdk'),
    pomodoroAdet: topla(o, 'pad'),
    oyunTur: topla(o, 'tur'),
    oyunSn: topla(o, 'osn'),
  }
}

/**
 * Sıralamada "çözülen soru" = Soru Takibi + Soru Bankası (oyunda cevaplanan
 * ayrı metrik: oyun soruları çok hızlı çözüldüğü için toplansa sıralamayı
 * ezerdi).
 */
export function metrikDegeri(o: HaftalikOzet, m: Metrik): number {
  const t = haftalikToplamlar(o)
  switch (m) {
    case 'soru':
      return t.soru
    case 'pomodoro':
      return t.pomodoroDk
    case 'oyun':
      return t.oyunSoru
    case 'seri':
      return o.seri
    case 'rozet':
      return o.rozetSayisi
  }
}

export type SiraSatiri = { ozet: HaftalikOzet; deger: number; sira: number; ben: boolean }

/** Büyükten küçüğe; eşitlikte aynı sıra (1-1-3), sonra ada göre kararlı. */
export function siralamaKur(ozetler: HaftalikOzet[], m: Metrik, benimUid: string): SiraSatiri[] {
  const satirlar = ozetler
    .map((ozet) => ({ ozet, deger: metrikDegeri(ozet, m) }))
    .sort((a, b) => b.deger - a.deger || a.ozet.kullaniciAdi.localeCompare(b.ozet.kullaniciAdi, 'tr'))
  let sira = 0
  let onceki = Number.NaN
  return satirlar.map((s, i) => {
    if (s.deger !== onceki) {
      sira = i + 1
      onceki = s.deger
    }
    return { ...s, sira, ben: s.ozet.uid === benimUid }
  })
}

/**
 * Rules'taki özet denetiminin istemci karşılığı (bellek adapter'ı ve yazmadan
 * önce hızlı ret için): her sayı tamsayı ve tavan içinde. Rules asıl kapıdır.
 */
export function ozetGecerliMi(o: OzetGirdisi): boolean {
  const sayi = (n: unknown, tavan: number) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= tavan
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.haftaKodu) || o.gunler.length !== 7) return false
  if (!sayi(o.rozetSayisi, ROZET_EN_COK) || !sayi(o.seri, SERI_EN_COK)) return false
  for (const g of o.gunler) for (const a of GUN_ALANLARI) if (!sayi(g[a], GUN_TAVANLARI[a])) return false
  const izinli = new Set<string>(OYUN_KIMLIKLERI_KURAL)
  if (!(o.rekorlar.length <= REKOR_EN_SAYI && o.rekorlar.every((r) => izinli.has(r.oyun) && sayi(r.dogru, REKOR_EN_COK)))) return false
  if (o.resim !== undefined && !profilResmiBicimiGecerli(o.resim)) return false
  if (o.denemeler === undefined) return true
  return (
    o.denemeler.length <= 2 &&
    o.denemeler.every(
      (d) =>
        (d.tur === 'tyt' || d.tur === 'ayt') &&
        d.noktalar.length >= 1 &&
        d.noktalar.length <= DENEME_NOKTA_EN_COK &&
        d.noktalar.every((n) => /^20\d{2}-\d{2}-\d{2}$/.test(n.iso) && Number.isFinite(n.net) && Math.abs(n.net) <= DENEME_NET_EN_COK),
    )
  )
}
