package com.fluxifyinteractive.rabi

import android.app.Application
import com.fluxifyinteractive.rabi.cokme.CokmeRaporu
import com.fluxifyinteractive.rabi.odak.OdakServisi
import com.fluxifyinteractive.rabi.tema.TemaAyari

/**
 * Uygulamanın Application sınıfı.
 *
 * Projede daha önce yoktu; Capacitor şablonu manifest'te `android:name`
 * vermiyor ve varsayılan `android.app.Application` kullanılıyordu. Çökme
 * raporlaması için gerekti: raporun okunabilmesini sağlayan sabit anahtarlar
 * (WebView sürümü, cihaz, derleme türü) **ilk etkinlik açılmadan önce**
 * yazılmalı, yoksa açılışta olan bir çökmede eksik kalıyorlar.
 *
 * Burada bilinçli olarak **yapılmayan** iki şey var:
 *
 * 1. Kendi `Thread.UncaughtExceptionHandler`'ımızı kurmuyoruz. Crashlytics
 *    kendi handler'ını kuruyor ve bir öncekini zincire alıyor; araya girmek
 *    zincirin kopmasına ve JVM çökmelerinin hiç raporlanmamasına yol açıyor.
 *    İhtiyaç olan yerde `CokmeRaporu.kaydet()` çağrılıyor.
 * 2. Toplamayı açmıyoruz ve **hiçbir zaman açmıyoruz**. Manifest'teki
 *    `firebase_crashlytics_collection_enabled=false` kalıcı: Crashlytics
 *    çökmeyi yakalayıp cihazda saklıyor ama kendiliğinden yüklemiyor.
 *    Yükleme kararı her çökmeden sonra kullanıcıya soruluyor
 *    (`CokmeEklentisi.bekleyen` / `gonder` / `sil`).
 */
class RabiUygulamasi : Application() {

    override fun onCreate() {
        super.onCreate()
        // Firebase'i ilkleyen ContentProvider `onCreate`'ten önce çalışıyor
        // (sistem sağlayıcıları `attachBaseContext` ile `onCreate` arasında
        // kuruyor), yani burada Crashlytics örneği hazır.
        CokmeRaporu.hazirla(this)
        // Gece modu ilk etkinlik açılmadan: açılış ekranı ve WebView zemini
        // daha ilk karede uygulamanın temasında çizilsin.
        TemaAyari.uygula(this)
        // Önceki süreç tur ortasında öldürüldüyse telefon Rahatsız Etme'de
        // kalmış olabilir; `onDestroy` gelmediği için burada geri alınıyor.
        OdakServisi.artakalanSusturmayiKaldir(this)
    }
}
