'use client'

/**
 * Birlikte çalışmanın uygulama kabuğundaki parçası (yalnız bulut bayrağı açık
 * derlemede): oda durumu, üstten inen davet ve oda sürerken sağ alttaki saat.
 *
 * Oda burada yaşıyor, ekranında değil: Pomodoro gibi başka ekrana geçince
 * sürsün. Sayacın saniyelik tazelenmesi `AppShell`i yeniden çizmiyor; `children`
 * aynı kalıyor, yalnız bağlamı okuyanlar çiziliyor.
 */

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { HarfDairesi } from '@/components/ekranlar/arkadaslar'
import { PomodoroSaati } from '@/components/pomodoro-saati'
import { Buton, Onay } from '@/components/ui'
import type { OdaDavetiKaydi } from '@/lib/bulut/arayuzler/oda'
import { davetAnahtari, gosterilecekDavet, katilmaSorusu } from '@/lib/bulut/oda/davet'
import { useOdaDavetleri, useOdaKimligi } from '@/lib/bulut/oda-davet-kolu'
import { useOda, type OdaKolu } from '@/lib/bulut/oda-kolu'
import type { PomodoroSeans } from '@/lib/types'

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
  const kim = useOdaKimligi(acik)
  const odada = oda.faz !== 'kapali'
  const davetler = useOdaDavetleri(kim && !odada ? kim.uid : null)
  const [yanitlanan, setYanitlanan] = useState<ReadonlySet<string>>(new Set())
  const [sorulan, setSorulan] = useState<OdaDavetiKaydi | null>(null)

  useEffect(() => onOdada(oda.faz === 'odada'), [oda.faz, onOdada])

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
      {/*
        Kap hep duruyor, içi sonradan doluyor: ekran okuyucu ancak var olan bir
        canlı bölgenin değişimini okur. Odak yerinden oynamıyor. `z-[60]`:
        Pomodoro sahnesinin (z-50) de üstünde, onay pencerelerinin altında değil;
        soru açıkken kart bu yüzden gizleniyor.
      */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] px-3 pt-[calc(0.5rem+var(--guvenli-ust))]"
        role="status"
        aria-live="polite"
      >
        {davet && !sorulan && (
          <div
            key={davetAnahtari(davet)}
            className="ust-pencere-girisi golge-kart pointer-events-auto mx-auto w-full max-w-md rounded-[26px] border border-border bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <HarfDairesi ad={davet.gonderenAd} />
              <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold break-words">
                <strong className="font-extrabold">@{davet.gonderenAd}</strong> seni odasına çağırıyor
              </p>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <Buton
                bicim="ikincil"
                className="h-12 rounded-2xl"
                onClick={() => {
                  if (!kim) return
                  yanitla(davet)
                  void oda.davetiReddet(kim, davet.odaKodu)
                }}
              >
                Reddet
              </Buton>
              <Buton className="h-12 rounded-2xl" onClick={() => (soru ? setSorulan(davet) : katil(davet))}>
                Katıl
              </Buton>
            </div>
          </div>
        )}
      </div>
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
