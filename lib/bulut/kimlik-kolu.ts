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
import type { RizaGirdisi, RizaKarari } from './riza'
import { rizaGecerliMi, rizaVer as rizaKaydet } from './riza'
import { hesabiSilVeTemizle, yasReddiniUygula, yenidenGirisIslevi } from './hesap-silme'
import { yerelRizaDeposu } from './yerel-riza'
import { arkadasServisiAl, bulutDepoAl, kimlikSaglayiciAl, odaServisiAl } from './kablolama'
import { yayinDurumunuSifirla } from './arkadas/yayinci'
import { yerelProfilIpucu } from './yerel-profil'
import { tamamBos } from './hata'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { senkronDurumunuSil, senkronuDurdur } from './senkron/baslatici'
import { GECERSIZ_EPOSTA_METNI, alanAdiDenetle } from './eposta-alan-adi'

export type KimlikBilgisi = { tur: 'bilgi' | 'hata'; metin: string }

export type KimlikKolu = {
  /** Sağlayıcı yüklendi ve ilk oturum durumu geldi mi. */
  hazir: boolean
  /** Bayrak kapalı ya da adapter yüklenemedi: ekran çalışmaz. */
  kullanilamiyor: boolean
  kullanici: Kullanici | null
  epostaDogrulandi: boolean
  /**
   * Bulut yedeği, arkadaşlar, sıralama ve oda kullanılabilir mi: Google/Apple ya da
   * e-postası doğrulanmış hesap. Doğrulanmamış e-posta hesabı yalnız çıkış yapabilir,
   * doğrulama bağlantısını yenileyebilir ve hesabını silebilir.
   */
  cevrimiciKullanilabilir: boolean
  /** "Tekrar gönder" için kalan bekleme (sn); 0 ise gönderilebilir. */
  tekrarGonderBekleme: number
  /** Apple girişi yalnız iOS'ta var (Android'de gösterilmez, plan §6). */
  appleVar: boolean
  mesgul: boolean
  bilgi: KimlikBilgisi | null
  googleIleGir: () => Promise<void>
  appleIleGir: () => Promise<void>
  epostaIleGir: (eposta: string, parola: string) => Promise<void>
  /** Önce alan adını denetler (DNS), sonra hesap açar; başarılıysa doğrulama e-postası da hemen gider. */
  epostaIleKayitOl: (eposta: string, parola: string) => Promise<void>
  sifreSifirla: (eposta: string) => Promise<void>
  dogrulamaGonder: () => Promise<void>
  dogrulamayiYenile: () => Promise<void>
  cikisYap: () => Promise<void>
  /** Bu hesap için bu sürümün yaş + rıza kaydı geçerli mi. */
  rizaVar: boolean
  /**
   * Az önce 13 yaş altı beyanı yapıldı (giriş ekranında nazik ret gösterilir):
   * yeni hesap silindi, silinemedi (çıkış yapıldı) ya da eski hesaptan çıkış.
   */
  yasReddi: false | 'silindi' | 'silinemedi' | 'cikis'
  /** Formu değerlendirir; tamamsa kaydeder, 13 altıysa yeni hesabı siler (olmazsa çıkış yapar). */
  rizaVer: (girdi: RizaGirdisi) => Promise<RizaKarari>
  /**
   * Hesabı siler. Apple'da her zaman, öbürlerinde `zorunluYenidenGiris` ile
   * önce taze giriş yaptırılır. Başarıyla biterse `true`.
   */
  hesabiSil: (zorunluYenidenGiris?: boolean) => Promise<boolean>
  /** Silme `yenidenGirisGerek` ile durdu; ekran "yeniden giriş yap ve sil" sunar. */
  yenidenGirisGerek: boolean
}

/** Doğrulama e-postasını art arda göndermeye karşı bekleme (sn). */
export const DOGRULAMA_BEKLEME_SN = 60

/** Silme hatalarının Türkçe karşılığı; öbür hatalar adapter'ın kendi mesajıyla gösterilir. */
export function silmeHataMetni(kod: string, mesaj: string): string {
  if (kod === 'yenidenGirisGerek') return 'Güvenlik için önce yeniden giriş yapman gerekiyor.'
  if (kod === 'gecersiz') return 'Hesap silinemedi: doğrulama bilgisi alınamadı. Yeniden giriş yapıp tekrar dene.'
  return mesaj
}

/**
 * Çalışma Odası kayıtları (oda, davetler, presence) hesapla birlikte silinir.
 * EN İYİ ÇABA: RTDB henüz kurulu değilse ya da çevrimdışıysa hesap silme
 * engellenmez (oda verisi zaten kısa ömürlüdür, en çok 12 saat); toplam bekleme
 * sınırlıdır. Yalnız bayrak açıkken bir şey yapar.
 */
async function odaVerisiniSil(uid: string): Promise<void> {
  try {
    const oda = await odaServisiAl(uid, '', () => true)
    if (!oda) return
    oda.baglan()
    try {
      await Promise.race([oda.hesapVerisiniSil(), new Promise((coz) => setTimeout(coz, 20_000))])
    } finally {
      await Promise.race([oda.kapat(), new Promise((coz) => setTimeout(coz, 3_000))])
    }
  } catch {
    // Sessiz: hesap silmeyi oda temizliği engellemez.
  }
}

export function useKimlik(): KimlikKolu {
  const saglayici = useRef<KimlikSaglayici | null>(null)
  const [hazir, setHazir] = useState(false)
  const [kullanilamiyor, setKullanilamiyor] = useState(false)
  const [kullanici, setKullanici] = useState<Kullanici | null>(null)
  const [epostaDogrulandi, setEpostaDogrulandi] = useState(false)
  const [mesgul, setMesgul] = useState(false)
  // Son doğrulama e-postasının gönderildiği an (epoch ms) ve ekranı tazeleyen saniye sayacı.
  const [sonGonderim, setSonGonderim] = useState<number | null>(null)
  const [simdi, setSimdi] = useState(() => Date.now())
  const [bilgi, setBilgi] = useState<KimlikBilgisi | null>(null)
  const [rizaVar, setRizaVar] = useState(false)
  const [yasReddi, setYasReddi] = useState<KimlikKolu['yasReddi']>(false)
  const [yenidenGirisGerek, setYenidenGirisGerek] = useState(false)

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
          setRizaVar(k ? rizaGecerliMi(yerelRizaDeposu.oku(k.uid)) : false)
          if (k) setYasReddi(false)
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

  useEffect(() => {
    if (sonGonderim === null) return
    const t = setInterval(() => {
      const n = Date.now()
      setSimdi(n)
      if (n - sonGonderim >= DOGRULAMA_BEKLEME_SN * 1000) clearInterval(t)
    }, 1000)
    return () => clearInterval(t)
  }, [sonGonderim])

  const tekrarGonderBekleme =
    sonGonderim === null ? 0 : Math.max(0, Math.ceil((sonGonderim + DOGRULAMA_BEKLEME_SN * 1000 - simdi) / 1000))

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
    cevrimiciKullanilabilir: cevrimiciKullanilabilirMi(kullanici, epostaDogrulandi),
    tekrarGonderBekleme,
    appleVar: Capacitor.getPlatform() === 'ios',
    mesgul,
    bilgi,
    googleIleGir: () => calistir((s) => s.girisYap('google')),
    appleIleGir: () => calistir((s) => s.girisYap('apple')),
    epostaIleGir: (e, p) => calistir((s) => s.epostaIleGiris(e, p)),
    epostaIleKayitOl: async (e, p) => {
      if (!saglayici.current) return
      // Yazım hatalı alan adıyla hesap açılmasın (yalnız alan adı sorulur; ağ hatasında engellemez).
      setMesgul(true)
      setBilgi(null)
      const alan = await alanAdiDenetle(e)
      setMesgul(false)
      if (alan === 'gecersiz') {
        setBilgi({ tur: 'hata', metin: GECERSIZ_EPOSTA_METNI })
        return
      }
      await calistir((s) => s.epostaIleKayit(e, p))
      // Kayıt başarılıysa doğrulama e-postası hemen gönderilir (plan §6.2).
      if (saglayici.current?.mevcut()) {
        await calistir((s) => s.dogrulamaGonder(), 'Hesap açıldı. Doğrulama e-postası gönderildi; gelen kutunu ve spam klasörünü kontrol et.')
        setSonGonderim(Date.now())
        setSimdi(Date.now())
      }
    },
    sifreSifirla: (e) =>
      calistir((s) => s.sifreSifirla(e), 'Bu adreste bir hesap varsa şifre sıfırlama e-postası gönderildi. Günlük gönderim sınırı olduğundan birkaç dakika bekle.'),
    dogrulamaGonder: async () => {
      if (tekrarGonderBekleme > 0) return
      const s = saglayici.current
      if (!s) return
      setMesgul(true)
      setBilgi(null)
      try {
        const sonuc = await s.dogrulamaGonder()
        if (sonuc.tamam) {
          setSonGonderim(Date.now())
          setSimdi(Date.now())
          setBilgi({ tur: 'bilgi', metin: 'Doğrulama e-postası gönderildi.' })
        } else if (sonuc.hata.kod !== 'iptal') {
          setBilgi({ tur: 'hata', metin: sonuc.hata.message })
        }
      } finally {
        setMesgul(false)
      }
    },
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
    cikisYap: async () => {
      await calistir((s) => s.cikisYap())
      // Çıkıştan sonra arka plan senkronu durur; kuyruk durumu yeniden giriş için kalır.
      if (!saglayici.current?.mevcut()) senkronuDurdur()
    },
    rizaVar,
    yasReddi,
    yenidenGirisGerek,
    rizaVer: async (girdi) => {
      const k = saglayici.current?.mevcut()
      if (!k) return { sonuc: 'eksik' }
      const karar = rizaKaydet(yerelRizaDeposu, k.uid, girdi)
      if (karar.sonuc === 'tamam') setRizaVar(true)
      if (karar.sonuc === 'ret') {
        const s = saglayici.current
        if (!s) return karar
        setMesgul(true)
        setBilgi(null)
        try {
          // 13 altı: rıza hiç verilmedi, buluta veri gitmedi; yeni hesap silinir.
          setYasReddi(await yasReddiniUygula(s, yerelRizaDeposu))
        } finally {
          setMesgul(false)
        }
      }
      return karar
    },
    hesabiSil: async (zorunluYenidenGiris = false) => {
      const s = saglayici.current
      const k = s?.mevcut()
      if (!s || !k) return false
      setMesgul(true)
      setBilgi(null)
      setYenidenGirisGerek(false)
      try {
        const yeniden = k.saglayici === 'apple' || zorunluYenidenGiris ? yenidenGirisIslevi(s, k.saglayici) : null
        // Bulut yedeği ve arkadaş verisi (profil, ad, kod, özetler, bağlar, engeller)
        // taze girişten sonra, hesaptan önce silinir.
        const bulutuSil = async () => {
          const depo = await bulutDepoAl(k.uid)
          const yedek = depo ? await depo.tumunuSil() : tamamBos()
          if (!yedek.tamam) return yedek
          const arkadas = await arkadasServisiAl(k.uid, () => true)
          const arkadasSonucu = arkadas ? await arkadas.hesapVerisiniSil() : tamamBos()
          if (!arkadasSonucu.tamam) return arkadasSonucu
          await odaVerisiniSil(k.uid)
          return arkadasSonucu
        }
        const sonuc = await hesabiSilVeTemizle(s, yerelRizaDeposu, yeniden ?? (async () => {}), bulutuSil)
        if (sonuc.tamam) {
          senkronDurumunuSil()
          yerelProfilIpucu.sil(k.uid)
          yayinDurumunuSifirla(k.uid)
          return true
        }
        if (sonuc.hata.kod === 'yenidenGirisGerek') setYenidenGirisGerek(true)
        if (sonuc.hata.kod !== 'iptal') setBilgi({ tur: 'hata', metin: silmeHataMetni(sonuc.hata.kod, sonuc.hata.message) })
        return false
      } finally {
        setMesgul(false)
      }
    },
  }
}
