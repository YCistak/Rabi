/**
 * Çevrimiçi profilin (kullanıcı adı seçildi mi) cihazdaki ipucu kaydı. Gerçek
 * profil bulutta; bu yalnız arka plan özet yayıncısının "bu hesabın profili var
 * mı" sorusunu ağa çıkmadan cevaplaması içindir. `rabi-cevrimici-riza` gibi
 * `ANAHTARLAR`da değil: uygulama verisi değil, cihaz başına çevrimiçi durumu.
 */
export const PROFIL_IPUCU_ANAHTARI = 'rabi-cevrimici-profil'

type Harita = Record<string, { kullaniciAdi: string }>

function oku(): Harita {
  try {
    const ham = localStorage.getItem(PROFIL_IPUCU_ANAHTARI)
    const v: unknown = ham ? JSON.parse(ham) : {}
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Harita) : {}
  } catch {
    return {}
  }
}

function yaz(h: Harita): void {
  try {
    if (Object.keys(h).length === 0) localStorage.removeItem(PROFIL_IPUCU_ANAHTARI)
    else localStorage.setItem(PROFIL_IPUCU_ANAHTARI, JSON.stringify(h))
  } catch {
    // Depo kapalıysa ipucu kalıcı olmaz; özet ekran açılınca yayınlanır.
  }
}

export const yerelProfilIpucu = {
  var: (uid: string): boolean => Boolean(oku()[uid]),
  /** Bu cihazda herhangi bir hesabın profili var mı (arka plan yayıncısı hiçbir şey yüklemesin diye). */
  herhangiVar: (): boolean => Object.keys(oku()).length > 0,
  ad: (uid: string): string | null => oku()[uid]?.kullaniciAdi ?? null,
  /** En son eklenen hesabın adı: oturum okunana kadar Sayfam'da gösterilir. */
  sonAd: (): string | null => Object.values(oku()).at(-1)?.kullaniciAdi ?? null,
  yaz: (uid: string, kullaniciAdi: string): void => yaz({ ...oku(), [uid]: { kullaniciAdi } }),
  sil: (uid: string): void => {
    const { [uid]: _silinen, ...kalan } = oku()
    yaz(kalan)
  },
}
