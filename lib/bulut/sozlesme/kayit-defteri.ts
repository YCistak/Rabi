import { ANAHTARLAR, OYUN_GECMIS_SINIRI } from '../../depo'
import {
  gunKimligi,
  haritaBirlestir,
  kimligeGoreBirlestir,
  oyunGecmisiniBirlestir,
  oyunRekorlariniBirlestir,
  pomodoroKimligi,
  rozetleriBirlestir,
  soruBankasiniBirlestir,
  testleriBirlestir,
  varsayilanKimlik,
} from '../senkron/birlestir'

/**
 * Yerel anahtar → bulut belgesi eşlemesinin TEK kaydı (plan §2, §8.3).
 *
 * `ANAHTARLAR`daki her anahtar burada ya "gider" ya "gitmez" olarak yazılı
 * olmak zorunda: tip `Record<keyof typeof ANAHTARLAR, …>`, yani yeni bir yerel
 * anahtar eklenip buraya yazılmazsa derleme kırılır (varsayılan: gitmez,
 * plan §2 "listede olmayan anahtar gitmez").
 *
 * Fotoğraflar (IndexedDB) hiçbir anahtarda yok: buluta çıkmaz (karar B8).
 * Rıza kaydı (`rabi-cevrimici-riza`) `ANAHTARLAR`da değil, yani hiç gitmez.
 */

export type Gitmez = { bulutaGider: false; neden: string }

export type Gider = {
  bulutaGider: true
  /** İçeriğin güncel şema sürümü; göç zinciri `goc.ts`. */
  semaSurumu: number
  /** Liste mi (dizi), harita mı (nesne), tekil değer mi. */
  bicim: 'liste' | 'harita' | 'tekil'
  /** Yerel kaydı değiştirmeden buluta gidecek alanları seçer; geçersizse undefined. */
  bulutaHazirla?: (deger: unknown) => unknown
  /**
   * Yıla bölünen listelerde kaydın tarih dizgisi ('YYYY-…'); ilk dört hane yıl
   * olur. Okunamazsa kayıt 0 yılı (tarihsiz) belgesine gider (plan §3.3).
   */
  tarih?: (kayit: unknown) => unknown
  /** Her yüklemede buluttakiyle birleştirilir (yalnız eklenen listeler, plan §5.2). */
  yuklemedeBirlestir?: (yerel: unknown, bulut: unknown) => unknown
  /** Geri yüklemede birleştirme: kayıp olmasın; aynı kimlikte bu cihazdaki kalır. */
  geriYuklemedeBirlestir: (yerel: unknown, bulut: unknown) => unknown
}

export type DefterKaydi = Gider | Gitmez

type AnahtarAdi = keyof typeof ANAHTARLAR

function alan(ad: string) {
  return (k: unknown) => (typeof k === 'object' && k !== null ? (k as Record<string, unknown>)[ad] : undefined)
}

/** Liste: kimliğe göre birleşim, bu cihazdaki önce. */
const listeBirlesimi = (kimlik: (k: unknown) => string = varsayilanKimlik) => (yerel: unknown, bulut: unknown) =>
  kimligeGoreBirlestir(yerel, bulut, kimlik)

/** Tekil: geri yüklemede buluttaki kazanır (boşsa bu cihazdaki kalır). */
const bulutKazanir = (yerel: unknown, bulut: unknown) => (bulut === null || bulut === undefined ? yerel : bulut)

/**
 * Bu cihaza özgü ayar alanları: buluttan gelen değer yereldekini ezmez.
 * Tema ve ses tercihi her telefonda ayrı, bildirim izni cihaz başına verilir.
 * Yerelde alan yoksa buluttaki kalır.
 */
export const CIHAZA_OZGU_AYARLAR = ['tema', 'bildirimAcik', 'oyunSesi', 'oyunMuzigi', 'oyunMuzikTuru'] as const

/** Cihaz tercihleri yedek içeriğine ve değişim karmasına hiç girmemeli. */
function ayarlariBulutaHazirla(deger: unknown): unknown {
  if (typeof deger !== 'object' || deger === null || Array.isArray(deger)) return undefined
  const sonuc = { ...deger } as Record<string, unknown>
  for (const ad of CIHAZA_OZGU_AYARLAR) delete sonuc[ad]
  return sonuc
}

export function ayarlariBirlestir(yerel: unknown, bulut: unknown): unknown {
  const nesne = (d: unknown) => (typeof d === 'object' && d !== null && !Array.isArray(d) ? (d as Record<string, unknown>) : null)
  const y = nesne(yerel)
  const b = nesne(bulut)
  if (!b) return yerel
  if (!y) return bulut
  const sonuc: Record<string, unknown> = { ...b }
  for (const ad of CIHAZA_OZGU_AYARLAR) if (y[ad] !== undefined) sonuc[ad] = y[ad]
  // Bu cihazda kurulum bittiyse buluttaki "bitmedi" onu kuruluma geri sokmasın.
  if (y.kurulumTamamlandi === true) sonuc.kurulumTamamlandi = true
  // Buluttaki yedek davet kodundan eski olabilir: paylaşılmış link sayısını yitirmesin.
  if (y.davetKodu && !b.davetKodu) sonuc.davetKodu = y.davetKodu
  return sonuc
}

const gitmez = (neden: string): Gitmez => ({ bulutaGider: false, neden })

const CIHAZA_OZGU = 'Bu cihazdaki görünüm/tercih; başka telefona taşınmaz (depo.ts yorumu).'

/**
 * Defter tembel kurulur: modül düzeyinde işlev çağrısı (yan etki sayılır)
 * bayrak kapalı derlemede paketleyicinin bu dosyayı ayıklamasını engelliyordu.
 */
function defterOlustur(): Record<AnahtarAdi, DefterKaydi> {
  return {
  denemeler: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', tarih: alan('tarih'), geriYuklemedeBirlestir: listeBirlesimi() },
  // Denemelerin bağımlılığı: `Deneme.sablonId` özel şablona işaret edebilir.
  sablonlar: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  okulYillari: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  gunlukKayitlar: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', tarih: alan('tarih'), geriYuklemedeBirlestir: listeBirlesimi(gunKimligi) },
  devamsizlik: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  // Yalnız kayıt (ders, konu, not); fotoğrafı buluta çıkmaz. Fotoğrafı bu
  // cihazda olmayan kayıt geri yüklemede elenir (`yedegiUygula` kuralı).
  yanlisSorular: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', tarih: alan('tarih'), geriYuklemedeBirlestir: listeBirlesimi() },
  pomodoroAyar: { bulutaGider: true, semaSurumu: 1, bicim: 'tekil', geriYuklemedeBirlestir: bulutKazanir },
  pomodoroGecmis: {
    bulutaGider: true,
    semaSurumu: 1,
    bicim: 'liste',
    tarih: alan('baslangic'),
    yuklemedeBirlestir: (y, b) => kimligeGoreBirlestir(y, b, pomodoroKimligi),
    geriYuklemedeBirlestir: (y, b) => kimligeGoreBirlestir(y, b, pomodoroKimligi),
  },
  hedef: { bulutaGider: true, semaSurumu: 1, bicim: 'tekil', geriYuklemedeBirlestir: bulutKazanir },
  rozetler: {
    bulutaGider: true,
    semaSurumu: 1,
    bicim: 'liste',
    yuklemedeBirlestir: rozetleriBirlestir,
    geriYuklemedeBirlestir: rozetleriBirlestir,
  },
  oyunlar: { bulutaGider: true, semaSurumu: 1, bicim: 'harita', geriYuklemedeBirlestir: oyunRekorlariniBirlestir },
  oyunGecmisi: {
    bulutaGider: true,
    semaSurumu: 1,
    bicim: 'liste',
    yuklemedeBirlestir: (y, b) => oyunGecmisiniBirlestir(y, b, OYUN_GECMIS_SINIRI),
    geriYuklemedeBirlestir: (y, b) => oyunGecmisiniBirlestir(y, b, OYUN_GECMIS_SINIRI),
  },
  tytIlerleme: gitmez('TYT mini oyunlarının bu cihazdaki konu ustalığı.'),
  soruGecmisi: gitmez('Oyunlarda yakın zamanda sorulanlar; geçici tekrar önleme listesi.'),
  oyunBankasi: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  bankaDusen: {
    bulutaGider: true,
    semaSurumu: 1,
    bicim: 'tekil',
    // Sayaç yalnız artar: büyüğü kalır.
    geriYuklemedeBirlestir: (y, b) => Math.max(Number(y) || 0, Number(b) || 0),
  },
  konuIlerleme: { bulutaGider: true, semaSurumu: 1, bicim: 'harita', geriYuklemedeBirlestir: haritaBirlestir },
  bilinmeyenKartlar: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  kaynakTakibi: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  soruBankasi: { bulutaGider: true, semaSurumu: 1, bicim: 'harita', geriYuklemedeBirlestir: soruBankasiniBirlestir },
  soruBankasiTestleri: { bulutaGider: true, semaSurumu: 1, bicim: 'harita', geriYuklemedeBirlestir: testleriBirlestir },
  soruBankasiTercihi: gitmez(CIHAZA_OZGU),
  soruBankasiOturumlari: gitmez('Yarım test kaydı; test bitince silinen geçici kayıt.'),
  // Yıldızlar yedeğe de henüz girmiyor (depo.ts yorumu); bulut eşlemesi yedek biçimiyle birlikte ayrı bir işte.
  soruBankasiYildizlari: gitmez('Henüz yedeğe de girmiyor; yedek biçimi genişletilince bulut eşlemesi ayrıca kararlaştırılacak.'),
  sohbetGorunumu: gitmez(CIHAZA_OZGU),
  anlatPozu: gitmez(CIHAZA_OZGU),
  okunanYeniliklerSurumu: gitmez('Bu cihazda hangi "Yenilikler" sürümünün okunduğu.'),
  konuSecimi: gitmez(CIHAZA_OZGU),
  ozetGorulen: gitmez('Hangi ay özetinin bu cihazda gösterildiği.'),
  aylikOzetler: {
    bulutaGider: true,
    semaSurumu: 1,
    bicim: 'harita',
    // Arşiv yalnız büyür (ay anahtarı); `yedegiUygula` da birleştiriyor.
    yuklemedeBirlestir: haritaBirlestir,
    geriYuklemedeBirlestir: haritaBirlestir,
  },
  okumaGecmisi: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', geriYuklemedeBirlestir: listeBirlesimi() },
  kurulumTarihi: gitmez('Bu cihazın kurulum günü.'),
  sonAraclar: gitmez(CIHAZA_OZGU),
  sonOyunlar: gitmez(CIHAZA_OZGU),
  hataBildirimleri: gitmez('Gönderim kuyruğu; başka cihazda kopya bildirim açardı.'),
  geriBildirimler: gitmez('Gönderim kuyruğu; başka cihazda kopya bildirim açardı.'),
  cihazKimligi: gitmez('Cihaz adı; cihaz başına.'),
  bildirimIzni: gitmez('Rıza cihaz başına verilir.'),
  arkadasBildirimKarti: gitmez('Bildirim izni kartının ertelemesi; işletim sistemi izni cihaza özgü.'),
  degerlendirme: gitmez('Mağaza değerlendirme sayacı; cihaz ve mağaza hesabına özgü.'),
  // Yapılacaklar (anahtar adı eski tahtadan). Görevin günü `gun`.
  notlar: { bulutaGider: true, semaSurumu: 1, bicim: 'liste', tarih: alan('gun'), geriYuklemedeBirlestir: listeBirlesimi() },
  tanitimGizli: gitmez(CIHAZA_OZGU),
  oyunModu: gitmez(CIHAZA_OZGU),
  dilbilgisiTurboKayitlari: gitmez(CIHAZA_OZGU),
  ayarlar: { bulutaGider: true, semaSurumu: 1, bicim: 'tekil', bulutaHazirla: ayarlariBulutaHazirla, geriYuklemedeBirlestir: ayarlariBirlestir },
  sonBildirim: gitmez('Bildirim zamanlamasının bu cihazdaki son kaydı.'),
  bulutSenkron: gitmez('Senkron kuyruğunun kendi durumu.'),
  soruSayaci: gitmez('Arkadaş özeti için bu cihazın günlük Soru Bankası sayacı; özet belgesi max ile birleşir.'),
  sosyalSayac: gitmez('Arkadaş listesinden ve link sitesinden okunan son sayılar; her cihaz kendi okur.'),
  bekleyenArkadas: gitmez('Bu cihazda dokunulan arkadaş linki; kart kapanınca silinir.'),
  }
}

let defter: Record<AnahtarAdi, DefterKaydi> | null = null

export function kayitDefteri(): Record<AnahtarAdi, DefterKaydi> {
  defter ??= defterOlustur()
  return defter
}

export type GiderAnahtar = { anahtar: AnahtarAdi; yerelAnahtar: string; kayit: Gider }

/** Buluta giden anahtarlar, defter sırasıyla. */
export function giderAnahtarlar(): GiderAnahtar[] {
  const sonuc: GiderAnahtar[] = []
  const d = kayitDefteri()
  for (const anahtar of Object.keys(d) as AnahtarAdi[]) {
    const kayit = d[anahtar]
    if (kayit.bulutaGider) sonuc.push({ anahtar, yerelAnahtar: ANAHTARLAR[anahtar], kayit })
  }
  return sonuc
}

export function defterKaydi(anahtar: string): Gider | null {
  const k = (kayitDefteri() as Record<string, DefterKaydi | undefined>)[anahtar]
  return k && k.bulutaGider ? k : null
}
