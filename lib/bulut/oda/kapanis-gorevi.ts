/**
 * Kopuk üyeler beklenirken boş bırakılan odanın temizlik görevi. Son bağlı
 * kişi odadan çıkarken kopuk biri hâlâ dönebilecekse oda silinmez; o kişi
 * dönmezse oda kaydı kalmasın diye çıkan cihaz `kapanis` anını yazar ve
 * buraya not düşer. Uygulama sonra açılınca vakti gelen görev `kapanisTemizle`
 * ile odayı siler (sunucusuz; kural kodu bileni ve boş odayı arar).
 *
 * Cihaz başına durum; yedeğe ve eşitlemeye girmez (`tur-kaydi.ts` gibi).
 */
export const KAPANIS_GOREVI_ANAHTARI = 'rabi-oda-kapanis'

export type KapanisGorevi = {
  uid: string
  kod: string
  /** Sunucu saatiyle silinebilir an. */
  an: number
  /** Sunucu saati - telefon saati (görev yazılırken). */
  saatFarki: number
}

/** Saat farkı tahmini oynayabilir: vakit dolmadan sorulup boşa reddedilmesin. */
const PAY_MS = 30_000
/** Bundan eski görev bırakılır: oda zaten bayat (12 saat) sayılıp silinmiştir ya da silinemez. */
const EN_ESKI_MS = 24 * 60 * 60 * 1000

const gecerli = (v: unknown): v is KapanisGorevi => {
  const g = v as KapanisGorevi | null
  return !!g && typeof g.uid === 'string' && typeof g.kod === 'string' && Number.isFinite(g.an) && Number.isFinite(g.saatFarki)
}

function oku(): KapanisGorevi[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KAPANIS_GOREVI_ANAHTARI) ?? '[]')
    return Array.isArray(v) ? v.filter(gecerli) : []
  } catch {
    return []
  }
}

function yaz(liste: KapanisGorevi[]): void {
  try {
    if (liste.length === 0) localStorage.removeItem(KAPANIS_GOREVI_ANAHTARI)
    else localStorage.setItem(KAPANIS_GOREVI_ANAHTARI, JSON.stringify(liste))
  } catch {
    // Depo kapalı: oda 12 saatlik ömrüyle gider.
  }
}

export const kapanisGorevleri = {
  oku: (uid: string): KapanisGorevi[] => oku().filter((g) => g.uid === uid),
  koy: (g: KapanisGorevi): void => yaz([...oku().filter((o) => o.uid !== g.uid || o.kod !== g.kod), g]),
  sil: (uid: string, kod: string): void => yaz(oku().filter((o) => o.uid !== uid || o.kod !== kod)),
}

/** `telefonSimdi`de sorulabilecek görevler ve artık bırakılacak (çok eski) olanlar. */
export function vaktiGelenler(liste: readonly KapanisGorevi[], telefonSimdi: number): { sor: KapanisGorevi[]; birak: KapanisGorevi[] } {
  const sor: KapanisGorevi[] = []
  const birak: KapanisGorevi[] = []
  for (const g of liste) {
    const sunucu = telefonSimdi + g.saatFarki
    if (sunucu - g.an > EN_ESKI_MS) birak.push(g)
    else if (sunucu >= g.an + PAY_MS) sor.push(g)
  }
  return { sor, birak }
}
