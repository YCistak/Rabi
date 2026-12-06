'use client'

/**
 * Öneri/hata bildirimi kuyruğunun sahibi — `hata-kuyrugu.ts`'nin küçük
 * kardeşi.
 *
 * İki fark var. Birincisi, ayrı bir izin kartı yok: kullanıcı ne
 * gönderileceğini okuyup "Gönder"e basıyor, düğme iznin kendisi.
 * İkincisi, gönderim düğmeye basıldığı anda **bir kez hemen** deneniyor —
 * yazan kişi mesajının gidip gitmediğini görmek istiyor; hatalı soruda
 * kullanıcı bayrağa basıp turuna dönüyor, orada beklemek yok.
 *
 * Hemen gitmezse (internet yok, Firestore kimliği henüz girilmemiş) kayıt cihazda
 * kalıyor ve bağlantı geri geldiğinde ya da uygulama öne geldiğinde yeniden deneniyor.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ANAHTARLAR, useYerelDepo } from './depo'
import { useUygulamaGorunur } from './gorunurluk'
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
import { agGeriGeldiginde, GeriBildirimDenemeSaati, type DenemeNedeni } from './geri-bildirim-tekrar'
import { GeriBildirimGonderimSirasi } from './geri-bildirim-gonderim-sirasi'

/** Düğmeye basınca olan şey: gitti, ya da cihazda bekliyor. */
export type GonderimDurumu = 'gonderildi' | 'bekliyor'

export interface GeriBildirimKolu {
  /** Gönderilmeyi bekleyen kayıt sayısı — ekran bunu söylüyor. */
  bekleyen: number
  /** Günlük sınır dolduysa yeni kayıt alınmıyor. */
  sinirda: boolean
  /**
   * Kaydeder ve hemen göndermeyi dener. `null` dönerse kayıt hiç
   * açılmadı (sınır ya da geçersiz metin) — ekran bunu önceden denetliyor,
   * yine de yarış olmasın diye burada da kontrol var.
   */
  onGonder: (tur: GeriBildirimTuru, metin: string) => Promise<GonderimDurumu | null>
}

export function useGeriBildirim(): GeriBildirimKolu {
  const [liste, setListe] = useYerelDepo<GeriBildirim[]>(ANAHTARLAR.geriBildirimler, [])
  const gorunur = useUygulamaGorunur()
  const [gonderimSirasi] = useState(() => new GeriBildirimGonderimSirasi())
  const [denemeSaati] = useState(() => new GeriBildirimDenemeSaati())

  const bekleyenler = useMemo(() => gonderilecekler(liste), [liste])

  const sonucuIsle = useCallback(
    ({ gonderilen, basarisiz }: { gonderilen: string[]; basarisiz: string[] }) => {
      if (gonderilen.length > 0) setListe((l) => gonderildiIsaretle(l, gonderilen))
      if (basarisiz.length > 0) setListe((l) => denemeArtir(l, basarisiz))
    },
    [setListe],
  )

  const bekleyenleriDene = useCallback((neden: DenemeNedeni) => {
    if (!gorunur || navigator.onLine === false || bekleyenler.length === 0 || gonderimSirasi.mesgul) return
    if (!denemeSaati.baslat(neden, Date.now())) return

    void gonderimSirasi.sirayaAl(async () => {
      const sonuc = await geriBildirimleriGonder(bekleyenler)
      sonucuIsle(sonuc)
    }).catch(() => {})
  }, [gorunur, bekleyenler, sonucuIsle, denemeSaati, gonderimSirasi])

  useEffect(() => {
    if (!gorunur || bekleyenler.length === 0) return
    bekleyenleriDene('gorunur')
    return agGeriGeldiginde(window, () => bekleyenleriDene('baglanti'))
  }, [gorunur, bekleyenler.length, bekleyenleriDene])

  const onGonder = useCallback(
    async (tur: GeriBildirimTuru, metin: string): Promise<GonderimDurumu | null> => {
      // `setListe` işlevsel güncelleme alıyor; yeni kaydı dışarı çıkarmak
      // için önce burada üretip aynı listeyi state'e yazıyoruz.
      const hazir = geriBildirimGonderimeHazirla(liste, tur, metin, new Date())
      if (!hazir) return null
      const { yeni } = hazir
      setListe(hazir.liste)

      const zatenGonderiliyor = gonderimSirasi.mesgul
      const gonderim = gonderimSirasi.sirayaAl(async () => {
        denemeSaati.elleGonderildi(Date.now())
        const sonuc = await geriBildirimleriGonder([yeni])
        sonucuIsle(sonuc)
        return sonuc.gonderilen.includes(yeni.kimlik) ? 'gonderildi' as const : 'bekliyor' as const
      })
      if (zatenGonderiliyor) {
        void gonderim.catch(() => {})
        return 'bekliyor'
      }
      return gonderim.catch(() => 'bekliyor' as const)
    },
    [liste, setListe, sonucuIsle, denemeSaati, gonderimSirasi],
  )

  return useMemo(
    () => ({
      bekleyen: bekleyenSayisi(liste),
      sinirda: sinirdaMi(liste, new Date()),
      onGonder,
    }),
    [liste, onGonder],
  )
}
