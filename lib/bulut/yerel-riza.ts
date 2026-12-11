import type { RizaDeposu, RizaKaydi } from './arayuzler/riza'

/**
 * Rıza kaydının `localStorage` karşılığı. Uygulama verisi değil, cihaz başına
 * çevrimiçi durumudur: yedeğe girmez, `ANAHTARLAR`da yoktur ve "hesabı sil"
 * dışında silinmez. Faz 1'de bulut senkronu aynı arayüze eklenecek.
 */
export const RIZA_ANAHTARI = 'rabi-cevrimici-riza'

type Harita = Record<string, RizaKaydi>

function oku(): Harita {
  try {
    const ham = localStorage.getItem(RIZA_ANAHTARI)
    const veri: unknown = ham ? JSON.parse(ham) : {}
    return veri && typeof veri === 'object' && !Array.isArray(veri) ? (veri as Harita) : {}
  } catch {
    return {}
  }
}

function yaz(harita: Harita): void {
  try {
    if (Object.keys(harita).length === 0) localStorage.removeItem(RIZA_ANAHTARI)
    else localStorage.setItem(RIZA_ANAHTARI, JSON.stringify(harita))
  } catch {
    // Depo kapalıysa rıza kalıcı olmaz; kullanıcıya her açılışta yeniden sorulur.
  }
}

/** Bu cihazda hiç giriş yapılmış mı (kabul kaydı girişte yazılır). Ağa çıkmadan cevaplar. */
export const girisIziVar = (): boolean => Object.keys(oku()).length > 0

export const yerelRizaDeposu: RizaDeposu = {
  oku: (uid) => oku()[uid] ?? null,
  yaz: (uid, kayit) => yaz({ ...oku(), [uid]: kayit }),
  temizle: (uid) => {
    const { [uid]: _silinen, ...kalan } = oku()
    yaz(kalan)
  },
}
