'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { OyunKabugu } from '@/components/oyun-kabuk'
import { OyunSikki, sikHali } from '@/components/oyun-sikki'
import { Rabi } from '@/components/maskot/rabi'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import { karistir } from '@/lib/oyunlar/tur'
import type { BankaCevabi, BankaKaydi } from '@/lib/oyunlar/banka'
import { ingilizceKelimeHavuzu, type KelimeSorusu } from '@/lib/oyunlar/ingilizce/havuz'
import { KELIME_TEKRAR_ANAHTARI, kelimeAkisCevapla, kelimeSiradaki, kelimeTekrariOku, kelimeTekrariYaz } from '@/lib/oyunlar/ingilizce/kelime-tekrari'
import { useGeriKatmani } from '@/lib/geri'

const BOS = { dogru: 0, yanlis: 0, seri: 0, enIyiSeri: 0 }
const BASLIK = 'İngilizce Kelime Testi'

export function KelimeOyunuEkrani({ sesAcik, bankaSorulari, onCevap, onBankaBitti, onCik }: {
  sesAcik: boolean
  bankaSorulari: BankaKaydi[]
  onCevap: (cevap: BankaCevabi) => void
  onBankaBitti: (cevaplar: BankaCevabi[], yarim: boolean) => void
  onCik: () => void
}) {
  // Genel testte kayıtların sabit bir anlık görüntüsü kullanılır.
  const [banka] = useState(() => bankaSorulari.flatMap(k => k.soru.oyun === 'kelime' ? [k.soru.kelime] : []))
  const bankaTuru = banka.length > 0
  const [asama, setAsama] = useState<'tanitim' | 'yukleniyor' | 'hata' | 'oyun'>(bankaTuru ? 'oyun' : 'tanitim')
  const [soru, setSoru] = useState<KelimeSorusu | null>(banka[0] ?? null)
  const [sira, setSira] = useState(0)
  const [istatistik, setIstatistik] = useState(BOS)
  const [yardim, setYardim] = useState(false)
  const havuz = useRef<readonly KelimeSorusu[]>([])
  const veri = useRef<ReturnType<typeof kelimeTekrariOku> | null>(null)
  const cevaplar = useRef<BankaCevabi[]>([])
  const bankaBitti = useRef(false)
  const bankaBittiRef = useRef(onBankaBitti)
  bankaBittiRef.current = onBankaBitti

  useEffect(() => {
    if (asama !== 'yukleniyor') return
    let iptal = false
    ingilizceKelimeHavuzu().then((yeni) => {
      if (iptal) return
      havuz.current = yeni
      if (!veri.current) {
        let kayit: string | null = null
        try { kayit = localStorage.getItem(KELIME_TEKRAR_ANAHTARI) } catch { /* oturum belleği */ }
        veri.current = kelimeTekrariOku(kayit)
      }
      const ilk = kelimeSiradaki(yeni, veri.current)
      if (!ilk) { setAsama('hata'); return }
      setSoru(ilk)
      setAsama('oyun')
    }).catch(() => { if (!iptal) setAsama('hata') })
    return () => { iptal = true }
  }, [asama])

  const bankaTurunuBitir = useCallback((yarim: boolean) => {
    if (bankaBitti.current) return
    bankaBitti.current = true
    bankaBittiRef.current(cevaplar.current, yarim)
  }, [])

  const ilerle = useCallback(() => {
    if (bankaTuru) {
      if (bankaBitti.current) return
      if (sira + 1 === banka.length) {
        bankaTurunuBitir(false)
        return
      }
      setSoru(banka[sira + 1])
    } else {
      const yeni = veri.current && kelimeSiradaki(havuz.current, veri.current)
      if (!yeni) { setAsama('hata'); return }
      setSoru(yeni)
    }
    setSira(s => s + 1)
  }, [banka, bankaTuru, bankaTurunuBitir, sira])

  const cevapla = (dogru: boolean) => {
    if (!soru || bankaBitti.current) return
    const cevap: BankaCevabi = { soru: { oyun: 'kelime', kelime: soru }, dogruMu: dogru }
    if (bankaTuru) cevaplar.current.push(cevap)
    else {
      if (veri.current) {
        kelimeAkisCevapla(veri.current, soru.kimlik, dogru)
        try { localStorage.setItem(KELIME_TEKRAR_ANAHTARI, kelimeTekrariYaz(veri.current)) } catch { /* oturum belleği */ }
      }
      // Süresiz alıştırmada rekor yok, fakat yanlışlar hemen bankaya girer.
      onCevap(cevap)
    }
    setIstatistik(eski => {
      const seri = dogru ? eski.seri + 1 : 0
      return { dogru: eski.dogru + Number(dogru), yanlis: eski.yanlis + Number(!dogru), seri, enIyiSeri: Math.max(seri, eski.enIyiSeri) }
    })
    oyunSesiCal(dogru ? 'dogru' : 'yanlis', sesAcik)
  }

  const oynuyor = asama === 'oyun' && soru !== null
  const turdanCik = () => {
    // Genel testte yarıda çıkılsa da o ana kadar bilinen kelimeler sayılır.
    // Son kartın zamanlayıcısı ve çıkış aynı anda çalışsa bile tur tek kez biter.
    if (bankaTuru) {
      if (bankaBitti.current) return
      if (cevaplar.current.length > 0) {
        bankaTurunuBitir(true)
        return
      }
      bankaBitti.current = true
    }
    onCik()
  }
  useGeriKatmani(oynuyor && !yardim, turdanCik)
  useGeriKatmani(yardim, () => setYardim(false))
  return (
    <OyunKabugu
      oyunId="kelime"
      baslik={BASLIK}
      sayac={oynuyor ? { kalan: 0, toplam: 0, mod: 'rahat', sira: sira + 1, rekor: 0, ...istatistik } : null}
      onCik={turdanCik}
      onYardim={() => setYardim(true)}
    >
      {oynuyor && soru ? (
        <>
          <KelimeEkrani key={sira} soru={soru} duraklat={yardim} onCevap={cevapla} onIlerle={ilerle} />
          {yardim && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-black/35 p-5">
              <div role="dialog" aria-label="Nasıl oynanır" className="w-full max-w-sm rounded-3xl bg-card p-5">
                <h2 className="font-display text-xl font-extrabold">Nasıl oynanır?</h2>
                <p className="mt-2 text-sm">İngilizce kelimenin Türkçe karşılığını seç. Yanlışlar daha sık, doğru bildiklerin daha seyrek gelir.</p>
                <button type="button" onClick={() => setYardim(false)} className="mt-4 min-h-12 w-full rounded-2xl bg-primary-dolu font-display font-extrabold text-white">Devam et</button>
              </div>
            </div>
          )}
        </>
      ) : (
        <section className="flex flex-1 flex-col justify-center gap-4">
          <div className="grid place-items-center"><Rabi durum="calisiyor" poz="yapboz" boyut={108} /></div>
          <div className="golge-kart rounded-3xl bg-card p-5 text-center">
            <h2 className="font-display text-2xl font-extrabold">{BASLIK}</h2>
            <p className="mt-2 text-sm text-muted-foreground">10.000 kelime · Süresiz pratik · Aralıklı tekrar</p>
            <p className="mt-3 text-sm">İngilizce kelimenin Türkçe karşılığına dokun. Sıradaki soru kendiliğinden gelir.</p>
            {asama === 'hata' && <p role="alert" className="mt-3 text-sm text-ikincil">Kelime havuzu açılamadı. Tekrar dene.</p>}
            <button type="button" disabled={asama === 'yukleniyor'} onClick={() => setAsama('yukleniyor')} className="mt-5 min-h-12 w-full rounded-2xl bg-primary-dolu font-display font-extrabold text-white disabled:opacity-60">
              {asama === 'yukleniyor' ? 'Hazırlanıyor…' : asama === 'hata' ? 'Tekrar dene' : 'Başla'}
            </button>
            <a href="/lisanslar/ingilizce-kelimeler/index.html" target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-primary underline">Kelime ve çeviri kaynakları</a>
          </div>
        </section>
      )}
    </OyunKabugu>
  )
}

function KelimeEkrani({ soru, duraklat, onCevap, onIlerle }: {
  soru: KelimeSorusu
  duraklat: boolean
  onCevap: (dogru: boolean) => void
  onIlerle: () => void
}) {
  const [secenekler] = useState(() => karistir(soru.secenekler))
  const [cevap, setCevap] = useState<string | null>(null)
  const cevaplandi = useRef(false)
  const baslik = useRef<HTMLHeadingElement>(null)
  const dogru = cevap === soru.anlam
  useEffect(() => { if (!duraklat) baslik.current?.focus({ preventScroll: true }) }, [duraklat])
  useEffect(() => {
    if (cevap === null || duraklat) return
    const id = window.setTimeout(onIlerle, dogru ? 420 : 1300)
    return () => window.clearTimeout(id)
  }, [cevap, dogru, duraklat, onIlerle])

  return (
    <section className="flex flex-1 flex-col justify-center gap-3 py-2" data-kelime-testi>
      <div className="grid place-items-center">
        <Rabi durum={cevap === null ? 'calisiyor' : dogru ? 'mutlu' : 'uzgun'} poz="yapboz" boyut={96} />
      </div>
      <div className="golge-kart rounded-[20px] bg-card px-4 py-5">
        <p className="mb-2 text-center text-xs font-bold text-muted-foreground">Türkçe karşılığını seç</p>
        <h2 ref={baslik} tabIndex={-1} lang="en" className="text-center [overflow-wrap:anywhere] font-display text-3xl font-extrabold leading-snug outline-none">{soru.kimlik}</h2>
      </div>
      <div className="flex flex-col gap-2">
        {secenekler.map((secenek, i) => (
          <OyunSikki key={secenek} sira={i}
            hal={sikHali(cevap !== null, cevap === secenek, secenek === soru.anlam)}
            onSec={() => {
              if (cevaplandi.current || duraklat) return
              cevaplandi.current = true
              setCevap(secenek)
              onCevap(secenek === soru.anlam)
            }}
            className="min-h-[52px] py-2.5 text-[15.5px]"
          >{secenek}</OyunSikki>
        ))}
      </div>
      <div role="status" aria-atomic="true" className="sr-only">
        {cevap !== null && (dogru ? 'Doğru!' : 'Doğru cevap: ' + soru.anlam)}
      </div>
    </section>
  )
}
