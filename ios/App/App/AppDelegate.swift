import UIKit
import AVFoundation
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Ses telefonun sessiz tuşuna uymuyor: WKWebView'ın sesi varsayılan
        // olarak "ortam" türünde ve sessizdeyken oyun efektleri, geri sayım ve
        // Pomodoro'nun lo-fi'ı hiç duyulmuyordu. Kullanıcı sessizde de çalmasını
        // istedi; sesleri ayrıca Ayarlar'daki anahtarlar susturuyor.
        //
        // `.mixWithOthers` şart: o olmadan "çalma" türü başka uygulamanın
        // sesini kesiyor ve bir oyun efekti, öğrencinin arkada dinlediği
        // müziği durdururdu. Hata yutuluyor — oturum kurulamazsa ses eskisi
        // gibi sessiz tuşuna uyar, uygulama çalışmaya devam eder.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])

        // Kilit ekranındaki sayacın düğmeleri (`PomodoroKomutuNiyeti`). Burada,
        // köprüde değil: düğme uygulamayı arka planda uyandırabiliyor ve o
        // sırada ne sahne ne WebView kurulmuş oluyor.
        PomodoroKomutuKoprusu.isleyici = { komut in
            await CanliSayacEklentisi.komutIsle(komut)
        }
        webVerisiniYedektenCikar()
        return true
    }

    /// WKWebView'ın localStorage ve IndexedDB'si (`Library/WebKit`) iOS'ta
    /// varsayılan olarak iCloud ve bilgisayar yedeğine giriyordu. Android'de
    /// bütün uygulama verisi yedekten bilerek çıkarılmış durumda
    /// (`veri_aktarim_kurallari.xml`); veri yalnız Ayarlar'daki elle dışa
    /// aktarımla taşınıyor. iOS da aynı kurala uysun diye klasör her açılışta
    /// yedek dışı işaretleniyor. Klasör henüz yoksa önce oluşturuluyor:
    /// olmayan bir yola işaret konamıyor ve WebKit onu sonradan açıyor.
    private func webVerisiniYedektenCikar() {
        let dosyalar = FileManager.default
        guard var klasor = dosyalar.urls(for: .libraryDirectory, in: .userDomainMask).first?
            .appendingPathComponent("WebKit", isDirectory: true) else { return }
        do {
            try dosyalar.createDirectory(at: klasor, withIntermediateDirectories: true)
            var degerler = URLResourceValues()
            degerler.isExcludedFromBackup = true
            try klasor.setResourceValues(degerler)
        } catch {
            // İşaret konamazsa uygulama yine açılmalı; bir sonraki açılışta denenir.
        }
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    // Ortak tur anlık bildirimi: APNs kaydı ve uzak bildirim Firebase
    // Messaging eklentisine iletilir (eklenti README'si). Jeton yalnız anlık
    // bildirim açık bir derlemede, odaya girerken istenir (`lib/bulut/firebase/anlik.ts`).
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func application(_ application: UIApplication, didReceiveRemoteNotification userInfo: [AnyHashable: Any], fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void) {
        NotificationCenter.default.post(name: Notification.Name("didReceiveRemoteNotification"), object: completionHandler, userInfo: userInfo)
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}
