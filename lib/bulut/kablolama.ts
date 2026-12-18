import { odaBildirimAdresi } from './oda/anlik'
import type { BulutDepo } from './arayuzler/depo'
import type { ArkadasKaydi, ArkadasServisi, GelenIstek, HaftalikOzet } from './arayuzler/arkadas'
import type { KimlikSaglayici } from './arayuzler/kimlik'
import type { OdaDavetiKaydi, OdaServisi } from './arayuzler/oda'
import type { ModerasyonServisi } from './arayuzler/moderasyon'
import { ArkadasOnbellegi } from './arkadas/onbellek'
import { RIZA_SURUMU } from './riza'

/**
 * "Hangi adapter?" sorusunun tek cevap yeri.
 *
 * Bayrak kapalıyken `null` döner ve **hiçbir şey yüklenmez**: Firebase
 * adapter'ı `import()` ile tembel yüklenir, `if` derleme anında `false`a
 * dönüştüğü için paket parçası çıktıya bile girmez. Yeni backend için yalnız
 * buradaki `import()` değişir.
 */
let kimlikSozu: Promise<KimlikSaglayici | null> | null = null
let arkadasServisi: { uid: string; servis: ArkadasOnbellegi } | null = null

export function kimlikSaglayiciAl(): Promise<KimlikSaglayici | null> {
  // Koşul derleme anında sabite dönsün diye bayrak ifadesi burada satır içi
  // yazılı (işlev çağrısı katlanmaz); kapalıyken `import()` çıktıya girmez.
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return Promise.resolve(null)
  kimlikSozu ??= import('./firebase/kimlik').then((m) => m.firebaseKimlikOlustur())
  return kimlikSozu
}

/**
 * Bir hesabın bulut yedek deposu. Yalnız giriş + rıza sonrasında çağrılır
 * (çağıran denetler; Rules ayrıca sahiplik ve rıza alanını ister).
 */
export function bulutDepoAl(uid: string): Promise<BulutDepo | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return Promise.resolve(null)
  return import('./firebase/depo').then((m) => m.firebaseDepoOlustur(uid, RIZA_SURUMU))
}

/**
 * Bir hesabın arkadaş servisi (Faz 2): Firebase adapter'ı tembel yüklenir,
 * okuma önbelleğiyle sarılır. `dogrulanmis`, Rules `dogrulanmis()` ile aynı
 * koşulu verir (e-posta doğrulanmış ya da Google/Apple). Bayrak kapalıyken `null`.
 */
export async function arkadasServisiAl(uid: string, dogrulanmis: () => boolean): Promise<ArkadasOnbellegi | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return null
  const m = await import('./firebase/arkadas')
  // Hesap başına tek önbellek: Sayfam, Arkadaşlar ve Sıralama ayrı ekranlar;
  // her biri kendi önbelleğini kursaydı aralarında gezmek aynı belgeleri yeniden okuturdu.
  if (arkadasServisi?.uid !== uid) {
    // İstek yazılınca alıcıya anlık bildirim (Worker adresi yoksa hiçbir şey olmaz).
    const istekGonderildi = (hedef: string) => void istekBildirimiAl().then((b) => b?.bildir(uid, hedef)).catch(() => undefined)
    arkadasServisi = { uid, servis: new ArkadasOnbellegi(m.firebaseArkadasOlustur(uid, dogrulanmis, { istekGonderildi })) }
  }
  return arkadasServisi.servis
}

/**
 * Bir hesabın Çalışma Odası servisi (Faz 3): Firebase RTDB adapter'ı tembel
 * yüklenir; `firebase/database` yalnız bu `import()`ın parçasında olur. Bağlantı
 * `baglan()` çağrılana kadar KAPALI (Spark 100 eşzamanlı bağlantı sınırı).
 * Bayrak kapalıyken `null`.
 */
export async function odaServisiAl(uid: string, kullaniciAdi: string, dogrulanmis: () => boolean): Promise<OdaServisi | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return null
  const m = await import('./firebase/oda')
  return m.firebaseOdaOlustur(uid, kullaniciAdi, dogrulanmis)
}

/** Ortak tur anlık bildirimi; bayrak ya da Worker adresi yoksa `null` (Firebase Messaging yüklenmez). */
export async function anlikServisiAl(): Promise<{
  adres: string
  fcmJetonuAl: () => Promise<string | null>
  odaDegistiBildir: (kod: string) => Promise<boolean>
} | null> {
  const adres = odaBildirimAdresi()
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1' || !adres) return null
  const m = await import('./firebase/anlik')
  return { adres, fcmJetonuAl: m.fcmJetonuAl, odaDegistiBildir: (kod) => m.odaDegistiBildir(adres, kod) }
}

/**
 * Gelen oda davetlerinin canlı dinleyicisi (yalnız Firestore; oda bağlantısı
 * açmaz). Dönen işlev aboneliği keser. Bayrak kapalıyken hiçbir şey yüklenmez.
 */
export async function odaDavetleriniDinle(uid: string, fn: (davetler: OdaDavetiKaydi[]) => void): Promise<() => void> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return () => {}
  const m = await import('./firebase/oda-davet')
  return m.firebaseOdaDavetleriniDinle(uid, fn)
}

/** Gelen arkadaşlık isteklerinin canlı dinleyicisi; `null`: dinlenemedi. Bayrak kapalıyken hiçbir şey yüklenmez. */
export async function istekleriDinle(uid: string, fn: (istekler: GelenIstek[] | null) => void): Promise<() => void> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return () => {}
  const m = await import('./firebase/istek-dinle')
  return m.firebaseIstekleriDinle(uid, fn)
}

/** Kullanıcının kendi moderasyon durumunu okuyan servis (yalnız okur). Bayrak kapalıyken `null`. */
export async function moderasyonServisiAl(uid: string): Promise<ModerasyonServisi | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return null
  const m = await import('./firebase/moderasyon')
  return m.firebaseModerasyonOlustur(uid)
}

/** Kendi arkadaş listemin canlı dinleyicisi; `null`: dinlenemedi. Bayrak kapalıyken `null` döner (dinleyici yok). */
export async function arkadaslariDinle(uid: string, fn: (liste: ArkadasKaydi[] | null) => void): Promise<(() => void) | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return null
  const m = await import('./firebase/arkadas-dinle')
  return m.firebaseArkadaslariDinle(uid, fn)
}

/** Haftalık özetlerin canlı dinleyicisi (uid başına bir belge). Bayrak kapalıyken `null`. */
export async function ozetleriDinle(
  haftaKodu: string,
  uidler: readonly string[],
  fn: (uid: string, ozet: HaftalikOzet | null) => void,
): Promise<(() => void) | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return null
  const m = await import('./firebase/arkadas-dinle')
  return m.firebaseOzetleriDinle(haftaKodu, uidler, fn)
}

/**
 * Arkadaşlık isteği anlık bildirimi; bayrak ya da Worker adresi yoksa `null`
 * (hiçbir şey yüklenmez, istek yine yazılır ve uygulama içinde görünür).
 */
export async function istekBildirimiAl(): Promise<{
  jetonuKaydet: (uid: string) => Promise<boolean>
  jetonuSil: (uid: string) => Promise<void>
  bildir: (gonderen: string, hedef: string) => Promise<boolean>
} | null> {
  const adres = odaBildirimAdresi()
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1' || !adres) return null
  const m = await import('./firebase/istek-anlik')
  return {
    jetonuKaydet: m.cihazJetonunuKaydet,
    jetonuSil: m.cihazJetonunuSil,
    bildir: (gonderen, hedef) => m.arkadasIstegiBildir(adres, gonderen, hedef),
  }
}

/** Çıkış/silme öncesi jetonu siler; en çok `ms` bekler (çıkışı geciktirmesin). */
export async function istekJetonunuSil(uid: string, ms = 3000): Promise<void> {
  try {
    const b = await istekBildirimiAl()
    if (!b) return
    await Promise.race([b.jetonuSil(uid), new Promise<void>((coz) => setTimeout(coz, ms))])
  } catch {
    // Yoksay.
  }
}
