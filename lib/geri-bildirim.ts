/**
 * Öneri ve hata bildirimi — saf mantık.
 *
 * Hatalı soru bildirimi (`hata-bildirimi.ts`) yalnızca soru havuzunu
 * kapsıyor; "şu ekran donuyor", "şöyle bir özellik olsa" demenin uygulama
 * içinde yolu yoktu. Play yorumları bunun yerini tutmuyor: yorum yazan
 * öğrenci sürümünü ve telefonunu yazmıyor, geliştirici de ona cevap
 * yazamıyor.
 *
 * Yapı hatalı soru bildirimiyle aynı: kayıt burada, gönderim
 * `lib/hata-gonder.ts` içinde. Kayıt ile gönderim ayrı çünkü uygulama
 * çevrimdışı çalışıyor — kullanıcı "Gönder" dediğinde internet yoksa mesaj
 * telefonda bekliyor, bağlanınca gidiyor.
 *
 * Hatalı sorudan tek fark **serbest metin**: kullanıcı ne yazarsa o gidiyor.
 * Bu yüzden ekran gönderilenleri düğmenin hemen üstünde sayıyor ve metne
 * kişisel bilgi yazmamasını söylüyor; alan sayısı da bilerek az tutuldu.
 */

import { yeniId } from './utils'

/**
 * `baska` ekrandan kaldırıldı (kullanıcı geri bildirimi) ama tipte duruyor:
 * cihazın kuyruğunda bekleyen eski kayıtlar bu değerle yazılmış ve bağlanınca
 * gitmeye devam etmeli. Firestore kuralı da `Başka`yı hâlâ kabul ediyor.
 */
export type GeriBildirimTuru = 'oneri' | 'hata' | 'baska'

/** Çiplerde ve gönderilen kayıtta görünen adlar (`baska` yalnız eski kayıtlar için). */
export const TUR_ADI: Record<GeriBildirimTuru, string> = {
  oneri: 'Öneri',
  hata: 'Hata',
  baska: 'Başka',
}

/** Ekranda seçilebilen türler; `baska` eski kayıtlar için ayrıldı, seçilemez. */
export const TURLER: Exclude<GeriBildirimTuru, 'baska'>[] = ['oneri', 'hata']

/**
 * Metin sınırları.
 *
 * Alt sınır "iyi" ya da "kötü" gibi tek kelimelik kayıtları eliyor; onlardan
 * düzeltilecek bir şey çıkmıyor. Üst sınır konsolda rahat okunsun diye ve
 * Firestore kuralı da aynı sayıyı denetliyor; bin karakteri geçen bir
 * bildirim zaten e-posta olmalı.
 */
export const METIN_EN_AZ = 10
export const METIN_EN_COK = 1000

/**
 * Cihaz başına günlük sınır.
 *
 * Hatalı sorudaki 20'den düşük: bir oturumda birkaç soru bildirilebilir ama
 * günde beşten fazla öneri yazan biri ya düğmeye dayanıyor ya da tek
 * mesajda anlatması gerekeni parçalıyor.
 */
export const GUNLUK_SINIR = 5

/** Kuyrukta tutulan en fazla kayıt; taşarsa gönderilmişlerin en eskisi düşer. */
export const KUYRUK_SINIRI = 50

export interface GeriBildirim {
  kimlik: string
  tur: GeriBildirimTuru
  metin: string
  tarih: string
  gonderildi: boolean
  /** Kaç kez gönderilmeye çalışıldı — sürekli başarısız olan kayıt anlaşılsın. */
  denemeSayisi: number
}

/**
 * Metnin gönderilebilir olup olmadığı; sorun varsa kullanıcıya gösterilecek
 * cümle, yoksa `null`. Baştaki ve sondaki boşluk sayılmıyor.
 */
export function metinSorunu(metin: string): string | null {
  const uzunluk = metin.trim().length
  if (uzunluk < METIN_EN_AZ) return `En az ${METIN_EN_AZ} karakter yaz.`
  if (uzunluk > METIN_EN_COK) return `En fazla ${METIN_EN_COK} karakter.`
  return null
}

function gun(tarih: string): string {
  return tarih.slice(0, 10)
}

/** O gün yazılmış bildirim sayısı. */
export function gunlukSayi(liste: GeriBildirim[], simdi: Date): number {
  const bugun = simdi.toISOString().slice(0, 10)
  return liste.filter((b) => gun(b.tarih) === bugun).length
}

/** Günlük sınıra ulaşıldı mı — arayüz bunu kullanıcıya söylüyor. */
export function sinirdaMi(liste: GeriBildirim[], simdi: Date): boolean {
  return gunlukSayi(liste, simdi) >= GUNLUK_SINIR
}

/**
 * Günlük sayı kuyruktan hesaplandığı için bugünkü kayıtları koru.
 * Önce önceki günlerde gönderilenleri, sonra bekleyenleri sırayla düşür.
 */
function kuyrugaSigdir(liste: GeriBildirim[], bugun: string): GeriBildirim[] {
  const atilacak = liste.length - KUYRUK_SINIRI
  if (atilacak <= 0) return liste

  const atilan = new Set<number>()
  for (const gonderildi of [true, false]) {
    for (let i = 0; i < liste.length && atilan.size < atilacak; i++) {
      const kayit = liste[i]
      if (gun(kayit.tarih) !== bugun && Boolean(kayit.gonderildi) === gonderildi) {
        atilan.add(i)
      }
    }
  }
  return liste.filter((_, i) => !atilan.has(i))
}

/**
 * Bildirimi kaydeder; sınır dolmuşsa ya da metin geçersizse liste **olduğu
 * gibi** (aynı dizi) döner. Dolu kuyrukta başarılı ekleme uzunluğu değiştirmez.
 */
export function geriBildirimEkle(
  liste: GeriBildirim[],
  tur: GeriBildirimTuru,
  metin: string,
  simdi: Date,
): GeriBildirim[] {
  if (metinSorunu(metin) !== null) return liste
  if (sinirdaMi(liste, simdi)) return liste
  const yeni: GeriBildirim = {
    kimlik: yeniId(),
    tur,
    metin: metin.trim(),
    tarih: simdi.toISOString(),
    gonderildi: false,
    denemeSayisi: 0,
  }
  return kuyrugaSigdir([...liste, yeni], gun(yeni.tarih))
}

/** Gönderilecek yeni kaydı, kaydedilecek kuyrukla birlikte hazırlar. */
export function geriBildirimGonderimeHazirla(
  liste: GeriBildirim[],
  tur: GeriBildirimTuru,
  metin: string,
  simdi: Date,
): { liste: GeriBildirim[]; yeni: GeriBildirim } | null {
  const guncel = geriBildirimEkle(liste, tur, metin, simdi)
  if (guncel === liste) return null
  return { liste: guncel, yeni: guncel[guncel.length - 1] }
}

/** Sırada bekleyenler — en eskiden başlayarak. */
export function gonderilecekler(liste: GeriBildirim[]): GeriBildirim[] {
  return liste.filter((b) => !b.gonderildi)
}

export function gonderildiIsaretle(liste: GeriBildirim[], kimlikler: string[]): GeriBildirim[] {
  const kume = new Set(kimlikler)
  return liste.map((b) => (kume.has(b.kimlik) ? { ...b, gonderildi: true } : b))
}

export function denemeArtir(liste: GeriBildirim[], kimlikler: string[]): GeriBildirim[] {
  const kume = new Set(kimlikler)
  return liste.map((b) => (kume.has(b.kimlik) ? { ...b, denemeSayisi: b.denemeSayisi + 1 } : b))
}

export function bekleyenSayisi(liste: GeriBildirim[]): number {
  return liste.filter((b) => !b.gonderildi).length
}

/**
 * Gönderilen alanlar — **tam olarak** dışarı çıkan veri.
 *
 * Alan adları Firestore belgesine olduğu gibi yazılıyor ve kural yalnızca
 * bu adları kabul ediyor (`PLANNED.md`). Buraya alan eklenirse kural,
 * ekrandaki liste (`components/ekranlar/geri-bildirim.tsx`),
 * `public/gizlilik/index.html`, `public/gizlilik/veri-ozeti.html` ve Play'in
 * Data Safety beyanı da güncellenmeli.
 */
export function geriBildirimFormVerisi(
  b: GeriBildirim,
  cihaz: string,
  surum: string,
): Record<string, string> {
  return {
    // Kuyruktaki kayıt bilinmeyen bir türle gelirse bildirim düşmesin.
    tur: TUR_ADI[b.tur] ?? TUR_ADI.baska,
    metin: b.metin,
    surum,
    cihaz,
    tarih: b.tarih,
  }
}
