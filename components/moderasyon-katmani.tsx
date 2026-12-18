'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ZorunluAdDegistir } from '@/components/ekranlar/cevrimici'
import { Buton } from '@/components/ui'
import { useKimlik } from '@/lib/bulut/kimlik-kolu'
import { useModerasyon, yerelUyariGorulduDeposu } from '@/lib/bulut/moderasyon'
import { uyariGosterilsinMi } from '@/lib/bulut/sozlesme/moderasyon'

/**
 * Uygulama açılınca yöneticinin kullanıcıya bıraktığı bildirimleri gösterir
 * (sözleşme §6; yönetici konsoldan alan yazar, panel yok). Sırayla ve her
 * biri açılışta bir kez:
 *   1. "Hesabın hakkında uyarı": yönetici metni; aynı uyarı tarihi bu cihazda
 *      bir daha gösterilmez.
 *   2. "Hesabın askıda": arkadaş, oda, sıralama ve haftalık özet kapalıdır.
 *   3. Zorunlu yeni kullanıcı adı: seçilmezse çevrimiçi özellikler kapalı
 *      kalır; "Şimdi değil" yalnız bu açılışta pencereyi kapatır, kapıyı değil.
 *
 * Yalnız `NEXT_PUBLIC_BULUT_ACIK=1` derlemede çizilir; çevrimdışı özellikler
 * ve bulut yedeği hiçbir adımda engellenmez.
 */

function Pencere({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <div className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pt-[calc(1rem+var(--guvenli-ust))] pb-[calc(1rem+var(--guvenli-alt))]">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={baslik}
        className="alt-pencere-girisi max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5"
      >
        {children}
      </div>
    </div>
  )
}

export function ModerasyonKatmani({ acik, ad }: { acik: boolean; ad: string }) {
  const m = useModerasyon()
  const [uyariKapandi, setUyariKapandi] = useState(false)
  const [askiKapandi, setAskiKapandi] = useState(false)
  const [adKapandi, setAdKapandi] = useState(false)

  const uid = m.uid
  // Hesap değişince oturumluk "kapandı" işaretleri sıfırlanır.
  useEffect(() => {
    setUyariKapandi(false)
    setAskiKapandi(false)
    setAdKapandi(false)
  }, [uid])

  if (!acik || !uid || !m.okundu) return null

  const uyari = !uyariKapandi && m.durum.uyari && uyariGosterilsinMi(m.durum, yerelUyariGorulduDeposu.oku(uid)) ? m.durum.uyari : null
  if (uyari) {
    return (
      <Pencere baslik="Hesabın hakkında uyarı">
        <p className="font-display text-lg font-extrabold">Hesabın hakkında uyarı</p>
        <p className="mt-2 text-sm leading-snug font-semibold whitespace-pre-line text-foreground">{uyari.metin}</p>
        <Buton
          className="mt-5 w-full"
          onClick={() => {
            yerelUyariGorulduDeposu.yaz(uid, uyari.tarih)
            setUyariKapandi(true)
          }}
        >
          Anladım
        </Buton>
      </Pencere>
    )
  }

  if (m.askida && !askiKapandi) {
    return (
      <Pencere baslik="Hesabın askıda">
        <p className="font-display text-lg font-extrabold">Hesabın askıda</p>
        {m.durum.askidaNedeni && <p className="mt-2 text-sm leading-snug font-semibold whitespace-pre-line text-foreground">{m.durum.askidaNedeni}</p>}
        <p className="mt-2 text-sm text-muted-foreground">
          Arkadaşlar, Birlikte çalış, sıralama ve haftalık özet kapalı. Çevrimdışı özelliklerin ve bulut yedeğin çalışmaya devam ediyor.
        </p>
        <Buton className="mt-5 w-full" onClick={() => setAskiKapandi(true)}>
          Tamam
        </Buton>
      </Pencere>
    )
  }

  if (m.adDegistirmeZorunlu && !m.askida && !adKapandi) {
    return <AdPenceresi ad={ad} onSimdiDegil={() => setAdKapandi(true)} />
  }
  return null
}

function AdPenceresi({ ad, onSimdiDegil }: { ad: string; onSimdiDegil: () => void }) {
  const kimlik = useKimlik()
  return (
    <Pencere baslik="Yeni kullanıcı adı">
      <div className="space-y-3">
        {kimlik.kullanici ? <ZorunluAdDegistir kimlik={kimlik} ad={ad} /> : null}
        <Buton bicim="hayalet" className="w-full" onClick={onSimdiDegil}>
          Şimdi değil
        </Buton>
        <p className="text-center text-[12px] font-semibold text-muted-foreground">
          Yeni ad seçene kadar arkadaşlar, Birlikte çalış, sıralama ve haftalık özet kapalı kalır.
        </p>
      </div>
    </Pencere>
  )
}
