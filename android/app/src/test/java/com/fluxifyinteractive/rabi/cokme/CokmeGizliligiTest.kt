package com.fluxifyinteractive.rabi.cokme

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CokmeGizliligiTest {
    @Test
    fun statikDosyaAdiDisindakiAdresBilgisiGonderilmez() {
        assertEquals("test-abc.js", yerelRaporDosyasi("https://localhost/_next/static/chunks/test-abc.js?secim=1#bolum"))
    }

    @Test
    fun hariciVeYerelDosyaAdresleriTutulmaz() {
        for (adres in listOf(
            "https://example.org/_next/static/chunks/test.js",
            "content://local/dosya",
            "file:///data/dosya.js",
            "data:text/plain,ornek",
            "https://localhost/ders/not.js",
            "https://localhost/_next/static/chunks/%74est.js",
            "",
        )) assertNull(yerelRaporDosyasi(adres))
    }
}
