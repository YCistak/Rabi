import { gunKaydir, tariheYaz } from './utils'

/**
 * Günlük hatırlatmanın saf mantığı — ne zaman ve ne yazacağı.
 *
 * Kural: **günde en fazla bir bildirim.** Tekrarlayan bir bildirim kurulmuyor;
 * önümüzdeki günlerin her birine **ayrı** bir bildirim planlanıyor ve uygulama
 * her açıldığında hepsi silinip yeniden kuruluyor: bugün soru girildiyse
 * bugünkü düşüyor, sıradakiler yerinde kalıyor.
 */

export type HatirlatmaMesaji = {
  baslik: string
  metin: string
  /** Hatırlatma saati bundan erkense kullanılmaz ("Akşam oldu" öğlen gelmesin). */
  enErken?: number
  /** Haftanın günleri, `Date.getDay()` (0 pazar). */
  gunler?: readonly number[]
  /** Aylar, 1–12. */
  aylar?: readonly number[]
  /** Bildirimin düştüğü günden önceki gün soru girilmiş olmalı. */
  dunCalisti?: true
  /** Önceki gün eklenmiş, hâlâ çözülmemiş yanlış olmalı. */
  dunkuYanlis?: true
  /** Yanlış defterinde en az bu kadar çözülmemiş soru olmalı. */
  enAzYanlis?: number
  /** En az bir kayıtlı deneme olmalı. */
  denemeVar?: true
}

/** Metnin söylediği şeyin doğru olup olmadığını denetlemeye yeten kayıt özeti. */
export type HatirlatmaBaglami = {
  calisilanGunler: readonly string[]
  /** Çözülmemiş her yanlışın eklendiği gün; soru başına bir öğe. */
  yanlisGunleri: readonly string[]
  denemeVar: boolean
}

const BOS_BAGLAM: HatirlatmaBaglami = { calisilanGunler: [], yanlisGunleri: [], denemeVar: false }

/**
 * Mesaj havuzu. Cümleleri kullanıcı tek tek seçti (2026-12-16); emojisiz.
 *
 * Metinler **kısa**: bildirim ekranın tepesinden iner ve birkaç saniyede
 * okunup geçilir. Uzun cümleler iOS'ta iki satırda kesiliyor, kilit ekranında
 * yarısı "…" ile bitiyordu. Başlık en çok 24, metin en çok 40 karakter;
 * `hatirlatma.test.ts` ikisini de denetliyor.
 *
 * Güne, saate ya da kayda dair bir şey söyleyen cümle koşul taşır: koşulsuz
 * kalsaydı hiç çalışmamış kullanıcıya "Dün çalıştın" derdik.
 */
export const HATIRLATMA_MESAJLARI: readonly HatirlatmaMesaji[] = [
  // Sade
  { baslik: 'Bugün çalıştın mı?', metin: 'Bir test çöz, günü kapat.' },
  { baslik: '20 soru, 20 dakika', metin: 'Hadi başlayalım.' },
  { baslik: 'Masaya beş dakika', metin: 'Sonra bırakmak istersen bırak.' },
  { baslik: 'Hızlı bir tekrar?', metin: 'Dünkü konuyu tazeleyelim.' },
  { baslik: 'Kısa bir oturum', metin: 'Kafanı da toparlar.' },
  // Seri ve alışkanlık
  { baslik: 'Dün çalıştın', metin: 'Bugün de bırakma.', dunCalisti: true },
  { baslik: 'Zinciri koparma', metin: 'Küçük bir halka yeter.' },
  { baslik: 'Her gün biraz', metin: 'Az ama hiç bırakmadan.' },
  { baslik: 'Boş gün kalmasın', metin: 'Beş soru da olur.' },
  // Hedef ve YKS
  { baslik: 'Hedefin aklında mı?', metin: 'Bugün ona bir adım at.' },
  { baslik: 'Haziran yaklaşıyor', metin: 'Bugünkü soru o güne yatırım.', aylar: [3, 4, 5] },
  // Esprili
  { baslik: 'Kaydırmaya ara ver', metin: 'Birkaç soru kaydır.' },
  { baslik: 'Kim demiş zor diye?', metin: 'Bir tane çöz, gör.' },
  { baslik: 'Beş dakikalık iş', metin: 'Söz, uzatmıyorum.' },
  // Yanlışlar ve tekrar
  { baslik: 'Dünkü yanlış', metin: 'Bugün tekrar dener misin?', dunkuYanlis: true },
  { baslik: 'Yanlış defterin dolu', metin: 'Üç tanesine göz at.', enAzYanlis: 3 },
  { baslik: 'Bir oyun turu?', metin: 'Eğlenerek tekrar edelim.' },
  { baslik: 'Unutmadan bak', metin: 'Bugün bakarsan kalıcı olur.' },
  // Akşam ve yorgun günler
  { baslik: 'Gün bitmeden', metin: 'Bir test sığar.', enErken: 17 },
  { baslik: 'Akşam oldu', metin: 'Kısa bir tur atalım mı?', enErken: 18 },
  { baslik: 'Yatmadan önce', metin: 'On soru, sonra uyku.', enErken: 21 },
  { baslik: 'Günün son çağrısı', metin: 'Bugün için bir şey yap.', enErken: 20 },
  { baslik: 'Haftaya güzel başla', metin: 'İlk testi bugün çöz.', gunler: [1] },
  { baslik: 'Mola uzadı', metin: 'Masaya dönme vakti.' },
  { baslik: 'Yarına bırakma', metin: 'Bugün bir test yeter.' },
  // Özgüven
  { baslik: 'Yavaş da olsa ilerle', metin: 'Durmamak yeter.' },
  { baslik: 'Küçük adım, büyük yol', metin: 'İlk adım bugün.' },
  { baslik: 'Başarabilirsin', metin: 'Önce bir soru, sonra gerisi.' },
  { baslik: 'Bugün senin günün', metin: 'Bir testle başla.' },
  { baslik: 'Hedefe bir adım', metin: 'Bugünkü payını al.' },
  { baslik: 'Bugün de denedin mi?', metin: 'Denemek yeter.' },
  { baslik: 'Kusursuz olması gerekmez', metin: 'Yeter ki başla.' },
  // Sakin ve yumuşak
  { baslik: 'Stres normal', metin: 'Bir soru çözünce azalır.' },
  { baslik: 'Derin bir nefes', metin: 'Sonra tek bir soru.' },
  { baslik: 'Acele etme', metin: 'Sakin sakin bir test.' },
  { baslik: 'Panik yok', metin: 'Planın var, Rabi var.' },
  { baslik: 'Bugün sadece bugün', metin: 'Yarını düşünme, başla.' },
  // Soru bankası
  { baslik: 'Soru Bankası açık', metin: 'Yeni bir test seni bekliyor.' },
  { baslik: 'Fizik testi?', metin: 'Bugün bir tane çözelim.' },
  { baslik: 'Kimya zamanı', metin: 'Kısa bir test yeter.' },
  { baslik: 'Biyoloji tekrarı', metin: 'Bir test, on beş dakika.' },
  { baslik: 'Coğrafya testi', metin: 'Haritayı bir de sorularla gör.' },
  { baslik: 'Edebiyat bekliyor', metin: 'Bir test, birkaç dakika.' },
  { baslik: 'Sorular hazır', metin: 'Sen de hazır mısın?' },
  { baslik: 'Bugünkü test', metin: 'Konuyu kafana yerleştirir.' },
  // Oyunlar
  { baslik: 'Oyun vakti', metin: 'Kısa bir tur, hızlı tekrar.' },
  { baslik: 'Eğlenerek çalış', metin: 'Oyunlarda yeni bir tur.' },
  { baslik: 'Ders arası oyun', metin: 'Hem dinlen hem tekrar et.' },
  // Denemeler
  { baslik: 'Netlerini gir', metin: 'Denemeyi kaydetmeyi unutma.' },
  { baslik: 'Hafta sonu denemesi', metin: 'Sabah kafa açıkken çöz.', gunler: [5, 6] },
  { baslik: 'TYT denemesi?', metin: 'Bu hafta bir tane çöz.' },
  { baslik: 'Netler nasıl gidiyor?', metin: 'Son denemene göz at.', denemeVar: true },
  { baslik: 'Bir branş denemesi', metin: 'Kısa ama işe yarar.' },
  { baslik: 'Deneme takvimi', metin: 'Bu haftaki denemeni planla.', gunler: [1, 2, 3] },
  { baslik: 'Ufak bir deneme', metin: 'Bir ders, yirmi dakika.' },
]

function mesajUygunMu(mesaj: HatirlatmaMesaji, zaman: Date, baglam: HatirlatmaBaglami): boolean {
  const dun = gunKaydir(tariheYaz(zaman), -1)
  return (
    (mesaj.enErken === undefined || zaman.getHours() >= mesaj.enErken) &&
    (!mesaj.gunler || mesaj.gunler.includes(zaman.getDay())) &&
    (!mesaj.aylar || mesaj.aylar.includes(zaman.getMonth() + 1)) &&
    (!mesaj.dunCalisti || baglam.calisilanGunler.includes(dun)) &&
    (!mesaj.dunkuYanlis || baglam.yanlisGunleri.includes(dun)) &&
    (mesaj.enAzYanlis === undefined || baglam.yanlisGunleri.length >= mesaj.enAzYanlis) &&
    (!mesaj.denemeVar || baglam.denemeVar)
  )
}

/**
 * Ardışık günlerin havuzdaki uzaklığı. Havuz boyuyla (55) ortak böleni yok,
 * yani sıra bütün havuzu dolaşır; komşu cümleler aynı türden olduğu için de
 * birer birer gitmez. 6, denenen adımlar içinde koşullu cümleler atlanınca
 * aynı bildirimi en geç tekrarlayanlardan (en az 9 gün sonra). Havuz değişirse
 * yeniden seçilir; test haftalık tekrarı yakalar.
 */
const HAVUZ_ADIMI = 6

/**
 * Bildirimin düştüğü güne göre sabit mesaj seçer. Rastgele seçilseydi aynı gün
 * içinde yeniden planlandığında bildirim metni değişirdi. Sıradaki cümlenin
 * koşulu tutmuyorsa ondan sonraki ilk uygun cümleye geçilir.
 */
export function hatirlatmaMesaji(
  zaman: Date,
  baglam: HatirlatmaBaglami = BOS_BAGLAM,
): { baslik: string; metin: string } {
  const gunSirasi = Math.round(Date.UTC(zaman.getFullYear(), zaman.getMonth(), zaman.getDate()) / 86_400_000)
  const boy = HATIRLATMA_MESAJLARI.length
  const ilk = (gunSirasi * HAVUZ_ADIMI) % boy
  for (let i = 0; i < boy; i++) {
    const mesaj = HATIRLATMA_MESAJLARI[(ilk + i) % boy]
    if (mesajUygunMu(mesaj, zaman, baglam)) return { baslik: mesaj.baslik, metin: mesaj.metin }
  }
  // Havuzda koşulsuz cümle olduğu sürece buraya düşülmez.
  return HATIRLATMA_MESAJLARI[0]
}

/**
 * Sıradaki hatırlatma zamanı.
 *
 * - Bugün soru girildiyse bildirim yarına planlanır (bugünkü hakkı kullanılmaz).
 * - Girilmediyse bugünkü saat henüz gelmediyse bugüne, geçtiyse yarına.
 *
 * Saat geçtiyse "hemen gönder" **yapılmıyor**: kullanıcı akşam 21'de uygulamayı
 * açtığında 20:00 hatırlatması anında patlardı, hem de uygulama zaten elindeyken.
 */
export function sonrakiHatirlatma(
  simdi: Date,
  saat: number,
  dakika: number,
  bugunGirdiVar: boolean,
): Date {
  return hatirlatmaZamani(simdi, saat, dakika, ilkHatirlatmaGunu(simdi, saat, dakika, bugunGirdiVar))
}

// Saat boşluğu gece yarısını aşsa bile sonraki günün hesabını değiştirmesin.
function hatirlatmaZamani(simdi: Date, saat: number, dakika: number, gunFarki: number): Date {
  return new Date(
    simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + gunFarki,
    saatiKirp(saat), dakikayiKirp(dakika), 0, 0,
  )
}

function ilkHatirlatmaGunu(simdi: Date, saat: number, dakika: number, bugunGirdiVar: boolean): number {
  return bugunGirdiVar || hatirlatmaZamani(simdi, saat, dakika, 0).getTime() <= simdi.getTime() ? 1 : 0
}

/**
 * Saat ve dakikayı geçerli aralığa çeker.
 *
 * Kullanıcı saati elle yazabiliyor; bozuk bir değer `setHours`'a girerse tarih
 * sessizce kayar (25 → ertesi günün 01'i) ve hatırlatma yanlış güne planlanırdı.
 */
export function saatiKirp(saat: number): number {
  if (!Number.isFinite(saat)) return 20
  return Math.min(23, Math.max(0, Math.floor(saat)))
}

export function dakikayiKirp(dakika: number): number {
  if (!Number.isFinite(dakika)) return 0
  return Math.min(59, Math.max(0, Math.floor(dakika)))
}

/** "20.30" biçiminde okunur saat. */
export function saatYaz(saat: number, dakika: number): string {
  return `${String(saatiKirp(saat)).padStart(2, '0')}.${String(dakikayiKirp(dakika)).padStart(2, '0')}`
}

/** `<input type="time">` için "HH:MM". */
export function saatDegeri(saat: number, dakika: number): string {
  return `${String(saatiKirp(saat)).padStart(2, '0')}:${String(dakikayiKirp(dakika)).padStart(2, '0')}`
}

/** "HH:MM" metnini saat/dakikaya çözer. Bozuk girdide null. */
export function saatiCoz(metin: string): { saat: number; dakika: number } | null {
  const parca = metin.match(/^(\d{1,2}):(\d{2})$/)
  if (!parca) return null
  const saat = Number(parca[1])
  const dakika = Number(parca[2])
  if (saat > 23 || dakika > 59) return null
  return { saat, dakika }
}

/** Planlanacak bildirimin tamamı: zamanı ve o güne düşen metni. */
export function hatirlatmaPlani(
  simdi: Date,
  saat: number,
  dakika: number,
  bugunGirdiVar: boolean,
  baglam?: HatirlatmaBaglami,
): { zaman: Date; baslik: string; metin: string } {
  const zaman = sonrakiHatirlatma(simdi, saat, dakika, bugunGirdiVar)
  return { zaman, ...hatirlatmaMesaji(zaman, baglam) }
}

/**
 * Önceden planlanan gün sayısı.
 *
 * Plan bir süre **yalnızca bir sonraki** bildirimden ibaretti ve uygulama
 * açılınca yenileniyordu. Hatırlatmanın asıl muhatabı uygulamayı açmayan
 * kullanıcı; o kişi tek bir bildirim alıyor, ertesi günden itibaren hiçbir
 * şey almıyordu — "günlük" hatırlatma ilk günden sonra susuyordu. Yedi gün,
 * bir haftalık aradan sonra da susmak için yeterince uzun; daha uzunu,
 * uygulamayı bırakmış birine haftalarca bildirim göndermek olurdu.
 */
export const PLANLANAN_GUN = 7

/**
 * Önümüzdeki `PLANLANAN_GUN` günün bildirimleri, her güne en fazla bir tane.
 *
 * İlki `hatirlatmaPlani` ile aynı: bugün soru girildiyse ya da saat geçtiyse
 * yarından başlıyor. Sonrakiler birer gün arayla aynı saatte; metin her
 * bildirimin düştüğü güne göre seçiliyor.
 */
export function hatirlatmaPlanlari(
  simdi: Date,
  saat: number,
  dakika: number,
  bugunGirdiVar: boolean,
  gunSayisi = PLANLANAN_GUN,
  baglam?: HatirlatmaBaglami,
): { zaman: Date; baslik: string; metin: string }[] {
  const ilkGun = ilkHatirlatmaGunu(simdi, saat, dakika, bugunGirdiVar)
  return Array.from({ length: gunSayisi }, (_, i) => {
    const zaman = hatirlatmaZamani(simdi, saat, dakika, ilkGun + i)
    return { zaman, ...hatirlatmaMesaji(zaman, baglam) }
  })
}
