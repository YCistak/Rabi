import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.fluxifyinteractive.rabi',
  appName: 'Rabi',
  webDir: 'out',
  ios: {
    // WebView yüklenirken arkası beyaz kalıyordu ve açılış ekranının krem
    // zemininden sonra bir kare beyaz yanıp sönüyordu. Açılış zemininin
    // yazıldığı yerlerden biri (bkz. LaunchScreen.storyboard).
    backgroundColor: '#F8F8F7',
    // Koyu temada yerli kod (`AnaDenetleyici`) WebView arkasını `AcilisZemini`
    // varlığıyla temaya göre değiştiriyor; buradaki ilk değer açık zemin.
    // Güvenli alanı iOS değil CSS veriyor (`--guvenli-ust`, `env()`); iOS da
    // içeriği kaydırsaydı boşluk iki kez uygulanırdı — Android'deki kuralın
    // aynısı.
    contentInset: 'never',
    // Uzun basışta bağlantının önizlemesi açılmasın: `touch-callout`un
    // kapattığı sistem menüsünün iOS'taki kardeşi (bkz. globals.css).
    allowsLinkPreview: false,
    preferredContentMode: 'mobile',
  },
  plugins: {
    // Oturumu JS SDK tutuyor (lib/bulut/firebase/kimlik.ts her çağrıda
    // `skipNativeAuth: true` veriyor); burada da aynısı, tutarsızlık olmasın.
    // E-posta/parola JS SDK ile, `providers` yalnız yerli kimlik sağlayıcılar.
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com', 'apple.com'],
    },
    // Ortak tur anlık bildirimi: uygulama öndeyken FCM bildirimi gösterilmez
    // (oda ekranı durumu zaten canlı görüyor; zili web kurar).
    FirebaseMessaging: {
      presentationOptions: [],
    },
  },
  experimental: {
    ios: {
      spm: {
        // SwiftPM paket kimliği çakışmasını önler (eklenti README'si).
        packageOptions: {
          '@capacitor-firebase/authentication': { symlink: true },
          '@capacitor-firebase/messaging': { symlink: true },
        },
        // Facebook SDK'sı gereksiz; yalnız Google trait'i açık.
        swiftToolsVersion: '6.1',
        packageTraits: {
          '@capacitor-firebase/authentication': ['Google'],
        },
      },
    },
  },
}

export default config
