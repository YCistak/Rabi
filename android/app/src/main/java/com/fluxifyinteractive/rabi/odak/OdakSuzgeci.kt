package com.fluxifyinteractive.rabi.odak

import android.content.Context

/**
 * Süzgeç sahipliğinin saklandığı yer.
 *
 * Sahiplik yalnız bellekte tutulduğunda süreç öldürüldüğünde (düşük bellek,
 * zorla durdurma, üreticinin kaydırınca öldürmesi) `onDestroy` hiç gelmiyor
 * ve telefon süresiz olarak "yalnız öncelikli" Rahatsız Etme'de kalıyordu.
 * Kalıcı kayıt sayesinde bir sonraki süreç açılışında
 * (`OdakServisi.artakalanSusturmayiKaldir`) eski hâle dönülüyor.
 */
internal interface SahiplikKaydi {
    fun oku(): String?
    fun yaz(deger: String?)
}

/** Testlerde ve kalıcılık gerekmeyen yerde kullanılan bellek içi kayıt. */
internal class BellekKaydi : SahiplikKaydi {
    private var deger: String? = null
    override fun oku(): String? = deger
    override fun yaz(deger: String?) {
        this.deger = deger
    }
}

/** SharedPreferences'ta duran kayıt; `commit` ile yazılıyor ki süreç hemen ölse de kalsın. */
internal class TercihKaydi(baglam: Context) : SahiplikKaydi {
    private val tercihler = baglam.applicationContext
        .getSharedPreferences(DOSYA, Context.MODE_PRIVATE)

    override fun oku(): String? = tercihler.getString(ANAHTAR, null)

    override fun yaz(deger: String?) {
        val duzenle = tercihler.edit()
        if (deger == null) duzenle.remove(ANAHTAR) else duzenle.putString(ANAHTAR, deger)
        duzenle.commit()
    }

    private companion object {
        const val DOSYA = "odak-suzgeci"
        const val ANAHTAR = "sahiplik"
    }
}

/** Bu uygulamanın başarılı şekilde uyguladığı süzgeci takip eder. */
internal class OdakSuzgeci(
    private val oncelik: Int,
    private val tumu: Int,
    private val kayit: SahiplikKaydi = BellekKaydi(),
) {
    private enum class Sahiplik { UYGULAMA, GENEL }

    private var sahiplik: Sahiplik?
        get() = kayit.oku()?.let { ad -> Sahiplik.values().firstOrNull { it.name == ad } }
        set(deger) = kayit.yaz(deger?.name)

    fun etkinlestir(uygulamaKurali: Boolean, anlik: () -> Int, uygula: (Int) -> Unit) {
        // Uygulama içinden devam ederken servis aynı kalabilir.
        if (sahiplik != null) return
        // Eski Android: zaten etkin bir Rahatsız Etme seçimini değiştirme.
        if (!uygulamaKurali && anlik() != tumu) return
        // Önce kayıt, sonra süzgeç: arada süreç ölürse açılışta `birak`
        // dokunulmamış süzgece bakar ve (GENEL'de) onu olduğu gibi korur.
        sahiplik = if (uygulamaKurali) Sahiplik.UYGULAMA else Sahiplik.GENEL
        try {
            uygula(oncelik)
        } catch (hata: Exception) {
            sahiplik = null
            throw hata
        }
    }

    fun birak(anlik: () -> Int, uygula: (Int) -> Unit) {
        when (sahiplik) {
            // ALL yalnızca bu uygulamanın örtük kuralını devre dışı bırakır.
            Sahiplik.UYGULAMA -> uygula(tumu)
            // Kullanıcı bu arada başka bir süzgeç seçtiyse onu koru.
            Sahiplik.GENEL -> if (anlik() == oncelik) uygula(tumu)
            null -> return
        }
        sahiplik = null
    }
}
