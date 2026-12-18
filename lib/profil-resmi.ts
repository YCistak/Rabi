/**
 * Profil resimleri: kullanıcı fotoğraf yüklemiyor, Rabi'nin pozlarından birini
 * seçiyor (kullanıcı istedi, 2026-12-10). Saklanan ve arkadaşlarla paylaşılan
 * yalnızca kimlik (`rabi-07`); görsel uygulamanın içinde.
 *
 * Görseller `scripts/profil-resmi-uret.mjs` ile `assets/maskot`tan baş kırpımı
 * olarak üretiliyor (`public/profil/<kimlik>.webp`). Kimlik bir kez yayımlandı
 * mı **değişmez**: arkadaşların cihazında ve bulutta o kimlik duruyor. Yeni
 * resim sona yeni numarayla eklenir; eski sürüm bilmediği kimliği harf
 * dairesiyle gösterir.
 */

export const PROFIL_RESIMLERI = [
  { kimlik: 'rabi-01', ad: 'Rabi' },
  { kimlik: 'rabi-02', ad: 'El sallayan Rabi' },
  { kimlik: 'rabi-03', ad: 'Kahveli Rabi' },
  { kimlik: 'rabi-04', ad: 'Kupalı Rabi' },
  { kimlik: 'rabi-05', ad: 'Kitap okuyan Rabi' },
  { kimlik: 'rabi-06', ad: 'Düşünen Rabi' },
  { kimlik: 'rabi-07', ad: 'Gülen Rabi' },
  { kimlik: 'rabi-08', ad: 'Dürbünlü Rabi' },
  { kimlik: 'rabi-09', ad: 'Fotoğrafçı Rabi' },
  { kimlik: 'rabi-10', ad: 'Megafonlu Rabi' },
  { kimlik: 'rabi-11', ad: 'Büyüteçli Rabi' },
  { kimlik: 'rabi-12', ad: 'Uyuyan Rabi' },
  // Yalnız davetle açılır (`lib/davet-odulu.ts`); seçici kilitli gösterir.
  { kimlik: 'rabi-13', ad: 'Davetçi Rabi' },
] as const

export type ProfilResmi = (typeof PROFIL_RESIMLERI)[number]['kimlik']

/**
 * Kimliğin biçimi. Firestore kuralı (`firestore.rules` › `resimGecerli`) aynı
 * ifadeyi kullanıyor; `arkadas-sozlesme.test.ts` birebir aynı olduğunu
 * denetliyor. Kural listeyi değil biçimi denetler: yeni resim eklemek kural
 * yayını gerektirmesin.
 */
export const PROFIL_RESMI_DESENI = '^rabi-[0-9]{2}$'

const bilinen = new Set<string>(PROFIL_RESIMLERI.map((r) => r.kimlik))

/** Bu sürümün tanıdığı bir resim mi. Bilinmeyen kimlik harf dairesine düşer. */
export function profilResmiGecerli(v: unknown): v is ProfilResmi {
  return typeof v === 'string' && bilinen.has(v)
}

/** Biçimce geçerli mi (bulut sözleşmesi). Yeni sürümün resmi eski sürümde de taşınır. */
export function profilResmiBicimiGecerli(v: unknown): v is string {
  return typeof v === 'string' && new RegExp(PROFIL_RESMI_DESENI).test(v)
}

export function profilResmiYolu(kimlik: ProfilResmi): string {
  return `/profil/${kimlik}.webp`
}

export function profilResmiAdi(kimlik: ProfilResmi): string {
  return PROFIL_RESIMLERI.find((r) => r.kimlik === kimlik)!.ad
}
