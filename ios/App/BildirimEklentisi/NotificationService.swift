import UserNotifications

/// Ortak turun anlık haberini karşılayan bildirim eklentisi (Notification
/// Service Extension).
///
/// Sorun: iPhone kilitliyken uygulama askıda; oda sahibi sayacı duraklatınca
/// bu telefonda kurulu yerel bitiş zili eski saatte çalıyordu. Worker
/// (`sunucu/oda-bildirim`) FCM üzerinden görünür bir bildirim ("@ad sayacı
/// duraklattı") gönderiyor; `mutable-content` sayesinde sistem onu göstermeden
/// önce bu eklentiyi çalıştırıyor. Eklenti eski zili iptal ediyor, sayaç
/// işliyorsa yenisini aynı kimlikle kuruyor. Uygulama açılınca web aynı
/// kimlikle yeniden kurar ya da iptal eder (`lib/bildirim.ts`), iki zil olmaz.
///
/// Gerçek iPhone'da denenmedi: eklentiden uygulamanın bekleyen yerel
/// bildirimine erişim Apple belgesinde açıkça yazmıyor.
final class NotificationService: UNNotificationServiceExtension {

    /// `lib/bildirim.ts` › `POMODORO_ID` (Capacitor kimliği metin olarak kullanır).
    private static let bildirimKimligi = "1"

    override func didReceive(_ request: UNNotificationRequest, withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void) {
        let icerik = request.content
        let veri = icerik.userInfo
        guard (veri["rabi"] as? String) == "oda" else {
            contentHandler(icerik)
            return
        }
        let merkez = UNUserNotificationCenter.current()
        merkez.removePendingNotificationRequests(withIdentifiers: [Self.bildirimKimligi])

        let isliyor = (veri["durum"] as? String) == "calisiyor"
        let bitisMs = Double((veri["bitis"] as? String) ?? "") ?? 0
        let mola = (veri["mola"] as? String) == "1"
        let kalan = bitisMs / 1000 - Date().timeIntervalSince1970
        guard isliyor, kalan > 1 else {
            contentHandler(icerik)
            return
        }
        // Metin `lib/pomodoro-bildirim-metni.ts` listelerinin ilk cümlesi; `CanliSayacEklentisi` ile aynı.
        let zil = UNMutableNotificationContent()
        zil.title = mola ? "Mola bitti" : "Seans bitti"
        zil.body = mola ? "Hazırsan bir tur daha?" : "Kalk, biraz su iç."
        zil.sound = .default
        let tetik = UNTimeIntervalNotificationTrigger(timeInterval: kalan, repeats: false)
        merkez.add(UNNotificationRequest(identifier: Self.bildirimKimligi, content: zil, trigger: tetik)) { _ in
            contentHandler(icerik)
        }
    }

    override func serviceExtensionTimeWillExpire() {
        // Süre doldu: bildirim olduğu gibi gösterilir; zil işi yarım kalmış olabilir.
    }
}
