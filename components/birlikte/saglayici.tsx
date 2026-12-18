'use client'

/**
 * Birlikte çalışmanın uygulama kabuğundaki parçası (yalnız bulut bayrağı açık
 * derlemede): oda durumu, üstten inen davet ile arkadaşlık isteği ve oda sürerken sağ alttaki saat.
 *
 * Oda burada yaşıyor, ekranında değil: Pomodoro gibi başka ekrana geçince
 * sürsün. Sayacın saniyelik tazelenmesi `AppShell`i yeniden çizmiyor; `children`
 * aynı kalıyor, yalnız bağlamı okuyanlar çiziliyor.
 */

import { App as CapacitorApp } from '@capacitor/app'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { IstekKarti } from '@/components/birlikte/istek-karti'
import { PomodoroSaati } from '@/components/pomodoro-saati'
import { Onay } from '@/components/ui'
import { UstKart, UstKartAlani } from '@/components/ust-kart'
import type { OdaDavetiKaydi } from '@/lib/bulut/arayuzler/oda'
import { davetAnahtari, gosterilecekDavet, katilmaSorusu } from '@/lib/bulut/oda/davet'
import { useOdaDavetleri, useOdaKimligi } from '@/lib/bulut/oda-davet-kolu'
import { useModerasyon } from '@/lib/bulut/moderasyon'
import { useOda, type OdaKolu } from '@/lib/bulut/oda-kolu'
import { odaKomutuCoz, type OdaKomutu } from '@/lib/bulut/oda/tur-gosterimi'
import { useUygulamaGorunur } from '@/lib/gorunurluk'
import type { PomodoroSeans } from '@/lib/types'

/** Kilit ekranından gelen komut bu sürede odaya ulaşamazsa düşer. */
const KOMUT_OMRU_MS = 30_000
const CIKARILMA_BILDIRIMI_MS = 4_000

const OdaBaglami = createContext<OdaKolu | null>(null)

export function useOdaBaglami(): OdaKolu {
  const oda = useContext(OdaBaglami)
  if (!oda) throw new Error('OdaSaglayici yok')
  return oda
}

export function OdaSaglayici({
  acik,
  ekranda,
  saatGizli,
  mesguliyet,
  onOdada,
  onAc,
  onKatil,
  onSeansBitti,
  children,
}: {
  /** Kurulum bitti, açılış ve tanıtım turu yok: davet ancak o zaman iner. */
  acik: boolean
  /** Oda ekranı görünüyor mu; görünmüyorken sağ altta saat durur. */
  ekranda: boolean
  saatGizli: boolean
  /** Katılınca kaybolacak işler; varsa önce sorulur. */
  mesguliyet: { turCanli: boolean; formAcik: boolean; testAcik: boolean }
  onOdada: (odada: boolean) => void
  /** Süren odanın ekranını açar. */
  onAc: () => void
  /** Davet kabul edildi: süren işi kapat, oda ekranını aç. */
  onKatil: () => void
  onSeansBitti: (seans: PomodoroSeans) => void
  children: ReactNode
}) {
  const oda = useOda(onSeansBitti)
  // Askıdaki ya da yeni ad seçmesi istenen hesap odaya giremez; açık oda da kapanır.
  const moderasyon = useModerasyon()
  const kim = useOdaKimligi(acik && !moderasyon.cevrimiciEngelli)
  const odada = oda.faz !== 'kapali'
  const davetler = useOdaDavetleri(kim && !odada ? kim.uid : null)
  const [yanitlanan, setYanitlanan] = useState<ReadonlySet<string>>(new Set())
  const [sorulan, setSorulan] = useState<OdaDavetiKaydi | null>(null)
  const { cikarilmaBildirimi } = oda
  const uygulamaGorunur = useUygulamaGorunur()
  const cikarilmaBildiriminiKapat = useRef(oda.cikarilmaBildiriminiKapat)
  useEffect(() => {
    if (!cikarilmaBildirimi || !uygulamaGorunur) return
    const t = setTimeout(() => cikarilmaBildiriminiKapat.current(), CIKARILMA_BILDIRIMI_MS)
    return () => clearTimeout(t)
  }, [cikarilmaBildirimi, uygulamaGorunur])

  useEffect(() => onOdada(oda.faz === 'odada'), [oda.faz, onOdada])

  // Uygulama tur sürerken öldürülmüş olabilir: odaya dön ya da biten turu yaz.
  // Öne her gelişte ve bağlantı dönünce de; saklanmış tur yoksa hiçbir şey açılmaz.
  const cozRef = useRef(oda.bekleyenleriCoz)
  cozRef.current = oda.bekleyenleriCoz
  const { turCanli } = mesguliyet
  useEffect(() => {
    if (!acik || !kim || turCanli) return
    const coz = () => {
      if (document.visibilityState === 'visible') void cozRef.current(kim)
    }
    coz()
    window.addEventListener('online', coz)
    document.addEventListener('visibilitychange', coz)
    return () => {
      window.removeEventListener('online', coz)
      document.removeEventListener('visibilitychange', coz)
    }
  }, [acik, kim, turCanli])

  // Kilit ekranındaki Duraklat/Devam/Ayrıl uygulamayı açar; uygulama yeni açıldıysa
  // önce odaya dönülür (yukarıda), komut ondan sonra uygulanır.
  const [komut, setKomut] = useState<OdaKomutu | null>(null)
  useEffect(() => {
    const dinleyici = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      const k = odaKomutuCoz(url)
      if (k) setKomut(k)
    })
    return () => void dinleyici.then((d) => d.remove())
  }, [])
  useEffect(() => {
    if (!komut) return
    const t = setTimeout(() => setKomut(null), KOMUT_OMRU_MS)
    return () => clearTimeout(t)
  }, [komut])
  const komutRef = useRef({ uygula: oda.komutUygula, ac: onAc })
  komutRef.current = { uygula: oda.komutUygula, ac: onAc }
  useEffect(() => {
    if (!komut || oda.faz !== 'odada') return
    setKomut(null)
    if (komut.komut !== 'ayril') komutRef.current.ac()
    void komutRef.current.uygula(komut)
  }, [komut, oda.faz])

  // Hesaptan çıkıldı ya da hesap değişti: eski hesabın odası açık kalmasın.
  const { uid: odaUid } = oda
  const kapatRef = useRef(oda.kapat)
  kapatRef.current = oda.kapat
  useEffect(() => {
    if (odaUid && kim !== undefined && kim?.uid !== odaUid && acik) void kapatRef.current()
  }, [odaUid, kim, acik])

  // Ekrandan çıkınca eski ileti silinir ki sonraki "Birlikte çalış" doğrudan odayı
  // kursun. Ekran kapalıyken kapanan odanın iletisi ise ilk açılışa kalır.
  const silRef = useRef(oda.bilgiyiSil)
  useEffect(() => {
    if (!ekranda) silRef.current()
  }, [ekranda])

  const davet = kim ? gosterilecekDavet(davetler, { simdi: Date.now(), odada, yanitlanan }) : null
  const soru = katilmaSorusu(mesguliyet)

  const yanitla = (d: OdaDavetiKaydi) => setYanitlanan((o) => new Set(o).add(davetAnahtari(d)))
  const katil = (d: OdaDavetiKaydi) => {
    if (!kim) return
    yanitla(d)
    void oda.davetiKabulEt(kim, d.odaKodu)
    onKatil()
  }

  const sayacVar = oda.sayac.durum === 'calisiyor' || oda.sayac.durum === 'duraklatildi'

  return (
    <OdaBaglami.Provider value={oda}>
      {children}
      {cikarilmaBildirimi && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--guvenli-alt))] z-[60] flex justify-center px-6 tablet:right-[var(--ray)] tablet:bottom-[calc(1.5rem+var(--guvenli-alt))]">
          <p role="status" className="acilir-giris max-w-md rounded-2xl bg-ters px-4 py-3 text-center text-[13.5px] font-bold text-ters-yazi shadow-kart">
            {cikarilmaBildirimi}
          </p>
        </div>
      )}
      {oda.faz === 'odada' && !ekranda && !saatGizli && sayacVar && (
        <PomodoroSaati
          durum={{
            canli: true,
            bitisZamani: oda.bitisZamani,
            donukKalan: oda.sayac.kalanSn,
            mola: oda.sayac.asama === 'mola',
            toplamSaniye: oda.sayac.toplamSn,
          }}
          onAc={onAc}
        />
      )}
      <UstKartAlani>
        {/* Soru açıkken davet gizli: onay penceresinin üstünde kalırdı. */}
        {davet && !sorulan && (
          <UstKart
            key={davetAnahtari(davet)}
            ad={davet.gonderenAd}
            uid={davet.gonderen}
            metin="seni odasına çağırıyor"
            ret={{
              ad: 'Reddet',
              onClick: () => {
                if (!kim) return
                yanitla(davet)
                void oda.davetiReddet(kim, davet.odaKodu)
              },
            }}
            kabul={{ ad: 'Katıl', onClick: () => (soru ? setSorulan(davet) : katil(davet)) }}
          />
        )}
        {kim && (
          <IstekKarti
            uid={kim.uid}
            bekle={{
              odaDaveti: davet !== null,
              ...mesguliyet,
              ortakTur: odada && sayacVar,
            }}
          />
        )}
      </UstKartAlani>
      <div className="relative z-[60]">
        <Onay
          acik={sorulan !== null && soru !== null}
          baslik={soru?.baslik ?? ''}
          aciklama={soru?.aciklama ?? ''}
          onayMetni={soru?.onayMetni}
          onOnayla={() => sorulan && katil(sorulan)}
          onIptal={() => setSorulan(null)}
        />
      </div>
    </OdaBaglami.Provider>
  )
}
