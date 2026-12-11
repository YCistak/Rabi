'use client'

/**
 * Üstten inen arkadaşlık isteği. Her istek cihazda bir kez iner, yanıtlanmazsa
 * kendiliğinden kalkar ve Arkadaşlar'da bekler. Ne zaman inebileceği:
 * `istekInebilirMi`.
 */

import { useEffect, useState } from 'react'
import { UstKart } from '@/components/ust-kart'
import type { GelenIstek } from '@/lib/bulut/arayuzler/arkadas'
import { ISTEK_KARTI_MS, gorulenIstekler, gosterilecekIstek, istekAnahtari, istekInebilirMi } from '@/lib/bulut/arkadas/istek-bildirimi'
import { arkadasServisiAl } from '@/lib/bulut/kablolama'
import { useGelenIstekler } from '@/lib/bulut/oda-davet-kolu'
import { katmanlariIzle } from '@/lib/geri'

export function IstekKarti({ uid, bekle }: { uid: string; bekle: Omit<Parameters<typeof istekInebilirMi>[0], 'katmanAcik'> }) {
  const istekler = useGelenIstekler(uid)
  // Oyun, test, deste ve pencerelerin hepsi geri tuşu yığınında.
  const [katmanAcik, setKatmanAcik] = useState(false)
  useEffect(() => katmanlariIzle((sayi) => setKatmanAcik(sayi > 0)), [])

  const [acik, setAcik] = useState<GelenIstek | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [hata, setHata] = useState<string | null>(null)
  const inebilir = istekInebilirMi({ ...bekle, katmanAcik })
  const { arkadaslarda } = bekle

  // Arkadaşlar açıkken gelenler orada görüldü.
  useEffect(() => {
    if (!arkadaslarda) return
    setAcik(null)
    if (istekler.length > 0) gorulenIstekler.ekle(istekler.map(istekAnahtari))
  }, [arkadaslarda, istekler])

  // Geri çekilen ya da başka yerden yanıtlanan istek kalkar, sıradaki iner.
  useEffect(() => {
    if (acik && istekler.some((i) => istekAnahtari(i) === istekAnahtari(acik))) return
    const siradaki = inebilir ? gosterilecekIstek(istekler, gorulenIstekler.oku()) : null
    setAcik(siradaki)
    setHata(null)
    if (siradaki) gorulenIstekler.ekle([istekAnahtari(siradaki)])
  }, [acik, istekler, inebilir])

  useEffect(() => {
    if (!acik || !inebilir || mesgul) return
    const t = setTimeout(() => setAcik(null), ISTEK_KARTI_MS)
    return () => clearTimeout(t)
  }, [acik, inebilir, mesgul])

  if (!acik || !inebilir) return null

  const yanitla = async (kabul: boolean) => {
    setMesgul(true)
    setHata(null)
    try {
      const s = await arkadasServisiAl(uid, () => true)
      const r = await s?.istegiYanitla(acik.uid, kabul)
      if (r && !r.tamam) setHata(r.hata.message)
      else setAcik(null)
    } finally {
      setMesgul(false)
    }
  }

  return (
    <UstKart
      key={istekAnahtari(acik)}
      ad={acik.kullaniciAdi}
      uid={acik.uid}
      metin="seni eklemek istiyor"
      mesgul={mesgul}
      hata={hata}
      ret={{ ad: 'Reddet', onClick: () => void yanitla(false) }}
      kabul={{ ad: 'Kabul et', onClick: () => void yanitla(true) }}
    />
  )
}
