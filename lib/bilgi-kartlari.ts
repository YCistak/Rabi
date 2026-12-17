/** Ana sayfadaki bilgi kartının dersi; rengi `--konu-<ders>-dolgu`. */
export type BilgiDersi = 'turkce' | 'tarih' | 'cografya' | 'biyoloji' | 'kimya'

export type Bilgi = {
  ders: BilgiDersi
  dersAdi: string
  ikon: string
  soru: string
  cevap: string
  /** Cevabın yanında kalan kısa bilgi; kutu dar olunca yazılmıyor. */
  ek: string
}

/**
 * Deneme takımı (kullanıcı "bir deneyeyim" dedi, 2026-12-17): her dersten bir
 * bilgi. Soru iPhone 14'te kutunun tek satırına sığmalı (`EN_UZUN_SORU`).
 */
export const BILGILER: readonly Bilgi[] = [
  { ders: 'turkce', dersAdi: 'Edebiyat', ikon: '📖', soru: 'Kürk Mantolu Madonna kimin?', cevap: 'Sabahattin Ali', ek: '1943’te basıldı' },
  { ders: 'tarih', dersAdi: 'Tarih', ikon: '⚔️', soru: 'Malazgirt Savaşı hangi yıl?', cevap: '1071', ek: 'Anadolu’nun kapısı açıldı' },
  { ders: 'biyoloji', dersAdi: 'Biyoloji', ikon: '🔬', soru: 'Hücrenin enerji santrali?', cevap: 'Mitokondri', ek: 'Solunumla ATP üretir' },
  { ders: 'cografya', dersAdi: 'Coğrafya', ikon: '🌍', soru: 'Türkiye’nin en büyük gölü?', cevap: 'Van Gölü', ek: 'Suyu tuzlu ve sodalı' },
  { ders: 'kimya', dersAdi: 'Kimya', ikon: '🧪', soru: 'Altının simgesi nedir?', cevap: 'Au', ek: 'Latincesi “aurum”' },
]

export const EN_UZUN_SORU = 28
/** 360 piksellik telefonda tek satır. */
export const EN_UZUN_EK = 25
