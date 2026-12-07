package com.fluxifyinteractive.rabi.odak

/** Yalnız bu servis örneğinin başarılı şekilde uyguladığı süzgeci takip eder. */
internal class OdakSuzgeci(private val oncelik: Int, private val tumu: Int) {
    private enum class Sahiplik { UYGULAMA, GENEL }

    private var sahiplik: Sahiplik? = null

    fun etkinlestir(uygulamaKurali: Boolean, anlik: () -> Int, uygula: (Int) -> Unit) {
        // Uygulama içinden devam ederken servis aynı kalabilir.
        if (sahiplik != null) return
        // Eski Android: zaten etkin bir Rahatsız Etme seçimini değiştirme.
        if (!uygulamaKurali && anlik() != tumu) return
        uygula(oncelik)
        sahiplik = if (uygulamaKurali) Sahiplik.UYGULAMA else Sahiplik.GENEL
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
