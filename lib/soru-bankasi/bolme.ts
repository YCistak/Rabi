/**
 * Bölünmüş soru ekranının panel boyu — saf hesap.
 *
 * Soru çözerken ve incelerken ekran ikiye ayrılır: üstte soru (küçülerek
 * sığar), altta Karalama / Çözüm paneli. Değerler kullanıcının onayladığı
 * taslaktan (2026-12): karalama hiçbir soruda ekranın %45'inden dar açılmaz;
 * soru okunur büyüklükte (%85) sığıyorsa panel %55'e kadar büyür.
 */

/** Kapalı panelin yalnız başlık satırı. */
export const PANEL_BASLIGI = 58
/** Başlık + araç şeridi + ~124 px karalama. */
export const PANEL_EN_AZ = 236
/** Çok uzun soruda (incelemede) inilebilecek en kısa panel. */
export const PANEL_SIKI = 210
/** Sürükleyerek açılabilecek en büyük oran. */
export const PANEL_EN_COK_ORAN = 0.86
/** Bundan kısa bırakılan panel kapanır. */
export const KAPANMA_PAYI = 70
/** Soru çözerken soru en çok bu kadar küçülür; daha uzunsa üst bölmede kayar. */
export const SIGDIRMA_EN_AZ = 0.6
/** İncelemede soru hep bütün görünsün diye daha çok küçülebilir. */
export const INCELEME_SIGDIRMA_EN_AZ = 0.42
const KARALAMA_PAYI = 0.45

// Alt sınır üstünden önce gelir: çok kısa ekranda da panel en az başlık + şerit kadar.
const aralikta = (deger: number, enAz: number, enCok: number) => Math.max(enAz, Math.min(enCok, deger))

/**
 * Panel açılırken ilk boyu (px). `govde`: iki bölmenin toplam yüksekliği,
 * `soru`: sorunun %100'deki yüksekliği.
 */
export function otoPanelYuksekligi(tur: 'coz' | 'incele', govde: number, soru: number): number {
  if (tur === 'coz') return aralikta(govde - soru * 0.85 - 8, Math.max(PANEL_EN_AZ, govde * KARALAMA_PAYI), govde * 0.55)
  // İncelemede çözüm kendi içinde kayar: önce soru ve şıklar tam görünsün.
  let h = aralikta(govde - soru * 0.85 - 8, PANEL_EN_AZ, govde * 0.5)
  if ((govde - h - 6) / soru < SIGDIRMA_EN_AZ) h = Math.max(PANEL_SIKI, govde - soru * 0.6 - 8)
  return h
}

/** Saklanan oran → px; ekran boyu değişince de sınırlar korunur. */
export function panelYuksekligi(oran: number, govde: number): number {
  return Math.round(aralikta(oran * govde, Math.min(PANEL_SIKI, govde), govde * PANEL_EN_COK_ORAN))
}

/** Başlığı sürüklerken panelin boyu: yukarı çekmek büyütür. */
export function suruklenenYukseklik(baslangic: number, dy: number, govde: number): number {
  return aralikta(baslangic - dy, PANEL_BASLIGI, govde * PANEL_EN_COK_ORAN)
}

export function surukleyinceKapanirMi(yukseklik: number): boolean {
  return yukseklik < PANEL_BASLIGI + KAPANMA_PAYI
}
