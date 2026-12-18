package com.fluxifyinteractive.rabi.oda

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager
import com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher
import com.fluxifyinteractive.rabi.PomodoroKapanis
import com.fluxifyinteractive.rabi.R
import com.google.firebase.messaging.RemoteMessage
import io.capawesome.capacitorjs.plugins.firebase.messaging.MessagingService

/**
 * Ortak turun anlık haberi (Worker → FCM, `sunucu/oda-bildirim`).
 *
 * Sorun: oda sahibi sayacı duraklatınca, görevi silinmiş ya da uyuyan
 * telefondaki uygulama bunu öğrenemiyordu ve bitiş zili eski saatte
 * çalıyordu. Yüksek öncelikli veri iletisi süreci uyandırıp buraya getirir:
 * eski zil iptal edilir, işleyen turda yenisi kurulur. Uygulama açılınca web
 * aynı kimlikle (`POMODORO_ID`) yeniden kurar ya da iptal eder, iki zil olmaz.
 *
 * Eklentinin kendi servisi (`MessagingService`) manifestte bununla
 * değiştirildi; jeton ve iletiler yine ona (`super`) gider.
 */
class OdaBildirimServisi : MessagingService() {

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        val veri = remoteMessage.data
        if (veri["rabi"] != "oda") return
        runCatching {
            OdaZili.uygula(
                this,
                isliyor = veri["durum"] == "calisiyor",
                bitisMs = veri["bitis"]?.toLongOrNull() ?: 0L,
                mola = veri["mola"] == "1",
            )
        }
    }
}

object OdaZili {
    /** `lib/bildirim.ts` › `POMODORO_ID`; eklentinin alarmıyla aynı kimlik. */
    private const val BILDIRIM_ID = 1

    fun uygula(baglam: Context, isliyor: Boolean, bitisMs: Long, mola: Boolean) {
        PomodoroKapanis.bekleyenBildirimiIptalEt(baglam)
        if (!isliyor || bitisMs - System.currentTimeMillis() < 1000) return
        kur(baglam, bitisMs, mola)
    }

    /**
     * Zili eklentinin alarmıyla aynı biçimde kurar: aynı alıcı
     * (`TimedNotificationPublisher`) ve aynı `requestCode`. Böylece web'in
     * `LocalNotifications.cancel` çağrısı bunu da iptal eder.
     */
    private fun kur(baglam: Context, bitisMs: Long, mola: Boolean) {
        val bildirimler = baglam.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val kanal = LocalNotificationManager.DEFAULT_NOTIFICATION_CHANNEL_ID
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && bildirimler.getNotificationChannel(kanal) == null) {
            // Eklenti ilk açılışta kuruyor; yine de yoksa aynı adla.
            bildirimler.createNotificationChannel(NotificationChannel(kanal, "Default", NotificationManager.IMPORTANCE_DEFAULT))
        }
        val acilis = baglam.packageManager.getLaunchIntentForPackage(baglam.packageName)
        val dokunma = acilis?.let {
            PendingIntent.getActivity(baglam, BILDIRIM_ID, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        val yapici = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(baglam, kanal) else Notification.Builder(baglam)
        // Metin `lib/pomodoro-bildirim-metni.ts` listelerinin ilk cümlesi; biri değişirse öteki de.
        val bildirim = yapici
            .setSmallIcon(R.drawable.ic_bildirim)
            .setLargeIcon(BitmapFactory.decodeResource(baglam.resources, R.mipmap.ic_launcher))
            .setColor(Color.parseColor("#D9622F"))
            .setContentTitle(if (mola) "Mola bitti" else "Seans bitti")
            .setContentText(if (mola) "Hazırsan bir tur daha?" else "Kalk, biraz su iç.")
            .setAutoCancel(true)
            .apply { if (dokunma != null) setContentIntent(dokunma) }
            .build()

        val niyet = Intent(baglam, TimedNotificationPublisher::class.java)
            .putExtra(LocalNotificationManager.NOTIFICATION_INTENT_KEY, BILDIRIM_ID)
            .putExtra(TimedNotificationPublisher.NOTIFICATION_KEY, bildirim)
        var bayraklar = PendingIntent.FLAG_CANCEL_CURRENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) bayraklar = bayraklar or PendingIntent.FLAG_MUTABLE
        val bekleyen = PendingIntent.getBroadcast(baglam, BILDIRIM_ID, niyet, bayraklar)
        val alarm = baglam.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val tam = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarm.canScheduleExactAlarms()
        if (tam) alarm.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, bitisMs, bekleyen)
        else alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, bitisMs, bekleyen)
    }
}
