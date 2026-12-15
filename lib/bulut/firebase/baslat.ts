import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import { indexedDBLocalPersistence, initializeAuth, type Auth } from 'firebase/auth'
import { initializeFirestore, type Firestore, type FirestoreSettings } from 'firebase/firestore'
import { Capacitor } from '@capacitor/core'

/** Çevrimiçi projenin istemci yapılandırması; geri bildirimden bağımsız. */
export function yapilandirma(): FirebaseOptions {
  const proje = process.env.NEXT_PUBLIC_FIREBASE_PROJE_KIMLIGI?.trim() || ''
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_ANAHTARI?.trim() || '',
    projectId: proje,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_YETKILI_ALAN?.trim() || (proje ? `${proje}.firebaseapp.com` : ''),
    appId: process.env.NEXT_PUBLIC_FIREBASE_UYGULAMA_KIMLIGI?.trim() || '',
  }
}

export function yapilandirmaHazirMi(): boolean {
  const y = yapilandirma()
  return Boolean(y.apiKey && y.projectId && y.appId)
}

export function uygulamaAl(): FirebaseApp {
  if (!yapilandirmaHazirMi()) throw new Error('Firebase çevrimiçi yapılandırması eksik.')
  return getApps().length > 0 ? getApp() : initializeApp(yapilandirma())
}

let kimlikOrnegi: Auth | null = null

/**
 * `getAuth()` yerine `initializeAuth`: WebView'de popup/redirect çözücüsü
 * yüklenmesin (ek paket, gereksiz). Oturum IndexedDB'de kalır.
 * Doğrulanmadı: gerçek cihazda sınanmadı (plan §6, Faz 0 spike).
 */
export function kimlikAl(): Auth {
  kimlikOrnegi ??= initializeAuth(uygulamaAl(), { persistence: indexedDBLocalPersistence })
  return kimlikOrnegi
}

let firestoreOrnegi: Firestore | null = null

/**
 * Firestore ağ ayarı, platforma göre.
 *
 * iOS (WKWebView = WebKit): Safari/WebKit 26.4 ve sonrasında Firestore'un
 * fetch akışı (WebChannel + `useFetchStreams`) yanıtın son parçasını 30 sn'lik
 * sunucu canlı tut (keep-alive) sinyaline kadar tamponda tutuyor: `getDoc` ve
 * yazımlar 10-30 sn takılıyor, `onSnapshot` güncellemeleri kaçabiliyor.
 * Android (Chromium WebView) etkilenmiyor. Firebase ekibinin önerdiği geçici
 * çözüm: uzun yoklama (long-polling) ve fetch akışı kapalı.
 * Kaynak: https://github.com/firebase/firebase-js-sdk/issues/9789
 * `useFetchStreams` genel tipte yok ama SDK `initializeFirestore` ayarından
 * okuyor (kayıtta `{ useFetchStreams: varsayilan, ...ayarlar }`).
 */
export function firestoreAyarlari(platform: string): FirestoreSettings {
  if (platform !== 'ios') return {}
  return { experimentalForceLongPolling: true, useFetchStreams: false } as FirestoreSettings
}

/**
 * Firestore (bulut yedeği). Yerel kalıcı önbellek bilerek açılmıyor: tek
 * doğru kaynak zaten `lib/depo.ts`; ikinci bir yerel kopya hem yer kaplar
 * hem de "hangisi doğru" sorusunu açardı. Varsayılan bellek önbelleği yeter.
 */
export function firestoreAl(): Firestore {
  firestoreOrnegi ??= initializeFirestore(uygulamaAl(), firestoreAyarlari(Capacitor.getPlatform()))
  return firestoreOrnegi
}
