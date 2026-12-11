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

export default nextConfig
