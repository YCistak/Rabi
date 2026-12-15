// Geri bildirim hedefi çevrimiçi hesap/yedek projesinden bağımsızdır.
// Yapılandırılmadığında kayıtlar cihazdaki mevcut kuyrukta kalır.
const PROJE_KIMLIGI = process.env.NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_PROJE_KIMLIGI?.trim() ?? ''
const API_ANAHTARI = process.env.NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_API_ANAHTARI?.trim() ?? ''

/** Koleksiyon adları; Firestore kurallarındaki adlarla birebir. */
export const KOLEKSIYONLAR = {
  hataliSoru: 'hatali-sorular',
  geriBildirim: 'geri-bildirimler',
} as const

/** Kimlik ya da anahtar boşsa hiçbir şey gönderilmiyor; kayıtlar cihazda bekliyor. */
export function firestoreHazirMi(): boolean {
  return PROJE_KIMLIGI !== '' && API_ANAHTARI !== ''
}

/** Koleksiyona belge ekleyen REST ucu; belge kimliğini Firestore veriyor. */
export function koleksiyonAdresi(koleksiyon: string): string {
  if (!firestoreHazirMi()) throw new Error('Firebase geri bildirim yapılandırması eksik.')
  return `https://firestore.googleapis.com/v1/projects/${PROJE_KIMLIGI}/databases/(default)/documents/${koleksiyon}?key=${API_ANAHTARI}`
}
