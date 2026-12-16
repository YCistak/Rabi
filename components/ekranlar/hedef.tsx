'use client'

import { useEffect, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import type { Hedef, PuanTuru } from '@/lib/types'
import { universiteBul } from '@/lib/hedef-katalog'
import type { NetDurumu } from '@/lib/hedef-net'
import { useGeriKatmani } from '@/lib/geri'
import { BaslikSatiri, Buton, Onay } from '@/components/ui'
import { BilgiPenceresi } from '@/components/hedef/bilgi'
import { ElleGiris } from '@/components/hedef/elle-giris'
import { HedefKarti } from '@/components/hedef/kart'
import { HedefSecimi } from '@/components/hedef/secim'

/** Kayıt bildirimi ekranda ne kadar duruyor — Yapılacaklar'daki toast'la aynı. */
const BILDIRIM_SURESI = 2400

/**
 * Hedefim: kayıtlı hedef varken Hedef Kartı, yokken ya da değiştirilirken
 * hedef seçme. İkisi aynı anda durmuyor; seçmeden çıkış başlıktaki geri
 * düğmesi ve geri hareketi (kayıtlı hedef olduğu gibi kalır).
 */
export function HedefEkrani({
  hedef,
  setHedef,
  ad,
  sinif,
  bugunIso,
  varsayilanTur,
  guncelSiralama,
  netDurumu,
  onDenemeEkle,
}: {
  hedef: Hedef | null
  setHedef: (hedef: Hedef | null) => void
  ad: string
  sinif: number
  bugunIso: string
  /** Öğrencinin kendi alanı; bölüm listesini süzüyor. `null` = karar vermedi. */
  varsayilanTur: PuanTuru | null
  /** En yeni denemelerden çıkan tahminî sıra; deneme yoksa `null`. */
  guncelSiralama: number | null
  /** Aynı tahminin netleri; deneme yoksa `null`. */
  netDurumu: NetDurumu | null
  onDenemeEkle: () => void
}) {
  // Katalog dışı bir hedef kayıtlıysa değiştirme elle giriş kipinde açılıyor.
  const katalogDisi = hedef !== null && universiteBul(hedef.universite) === null
  const [degistiriliyor, setDegistiriliyor] = useState(false)
  const [elle, setElle] = useState(false)
  const [silmeAcik, setSilmeAcik] = useState(false)
  const [bilgiAcik, setBilgiAcik] = useState(false)
  const seciliyor = hedef === null || degistiriliyor

  useGeriKatmani(hedef !== null && degistiriliyor, () => setDegistiriliyor(false))
  // Elle giriş seçimin içinde bir adım: geri önce listeye döner.
  useGeriKatmani(seciliyor && elle && !katalogDisi, () => setElle(false))

  /*
    Kayıt bildirimi. Kaydetmek ekranı kapatmıyor (kullanıcı istedi); kaydın
    işlendiğini bu kısa şerit söylüyor. Değer bir sayaç: art arda iki kayıtta
    şerit yeniden başlasın.
  */
  const [kayitBildirimi, setKayitBildirimi] = useState(0)
  useEffect(() => {
    if (kayitBildirimi === 0) return
    const zamanlayici = window.setTimeout(() => setKayitBildirimi(0), BILDIRIM_SURESI)
    return () => window.clearTimeout(zamanlayici)
  }, [kayitBildirimi])

  // Uzun listenin ortasından karta dönünce sayfa kartın altında kalıyordu.
  // Süslü parantez şart: yeni Chrome'da `scrollTo` Promise döndürüyor, React onu
  // temizleme fonksiyonu sanıp ekranı çökertiyordu.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [seciliyor, elle])

  const kaydet = (yeni: Hedef) => {
    setHedef(yeni)
    setKayitBildirimi((n) => n + 1)
    setElle(false)
    setDegistiriliyor(false)
  }

  return (
    <div>
      <BaslikSatiri arac="hedef" baslik={seciliyor ? 'Hedef seç' : 'Hedefim'} />

      {!seciliyor ? (
        <>
          <HedefKarti
            hedef={hedef}
            ad={ad}
            alan={varsayilanTur}
            siram={guncelSiralama}
            durum={netDurumu}
            bugunIso={bugunIso}
            sinif={sinif}
            onDenemeEkle={onDenemeEkle}
            onBilgi={() => setBilgiAcik(true)}
          />
          <div className="mt-3 flex items-center gap-2">
            <Buton
              bicim="tehlike"
              boy="simge"
              onClick={() => setSilmeAcik(true)}
              aria-label="Hedefi sil"
            >
              <Trash2 size={18} aria-hidden />
            </Buton>
            <Buton
              bicim="ikincil"
              className="flex-1"
              onClick={() => {
                setElle(katalogDisi)
                setDegistiriliyor(true)
              }}
            >
              <Pencil size={17} aria-hidden />
              Hedefi değiştir
            </Buton>
          </div>
        </>
      ) : elle ? (
        <ElleGiris
          hedef={hedef}
          alan={varsayilanTur}
          onSec={kaydet}
          onListe={() => setElle(false)}
        />
      ) : (
        <HedefSecimi
          hedef={hedef}
          alan={varsayilanTur}
          siram={guncelSiralama}
          durum={netDurumu}
          onSec={kaydet}
          onElle={() => setElle(true)}
          onBilgi={() => setBilgiAcik(true)}
        />
      )}

      {/* Kayıt bildirimi — Yapılacaklar'daki toast'ın kalıbı, alt menünün üstünde. */}
      {kayitBildirimi > 0 && (
        <div
          key={kayitBildirimi}
          className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--guvenli-alt))] z-40 flex justify-center px-6 tablet:right-[var(--ray)] tablet:bottom-[calc(1.5rem+var(--guvenli-alt))]"
        >
          <p
            role="status"
            className="acilir-giris max-w-md rounded-2xl bg-ters px-4 py-3 text-center text-[13.5px] font-bold text-ters-yazi shadow-kart"
          >
            Hedefin kaydedildi.
          </p>
        </div>
      )}

      <BilgiPenceresi acik={bilgiAcik} onKapat={() => setBilgiAcik(false)} />

      <Onay
        acik={silmeAcik}
        baslik="Hedef silinsin mi?"
        aciklama="Kaydettiğin bölüm ve sıralama bilgisi silinecek."
        onOnayla={() => {
          setHedef(null)
          setSilmeAcik(false)
        }}
        onIptal={() => setSilmeAcik(false)}
      />
    </div>
  )
}
