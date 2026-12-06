package com.fluxifyinteractive.rabi.odak

import org.junit.Assert.assertEquals
import org.junit.Test

class OdakSuzgeciTest {
    private val tumu = 1
    private val oncelik = 2
    private val alarmlar = 4

    @Test
    fun ayniServisteDevamEtmekGenelSuzgeciAcikBirakmaz() {
        val suzgec = OdakSuzgeci(oncelik, tumu)
        var anlik = tumu
        val ayarlar = mutableListOf<Int>()
        val uygula: (Int) -> Unit = { ayarlar.add(it); anlik = it }
        suzgec.etkinlestir(false, { anlik }, uygula)
        suzgec.etkinlestir(false, { anlik }, uygula)
        suzgec.birak({ anlik }, uygula)
        assertEquals(listOf(oncelik, tumu), ayarlar)
    }

    @Test
    fun kullanicininOncedenSectigiModuDegistirmez() {
        val suzgec = OdakSuzgeci(oncelik, tumu)
        val ayarlar = mutableListOf<Int>()
        suzgec.etkinlestir(false, { alarmlar }, { ayarlar.add(it) })
        suzgec.birak({ alarmlar }, { ayarlar.add(it) })
        assertEquals(emptyList<Int>(), ayarlar)
    }

    @Test
    fun kullanicininSonradanSectigiModuDegistirmez() {
        val suzgec = OdakSuzgeci(oncelik, tumu)
        val ayarlar = mutableListOf<Int>()
        suzgec.etkinlestir(false, { tumu }, { ayarlar.add(it) })
        suzgec.birak({ alarmlar }, { ayarlar.add(it) })
        assertEquals(listOf(oncelik), ayarlar)
    }

    @Test
    fun yeniAndroiddeYalnizUygulamaninKuraliKapatilir() {
        val suzgec = OdakSuzgeci(oncelik, tumu)
        val ayarlar = mutableListOf<Int>()
        suzgec.etkinlestir(true, { alarmlar }, { ayarlar.add(it) })
        suzgec.birak({ alarmlar }, { ayarlar.add(it) })
        suzgec.birak({ alarmlar }, { ayarlar.add(it) })
        assertEquals(listOf(oncelik, tumu), ayarlar)
    }
}
