'use client'

/**
 * Giriş durumunu React'e bağlayan tek ince dosya (`geri-bildirim-kolu.ts`
 * geleneği). Mantık `KimlikSaglayici` arayüzünde; burada yalnız durum ve
 * "işlem sürüyor / ne söyleyeceğiz" var. Firebase'i bilmez.
 *
 * Bu kanca yalnızca çevrimiçi ekran açılınca bağlanır; bayrak kapalıyken
 * ekrana hiçbir yoldan girilmez, yani hiçbir şey yüklenmez ve ağa çıkılmaz.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import type { KimlikSaglayici, Kullanici } from './arayuzler/kimlik'
import type { Sonuc } from './hata'
import { kimlikSaglayiciAl } from './kablolama'

export type KimlikBilgisi = { tur: 'bilgi' | 'hata'; metin: string }

export type KimlikKolu = {
  /** Sağlayıcı yüklendi ve ilk oturum durumu geldi mi. */
  hazir: boolean
  /** Bayrak kapalı ya da adapter yüklenemedi: ekran çalışmaz. */
  kullanilamiyor: boolean
  kullanici: Kullanici | null
  epostaDogrulandi: boolean
  /** Apple girişi yalnız iOS'ta var (Android'de gösterilmez, plan §6). */
  appleVar: boolean
  mesgul: boolean
  bilgi: KimlikBilgisi | null
  googleIleGir: () => Promise<void>
  appleIleGir: () => Promise<void>
  epostaIleGir: (eposta: string, parola: string) => Promise<void>
  epostaIleKayitOl: (eposta: string, parola: string) => Promise<void>
  sifreSifirla: (eposta: string) => Promise<void>
  dogrulamaGonder: () => Promise<void>
  dogrulamayiYenile: () => Promise<void>
  cikisYap: () => Promise<void>
}

export function useKimlik(): KimlikKolu {
  const saglayici = useRef<KimlikSaglayici | null>(null)
  const [hazir, setHazir] = useState(false)
  const [kullanilamiyor, setKullanilamiyor] = useState(false)
  const [kullanici, setKullanici] = useState<Kullanici | null>(null)
  const [epostaDogrulandi, setEpostaDogrulandi] = useState(false)
  const [mesgul, setMesgul] = useState(false)
  const [bilgi, setBilgi] = useState<KimlikBilgisi | null>(null)

  useEffect(() => {
    let iptal = false
    let aboneligiBirak: (() => void) | undefined
    kimlikSaglayiciAl()
      .then((s) => {
        if (iptal) return
        if (!s) {
          setKullanilamiyor(true)
          setHazir(true)
          return
        }
        saglayici.current = s
        aboneligiBirak = s.dinle((k) => {
          setKullanici(k)
          setEpostaDogrulandi(k ? s.epostaDogrulandiMi() : false)
          setHazir(true)
        })
      })
      .catch(() => {
        if (iptal) return
        setKullanilamiyor(true)
        setHazir(true)
      })
    return () => {
      iptal = true
      aboneligiBirak?.()
    }
  }, [])

  /** İşlemi çalıştırır; `iptal` kodu sessiz geçilir, başarıda `basari` metni gösterilir. */
  const calistir = useCallback(async <T,>(is: (s: KimlikSaglayici) => Promise<Sonuc<T>>, basari?: string) => {
    const s = saglayici.current
    if (!s) return
    setMesgul(true)
    setBilgi(null)
    try {
      const sonuc = await is(s)
      if (sonuc.tamam) {
        if (basari) setBilgi({ tur: 'bilgi', metin: basari })
        // Doğrulama yenilemesi `dinle` tetiklemez; durumu elle tazele.
        setEpostaDogrulandi(s.mevcut() ? s.epostaDogrulandiMi() : false)
      } else if (sonuc.hata.kod !== 'iptal') {
        setBilgi({ tur: 'hata', metin: sonuc.hata.message })
      }
    } finally {
      setMesgul(false)
    }
  }, [])

  return {
    hazir,
    kullanilamiyor,
    kullanici,
    epostaDogrulandi,
    appleVar: Capacitor.getPlatform() === 'ios',
    mesgul,
    bilgi,
    googleIleGir: () => calistir((s) => s.girisYap('google')),
    appleIleGir: () => calistir((s) => s.girisYap('apple')),
    epostaIleGir: (e, p) => calistir((s) => s.epostaIleGiris(e, p)),
    epostaIleKayitOl: async (e, p) => {
      await calistir((s) => s.epostaIleKayit(e, p))
      // Kayıt başarılıysa doğrulama e-postası hemen gönderilir (plan §6.2).
      if (saglayici.current?.mevcut()) {
        await calistir((s) => s.dogrulamaGonder(), 'Hesap açıldı. Doğrulama e-postası gönderildi; gelen kutunu ve spam klasörünü kontrol et.')
      }
    },
    sifreSifirla: (e) =>
      calistir((s) => s.sifreSifirla(e), 'Bu adreste bir hesap varsa şifre sıfırlama e-postası gönderildi. Günlük gönderim sınırı olduğundan birkaç dakika bekle.'),
    dogrulamaGonder: () => calistir((s) => s.dogrulamaGonder(), 'Doğrulama e-postası gönderildi.'),
    dogrulamayiYenile: async () => {
      const s = saglayici.current
      if (!s) return
      setMesgul(true)
      setBilgi(null)
      const sonuc = await s.dogrulamayiYenile()
      setMesgul(false)
      if (!sonuc.tamam) {
        if (sonuc.hata.kod !== 'iptal') setBilgi({ tur: 'hata', metin: sonuc.hata.message })
        return
      }
      setEpostaDogrulandi(sonuc.deger)
      if (!sonuc.deger) setBilgi({ tur: 'bilgi', metin: 'E-posta henüz doğrulanmamış. Bağlantıya dokunduktan sonra tekrar dene.' })
    },
    cikisYap: () => calistir((s) => s.cikisYap()),
  }
}
