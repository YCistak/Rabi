// Next, .env.local dosyasını bu yapılandırmayı yüklemeden önce okur.
export function firebaseDerlemeAyarlariniDogrula(env) {
  if (!['0', '1', undefined, ''].includes(env.NEXT_PUBLIC_BULUT_ACIK)) {
    throw new Error('NEXT_PUBLIC_BULUT_ACIK yalnızca 0 veya 1 olabilir.')
  }
  const bulutAlanlari = [
    'NEXT_PUBLIC_FIREBASE_PROJE_KIMLIGI',
    'NEXT_PUBLIC_FIREBASE_API_ANAHTARI',
    'NEXT_PUBLIC_FIREBASE_UYGULAMA_KIMLIGI',
  ]
  const geriBildirimAlanlari = [
    'NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_PROJE_KIMLIGI',
    'NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_API_ANAHTARI',
  ]
  const dolu = (anahtar) => Boolean(env[anahtar]?.trim())
  const kontrol = (alanlar) => {
    const eksik = alanlar.filter((anahtar) => !dolu(anahtar))
    if (eksik.length) throw new Error('Firebase yapılandırması eksik: ' + eksik.join(', '))
  }
  if (env.NEXT_PUBLIC_BULUT_ACIK === '1') kontrol(bulutAlanlari)
  if (geriBildirimAlanlari.some(dolu)) kontrol(geriBildirimAlanlari)
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Capacitor WebView'e gömülecek statik HTML üretilir; sunucu yok.
  output: 'export',
  images: { unoptimized: true },
  // Çevrimiçi bayrağı her zaman bir değerle (0/1) derlemeye gömülür. Tanımsız
  // bırakılsa Next `process.env…`i yerinde bırakır ve kapalı yoldaki kod
  // (Firebase parçası, Çevrimiçi ekranı) derlemeden ayıklanmazdı.
  env: {
    NEXT_PUBLIC_BULUT_ACIK: process.env.NEXT_PUBLIC_BULUT_ACIK === '1' ? '1' : '0',
    // Ortak tur anlık bildirim Worker'ı (`sunucu/oda-bildirim`). Boşsa özellik
    // kapalı: jeton üretilmez, yazılmaz, Worker'a gidilmez.
    NEXT_PUBLIC_ODA_BILDIRIM_ADRESI: process.env.NEXT_PUBLIC_ODA_BILDIRIM_ADRESI ?? '',
  },
}

export default () => {
  firebaseDerlemeAyarlariniDogrula(process.env)
  return nextConfig
}
