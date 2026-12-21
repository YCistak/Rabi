'use client'

/**
 * Öneri/hata bildirimi kuyruğunun sahibi — `hata-kuyrugu.ts`'nin küçük
 * kardeşi.
 *
 * İki fark var. Birincisi, ayrı bir izin kartı yok: kullanıcı ne
 * gönderileceğini okuyup "Gönder"e basıyor, düğme iznin kendisi.
 * İkincisi, gönderim düğmeye basıldığı anda mümkün olan ilk anda deneniyor —
 * yazan kişi mesajının gidip gitmediğini görmek istiyor; hatalı soruda
 * kullanıcı bayrağa basıp turuna dönüyor, orada beklemek yok.
 *
 * Hemen gitmezse (internet yok, Firestore kimliği henüz girilmemiş) kayıt cihazda
 * kalıyor ve bağlantı geri geldiğinde ya da uygulama öne geldiğinde yeniden deneniyor.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ANAHTARLAR, useYerelDepo } from './depo'
import { useUygulamaGorunur } from './gorunurluk'
import { bildirimYenilenmeYazisi, useBildirimGunu } from './bildirim-gunu'
import {
  bekleyenSayisi,
  denemeArtir,
  geriBildirimGonderimeHazirla,
  gonderildiIsaretle,
  gonderilecekler,
  sinirdaMi,
  type GeriBildirim,
  type GeriBildirimTuru,
} from './geri-bildirim'
import { geriBildirimleriGonder } from './hata-gonder'
import { agGeriGeldiginde, GeriBildirimDenemeSaati, GeriBildirimIslemSirasi, type DenemeNedeni } from './geri-bildirim-tekrar'

/** Gönderim sonucu; kaydedilemeyen taslak ekranda kalır. */
export type GonderimDurumu = 'gonderildi' | 'bekliyor' | 'kaydedilemedi'

export interface GeriBildirimKolu {
  /** Gönderilmeyi bekleyen kayıt sayısı — ekran bunu söylüyor. */
  bekleyen: number
  /** Günlük sınır dolduysa yeni kayıt alınmıyor. */
  sinirda: boolean
  yenilenme: string
  /**
   * Kaydeder ve hemen göndermeyi dener. `null` dönerse kayıt hiç
   * açılmadı (sınır ya da geçersiz metin) — ekran bunu önceden denetliyor,
   * yine de yarış olmasın diye burada da kontrol var.
   */
  onGonder: (tur: GeriBildirimTuru, metin: string) => Promise<GonderimDurumu | null>
}

export function useGeriBildirim(): GeriBildirimKolu {
  const [liste, setListe, hazir, kaliciGuncelle] = useYerelDepo<GeriBildirim[]>(ANAHTARLAR.geriBildirimler, [])
  const gorunur = useUygulamaGorunur()
  const bildirimGunu = useBildirimGunu(gorunur)
  const listeRef = useRef(liste)
  const gorunurRef = useRef(gorunur)
  const [denemeSaati] = useState(() => new GeriBildirimDenemeSaati())
  const [islemSirasi] = useState(() => new GeriBildirimIslemSirasi())

  useLayoutEffect(() => { listeRef.current = liste }, [liste])
  useLayoutEffect(() => { gorunurRef.current = gorunur }, [gorunur])

  const listeyiYaz = useCallback((sonraki: GeriBildirim[]) => {
    // Sıradaki gönderim bir sonraki React çizimini beklemeden son sonucu görür.
    listeRef.current = sonraki
    setListe(sonraki)
  }, [setListe])

  const sonucuIsle = useCallback(
    ({ gonderilen, basarisiz }: { gonderilen: string[]; basarisiz: string[] }) => {
      let sonraki = listeRef.current
      if (gonderilen.length > 0) sonraki = gonderildiIsaretle(sonraki, gonderilen)
      if (basarisiz.length > 0) sonraki = denemeArtir(sonraki, basarisiz)
      if (sonraki !== listeRef.current) listeyiYaz(sonraki)
    },
    [listeyiYaz],
  )

  const bekleyenleriDene = useCallback((neden: DenemeNedeni) => {
    if (!hazir || !gorunurRef.current || navigator.onLine === false) return
    void islemSirasi.yenidenDene(neden, async () => {
      if (!gorunurRef.current || navigator.onLine === false) return
      const bekleyenler = gonderilecekler(listeRef.current)
      if (!bekleyenler.length || !denemeSaati.baslat(neden, Date.now())) return
      sonucuIsle(await geriBildirimleriGonder(bekleyenler))
    }).catch(() => {})
  }, [hazir, islemSirasi, denemeSaati, sonucuIsle])

  useEffect(() => {
    if (!gorunur || !hazir) return
    bekleyenleriDene('gorunur')
    return agGeriGeldiginde(window, () => bekleyenleriDene('baglanti'))
  }, [gorunur, hazir, bekleyenleriDene])

  const onGonder = useCallback(
    async (tur: GeriBildirimTuru, metin: string): Promise<GonderimDurumu | null> => {
      if (!hazir) return null
      const hazirlanan = geriBildirimGonderimeHazirla(listeRef.current, tur, metin, new Date())
      if (!hazirlanan) return null
      const { yeni } = hazirlanan
      // Depo yazımı başarısızsa mesajın beklediğini söyleme veya kuyruğa gönderme.
      if (!kaliciGuncelle(() => hazirlanan.liste)) return 'kaydedilemedi'
      listeRef.current = hazirlanan.liste

      return islemSirasi.sirayaAl(async () => {
        const kayit = listeRef.current.find((b) => b.kimlik === yeni.kimlik)
        if (kayit?.gonderildi) return 'gonderildi'
        if (!kayit) return 'bekliyor'
        denemeSaati.elleGonderildi(Date.now())
        try {
          const sonuc = await geriBildirimleriGonder([kayit])
          sonucuIsle(sonuc)
          return sonuc.gonderilen.includes(kayit.kimlik) ? 'gonderildi' : 'bekliyor'
        } catch {
          return 'bekliyor'
        }
      })
    },
    [hazir, kaliciGuncelle, islemSirasi, sonucuIsle, denemeSaati],
  )

  return useMemo(
    () => ({
      bekleyen: bekleyenSayisi(liste),
      sinirda: sinirdaMi(liste, new Date(bildirimGunu)),
      yenilenme: bildirimYenilenmeYazisi(bildirimGunu),
      onGonder,
    }),
    [liste, bildirimGunu, onGonder],
  )
}
