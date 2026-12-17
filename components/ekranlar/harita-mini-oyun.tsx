'use client'

import { ArrowRight, Check, GripVertical, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import { useGeriKatmani } from '@/lib/geri'
import { gorevGoruldu, gorevKimligi, oturumHazirla } from '@/lib/oyunlar/harita/oturum'
import { kelimeAkisCevapla, kelimeSiradaki, kelimeTekrariOku, kelimeTekrariYaz } from '@/lib/oyunlar/harita/kelime-tekrari'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import type { HaritaOyunu, HaritaParca, HaritaTur } from '@/lib/oyunlar/harita/tip'
import { baslangicSirasi, karisikParcalar, sayiyiOku, secimiDegistir, siradaTasi, turCevabiMetni, turCozulduMu } from '@/lib/oyunlar/harita/tur'
import { Bildirim, OyunKabugu, TurSonu } from '@/components/oyun-kabuk'
import { PratikOyunTanitim } from '@/components/oyun-tanitim'
import { GeriSayim } from '@/components/oyun-geri-sayim'
import { dersVurgusu } from '@/components/ders-renkleri'
import { Rabi } from '@/components/maskot/rabi'
import { cn } from '@/lib/utils'

const dugme = 'min-h-11 rounded-[17px] border-2 border-[var(--vurgu-kenar)] bg-card px-3 py-2 font-display font-extrabold text-foreground shadow-[0_3px_0_var(--vurgu-kenar)] transition enabled:active:translate-y-[3px] enabled:active:shadow-none focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
const birincil = 'min-h-12 rounded-[17px] bg-primary-dolu px-4 py-2 font-display text-[15px] font-extrabold text-white transition active:brightness-95 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
const etkin = 'border-primary bg-primary-soft text-primary'

const bosIstatistik = { dogru: 0, yanlis: 0, seri: 0, enIyiSeri: 0 }

export function HaritaMiniOyun({ oyun, konuAdi, sesAcik, onKapat }: {
  oyun: HaritaOyunu
  konuAdi?: string
  sesAcik: boolean
  onKapat: () => void
}) {
  const pencere = useRef<HTMLDialogElement>(null)
  const baslik = useId()
  const [sira, setSira] = useState(0)
  const [istatistik, setIstatistik] = useState(bosIstatistik)
  const [deneme, setDeneme] = useState(0)
  const [oturum, setOturum] = useState<HaritaTur[]>([])
  const havuz = useRef(oyun.turlar)
  const yukleme = useRef(false)
  const [hazirlaniyor, setHazirlaniyor] = useState(false)
  const [yuklemeHatasi, setYuklemeHatasi] = useState(false)
  const gecmis = useRef<string[]>([])
  const [karisimTohumu, setKarisimTohumu] = useState(0)
  const depoAnahtari = `rabi-harita-oyun-gecmisi-v1:${oyun.id}`
  const kelimeAnahtari = `rabi-kelime-tekrari-v1:${oyun.id}`
  const kelimeVerisi = useRef<ReturnType<typeof kelimeTekrariOku> | null>(null)
  const kesintisiz = oyun.kelimeTekrari === true
  const [cikis, setCikis] = useState(false)
  const [asama, setAsama] = useState<'tanitim' | 'sayim' | 'oyun'>('tanitim')
  const [yardim, setYardim] = useState(false)
  const soru = oturum[kesintisiz ? 0 : sira]
  const turkceSoru = kesintisiz && (sira + (karisimTohumu & 1)) % 2 === 1
  const tur = turkceSoru && soru?.tur === 'sec' && soru.tersCeviri ? { ...soru, ...soru.tersCeviri } : soru
  const bitti = !tur
  const { dogru, yanlis, seri, enIyiSeri } = istatistik
  const kaydet = (bildi: boolean) => {
    setIstatistik((eski) => {
      const seri = bildi ? eski.seri + 1 : 0
      return { dogru: eski.dogru + Number(bildi), yanlis: eski.yanlis + Number(!bildi), seri, enIyiSeri: Math.max(seri, eski.enIyiSeri) }
    })
    oyunSesiCal(bildi ? 'dogru' : 'yanlis', sesAcik)
  }
  const baslat = useCallback(() => setAsama('oyun'), [])
  const kelimeIlerle = useCallback(() => {
    const veri = kelimeVerisi.current
    if (!veri) return
    const yeni = kelimeSiradaki(havuz.current, veri)
    if (!yeni) return
    setOturum([yeni])
    setSira((s) => s + 1)
  }, [])
  const turuHazirla = async (sonrakiAsama: 'sayim' | 'oyun') => {
    if (yukleme.current) return
    if (!havuz.current.length && oyun.havuzYukle) {
      yukleme.current = true
      setHazirlaniyor(true)
      setYuklemeHatasi(false)
      try {
        havuz.current = await oyun.havuzYukle()
        if (!havuz.current.length) throw new Error('empty game pool')
      } catch {
        setYuklemeHatasi(true)
        return
      } finally {
        yukleme.current = false
        setHazirlaniyor(false)
      }
      if (!pencere.current?.open) return
    }
    if (oyun.kelimeTekrari) {
      if (!kelimeVerisi.current) {
        let kayit = null
        try { kayit = localStorage.getItem(kelimeAnahtari) } catch { /* Oturum belleğinde sürdür. */ }
        kelimeVerisi.current = kelimeTekrariOku(kayit)
      }
      const ilk = kelimeSiradaki(havuz.current, kelimeVerisi.current)
      if (!ilk) {
        setYuklemeHatasi(true)
        return
      }
      setOturum([ilk])
    } else {
      try {
        const kayit: unknown = JSON.parse(localStorage.getItem(depoAnahtari) ?? 'null')
        if (Array.isArray(kayit)) gecmis.current = kayit.filter((id): id is string => typeof id === 'string').slice(-havuz.current.length)
      } catch { /* Özel taramada da bu oturum içinde yeni sorular gelmeye devam eder. */ }
      setOturum(oturumHazirla(havuz.current, gecmis.current))
    }
    setKarisimTohumu(Math.floor(Math.random() * 4294967296))
    setSira(0)
    setIstatistik(bosIstatistik)
    setDeneme((d) => d + 1)
    setAsama(kesintisiz ? 'oyun' : sonrakiAsama)
  }

  useEffect(() => {
    if (oyun.kelimeTekrari || asama !== 'oyun' || !tur) return
    gecmis.current = gorevGoruldu(gecmis.current, gorevKimligi(tur), havuz.current.length)
    try { localStorage.setItem(depoAnahtari, JSON.stringify(gecmis.current)) } catch { /* Bellek yedeği kullanılır. */ }
  }, [asama, tur, depoAnahtari, oyun.kelimeTekrari])
  const geri = () => {
    if (cikis) setCikis(false)
    else if (yardim) setYardim(false)
    else if (asama !== 'oyun' || bitti || kesintisiz) onKapat()
    else setCikis(true)
  }
  // Ortak Onay bileşeni açıkken geri tuşunu kendisi tutar.
  useGeriKatmani(!cikis, geri)

  useEffect(() => {
    const eleman = pencere.current
    if (!eleman) return
    if (!eleman.open) eleman.showModal()
    const onceki = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      eleman.close()
      document.body.style.overflow = onceki
    }
  }, [])

  return (
    <dialog
      ref={pencere}
      aria-labelledby={baslik}
      onCancel={(olay) => { olay.preventDefault(); geri() }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-background p-0 text-foreground"
      style={dersVurgusu(oyun.ders)}
    >
      <span id={baslik} className="sr-only">{oyun.ad}</span>
      {(asama === 'tanitim' || yardim) && (
        <PratikOyunTanitim
          baslik={oyun.ad}
          aciklama={oyun.aciklama}
          hazirlaniyor={hazirlaniyor}
          hata={yuklemeHatasi ? 'Kelime havuzu açılamadı. Başla’ya dokunup tekrar dene.' : undefined}
          kaynak={oyun.kaynak}
          baslatir={asama === 'tanitim'}
          onKapat={asama === 'tanitim' ? onKapat : () => setYardim(false)}
          onBasla={() => turuHazirla('sayim')}
        />
      )}
      {asama === 'sayim' && <GeriSayim onBitti={baslat} />}
      {asama === 'oyun' && (
        <div hidden={yardim}>
          <OyunKabugu
            ders={oyun.ders}
            baslik={oyun.ad}
            sayac={bitti ? null : { kalan: 0, toplam: 0, mod: 'rahat', sira: sira + 1,
              dogru, yanlis, rekor: 0, seri, enIyiSeri, kesintisiz, gorevSayisi: kesintisiz ? undefined : oturum.length }}
            cikisOnayi={{ acik: cikis, ayarla: setCikis }}
            onCik={onKapat}
            onYardim={() => setYardim(true)}
          >
            {bitti ? (
              <div className="flex flex-1 flex-col" data-harita-oyun-sonu>
                <TurSonu
                  ders={oyun.ders}
                  pratik
                  dogru={dogru}
                  yanlis={yanlis}
                  enIyiSeri={enIyiSeri}
                  rekor={0}
                  yeniRekor={false}
                  bankaTuru={false}
                  mod="rahat"
                  altBaslik="Yeni bir turla devam edebilirsin."
                  bolumBasligi=""
                  bolumAltYazisi=""
                  onTekrar={() => turuHazirla('oyun')}
                  onCik={onKapat}
                />
              </div>
            ) : kesintisiz && tur.tur === 'sec' ? (
              <KelimeEkrani
                key={sira}
                tur={tur}
                turkceSoru={turkceSoru}
                donus={karisimTohumu + Math.imul(sira, 2654435761)}
                duraklat={yardim}
                onCevap={(bildi) => {
                  if (tur.kimlik && kelimeVerisi.current) {
                    kelimeAkisCevapla(kelimeVerisi.current, tur.kimlik, bildi)
                    try { localStorage.setItem(kelimeAnahtari, kelimeTekrariYaz(kelimeVerisi.current)) } catch { /* Bellek yedeği. */ }
                  }
                  kaydet(bildi)
                }}
                onIlerle={kelimeIlerle}
              />
            ) : (
              <TurEkrani
                key={`${sira}-${deneme}`}
                tur={tur}
                sunum={oyun.sunum}
                konuAdi={konuAdi}
                donus={karisimTohumu + Math.imul(sira, 2654435761)}
                son={sira + 1 === oturum.length}
                onCevap={kaydet}
                onIlerle={() => {
                  setSira((s) => s + 1)
                  if (sira + 1 === oturum.length) oyunSesiCal('bitis', sesAcik)
                }}
              />
            )}
          </OyunKabugu>
        </div>
      )}
    </dialog>
  )
}

function KelimeEkrani({ tur, turkceSoru, donus, duraklat, onCevap, onIlerle }: {
  tur: Extract<HaritaTur, { tur: 'sec' }>
  turkceSoru: boolean
  donus: number
  duraklat: boolean
  onCevap: (dogru: boolean) => void
  onIlerle: () => void
}) {
  const [cevap, setCevap] = useState<HaritaParca | null>(null)
  const cevaplandi = useRef(false)
  const baslik = useRef<HTMLHeadingElement>(null)
  const dogru = cevap !== null && tur.dogru.includes(cevap.id)
  const soruDili = turkceSoru ? 'tr' : 'en'
  const secenekDili = turkceSoru ? 'en' : 'tr'
  useEffect(() => { if (!duraklat) baslik.current?.focus({ preventScroll: true }) }, [duraklat])
  useEffect(() => {
    if (!cevap || duraklat) return
    const id = window.setTimeout(onIlerle, dogru ? 240 : 2000)
    return () => window.clearTimeout(id)
  }, [cevap, dogru, duraklat, onIlerle])

  return (
    <section className="flex flex-1 flex-col gap-3 py-3" data-etkilesim="sec" data-kelime-testi>
      <div className="golge-kart grid min-h-28 place-items-center rounded-[22px] border border-[var(--vurgu-kenar)] bg-primary-soft p-4 text-center">
        <h2 ref={baslik} tabIndex={-1} lang={soruDili}
          className="w-full [overflow-wrap:anywhere] font-display text-[clamp(2rem,7vw,2.7rem)] font-extrabold leading-tight outline-none"
        >{tur.baglam}</h2>
      </div>
      <div className="grid gap-2">
        {karisikParcalar(tur.parcalar, donus).map((parca) => {
          const dogruSik = cevap !== null && tur.dogru.includes(parca.id)
          const yanlisSik = cevap?.id === parca.id && !dogru
          return (
            <button key={parca.id} type="button" disabled={cevap !== null}
              onClick={() => {
                if (cevaplandi.current) return
                cevaplandi.current = true
                setCevap(parca)
                onCevap(tur.dogru.includes(parca.id))
              }}
              className={cn(dugme, 'flex min-h-12 items-center justify-between gap-2.5 px-4 text-left text-base disabled:opacity-100',
                dogruSik && 'border-success bg-success-soft text-success',
                yanlisSik && 'border-danger bg-danger-soft text-danger',
                cevap && !dogruSik && !yanlisSik && 'disabled:opacity-60')}
            >
              <span lang={secenekDili}>{parca.ad}</span>
              {dogruSik ? <Check className="shrink-0" size={19} aria-hidden />
                : yanlisSik ? <X className="shrink-0" size={19} aria-hidden />
                : <span className="size-4 shrink-0 rounded-full border-2 border-muted-foreground/40" aria-hidden />}
            </button>
          )
        })}
      </div>
      <div role="status" aria-atomic="true">
        {cevap && !dogru && (
          <div className="grid gap-1.5 rounded-[17px] border border-border bg-card px-4 py-2.5 text-sm leading-snug">
            <p><span className="font-extrabold text-success">Doğru: </span>
              <b lang={soruDili}>{tur.baglam}</b> = <b lang={secenekDili}>{tur.dogru[0]}</b>
            </p>
            {cevap.karsilik && <p><span className="font-extrabold text-muted-foreground">Seçtiğin: </span>
              <b lang={secenekDili}>{cevap.ad}</b> = <b lang={soruDili}>{cevap.karsilik}</b>
            </p>}
          </div>
        )}
        {dogru && <span className="sr-only">Doğru!</span>}
      </div>
    </section>
  )
}

function TurEkrani({ tur, sunum, konuAdi, donus, son, onCevap, onIlerle }: {
  tur: HaritaTur
  sunum?: HaritaOyunu['sunum']
  konuAdi?: string
  donus: number
  son: boolean
  onCevap: (dogru: boolean) => void
  onIlerle: () => void
}) {
  const cumle = sunum === 'cumle' && tur.tur === 'sirala'
  const [secilen, setSecilen] = useState<string[]>(() => tur.tur === 'sirala' && !cumle ? baslangicSirasi(tur, donus) : [])
  const [kelimeBankasi] = useState<string[]>(() => tur.tur === 'sirala' && cumle ? baslangicSirasi(tur, donus) : [])
  const [eslesmeler, setEslesmeler] = useState<Record<string, string>>({})
  const [parca, setParca] = useState('')
  const [metinler, setMetinler] = useState<string[]>(() =>
    tur.tur === 'sayi' ? tur.alanlar.map((a) => a.baslangic === undefined ? '' : String(a.baslangic)) : [])
  const [sonuc, setSonuc] = useState<boolean | null>(null)
  const kilitli = sonuc !== null
  const cevaplandi = useRef(false)
  const ilerledi = useRef(false)
  const baslik = useRef<HTMLHeadingElement>(null)
  const geriBildirim = useRef<HTMLDivElement>(null)
  useEffect(() => { baslik.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { if (kilitli) geriBildirim.current?.focus() }, [kilitli])

  const tekSecim = (tur.tur === 'sec' || tur.tur === 'harita') && tur.tekSecim
  const sec = (id: string) => setSecilen((eski) => secimiDegistir(eski, id, tekSecim))
  const sayilar = metinler.map(sayiyiOku)
  const hazir = tur.tur === 'sayi'
    ? tur.alanlar.every((a, i) => sayilar[i] !== null && sayilar[i] >= a.min && sayilar[i] <= a.max)
    : tur.tur === 'esle'
      ? tur.parcalar.every(({ id }) => Object.hasOwn(eslesmeler, id))
      : cumle ? secilen.length === tur.parcalar.length : secilen.length > 0
  const denetle = () => {
    if (cevaplandi.current || !hazir) return
    cevaplandi.current = true
    const dogru = turCozulduMu(tur, { secilen, eslesmeler, sayilar })
    setSonuc(dogru)
    onCevap(dogru)
  }
  const metniDegistir = (i: number, metin: string) => setMetinler((eski) => eski.map((m, j) => j === i ? metin : m))
  const parcaDugmesi = (p: HaritaParca) => (
    <button key={p.id} type="button" aria-pressed={secilen.includes(p.id)} disabled={kilitli} onClick={() => sec(p.id)}
      className={cn(dugme, secilen.includes(p.id) && etkin)}>
      {p.ad}
    </button>
  )
  return (
    <section className={cn("flex flex-1 flex-col gap-3 py-2", !cumle && "justify-center")} data-etkilesim={tur.tur}>
      <div className="grid place-items-center">
        <Rabi durum={sonuc === null ? 'calisiyor' : sonuc ? 'mutlu' : 'uzgun'} poz="yapboz" boyut={cumle ? 68 : 96} />
      </div>
      <div className={cn("golge-kart rounded-[20px] bg-card px-4 py-3.5 text-center", cumle && "border border-[var(--vurgu-kenar)] bg-primary-soft py-4")}>
        {konuAdi && <p className="mb-1 text-[11.5px] font-extrabold text-muted-foreground">{konuAdi}</p>}
        <h2 ref={baslik} tabIndex={-1} className="font-display text-[19px] font-extrabold leading-snug outline-none">{tur.soru}</h2>
        {tur.baglam && <p className={cn("mt-2 whitespace-pre-line break-words font-bold leading-relaxed", cumle ? "text-lg" : "text-sm")}>{tur.baglam}</p>}
      </div>

      {tur.tur === 'sec' && (
        tur.dizilim === 'dize' && tur.satirlar ? (
          <div className="space-y-2 rounded-[15px] bg-muted p-3">
            {tur.satirlar.map((satir, i) => (
              <div key={i} className="flex flex-wrap gap-1.5" aria-label={`${i + 1}. dize`}>
                {satir.map((id) => {
                  const p = tur.parcalar.find((aday) => aday.id === id)
                  return p && parcaDugmesi(p)
                })}
              </div>
            ))}
          </div>
        ) : <div className="flex flex-wrap gap-2">{tur.parcalar.map(parcaDugmesi)}</div>
      )}

      {tur.tur === 'sirala' && cumle && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Cümlen</h3>
              <button type="button" disabled={kilitli || !secilen.length} onClick={() => setSecilen([])}
                className="min-h-8 px-2 text-xs font-extrabold text-primary disabled:opacity-40">Temizle</button>
            </div>
            <div role="group" aria-label="Cümlen" className="flex min-h-28 flex-wrap content-start gap-2 rounded-[20px] border-2 border-dashed border-[var(--vurgu-kenar)] bg-card p-3">
              {!secilen.length && <p className="py-3 text-sm font-bold text-muted-foreground">Kelimelere dokunarak cümleni kur.</p>}
              {secilen.map((id) => {
                const p = tur.parcalar.find((parca) => parca.id === id)
                return p && <button type="button" key={id} aria-label={p.ad + ' kelimesini çıkar'}
                  disabled={kilitli} onClick={() => setSecilen((eski) => eski.filter((k) => k !== id))}
                  className={cn(dugme, etkin)}>{p.ad}</button>
              })}
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">Kelime Havuzu</h3>
            <div role="group" aria-label="Kelime Havuzu" className="flex flex-wrap gap-2">
              {kelimeBankasi.map((id) => {
                const p = tur.parcalar.find((parca) => parca.id === id)
                return p && <button type="button" key={id}
                  disabled={kilitli || secilen.includes(id)} onClick={() => setSecilen((eski) => eski.includes(id) ? eski : [...eski, id])}
                  className={dugme}>{p.ad}</button>
              })}
            </div>
          </div>
        </div>
      )}
      {tur.tur === 'sirala' && !cumle && (
        <SurukleSirala
          sira={secilen}
          parcalar={tur.parcalar}
          kilitli={kilitli}
          tasi={(id, hedef) => setSecilen((eski) => siradaTasi(eski, id, hedef))}
        />
      )}

      {tur.tur === 'esle' && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-muted-foreground">Önce parçaya, sonra ait olduğu kutuya dokun.</p>
          <div className="flex flex-wrap gap-2">
            {tur.parcalar.map((p) => (
              <button key={p.id} type="button" aria-pressed={parca === p.id} onClick={() => setParca(p.id)} disabled={kilitli} className={cn(dugme, parca === p.id && etkin)}>
                {p.ad}
                {eslesmeler[p.id] && <span className="block text-xs text-muted-foreground">{tur.hedefler.find((h) => h.id === eslesmeler[p.id])?.ad}</span>}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {tur.hedefler.map((h) => (
              <button type="button" key={h.id} disabled={kilitli || !parca} onClick={() => {
                setEslesmeler((eski) => ({ ...eski, [parca]: h.id }))
                setParca('')
              }} className={cn(dugme, 'min-h-14 border-dashed bg-muted text-sm')}>{h.ad}</button>
            ))}
          </div>
        </div>
      )}

      {tur.tur === 'harita' && <DokunmaGorseli tur={tur} secilen={secilen} kilitli={kilitli} sec={sec} />}

      {tur.tur === 'sayi' && (
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {tur.alanlar.map((a, i) => (
              <div key={i} className="rounded-[15px] bg-muted p-3">
                <label className="block text-sm font-extrabold">
                  {a.ad}
                  <input
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={kilitli}
                    value={metinler[i]}
                    onChange={(e) => metniDegistir(i, e.target.value)}
                    className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-card px-3 py-2 text-center font-extrabold tabular-nums"
                    aria-label={a.ad}
                  />
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {([-1, 1] as const).map((yon) => {
                    const sayi = sayilar[i]
                    const hedef = sayi === null ? Math.min(a.max, Math.max(a.min, 0)) : Number((sayi + yon * (a.adim ?? 1)).toFixed(8))
                    return <button type="button" key={yon} className={cn(dugme, 'px-1')} disabled={kilitli || hedef < a.min || hedef > a.max} aria-label={`${a.ad}: ${yon === 1 ? 'artır' : 'azalt'}`}
                      onClick={() => metniDegistir(i, String(hedef))}>{yon === 1 ? '+' : '−'}</button>
                  })}
                </div>
                <p className="mt-1 text-xs font-bold text-muted-foreground">{a.min} ile {a.max} arası</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {sonuc === null ? (
        <button type="button" className={cn(birincil, 'w-full')} onClick={denetle} disabled={!hazir}>Kontrol et</button>
      ) : (
        <>
          <div ref={geriBildirim} tabIndex={-1} role="status" className="outline-none">
            <Bildirim iyi={sonuc} baslik={sonuc ? 'Doğru!' : 'Bu kez olmadı'}
              aciklama={sonuc ? tur.aciklama : `${turCevabiMetni(tur)} · ${tur.aciklama}`} />
          </div>
          <button type="button" className={cn(birincil, 'flex w-full items-center justify-center gap-2')} onClick={() => {
            if (ilerledi.current) return
            ilerledi.current = true
            onIlerle()
          }}>{son ? 'Sonucu gör' : 'Sonraki soru'}<ArrowRight size={17} aria-hidden /></button>
        </>
      )}
    </section>
  )
}

function DokunmaGorseli({ tur, secilen, kilitli, sec }: {
  tur: Extract<HaritaTur, { tur: 'harita' }>
  secilen: readonly string[]
  kilitli: boolean
  sec: (id: string) => void
}) {
  return (
    <figure>
      <div className="relative aspect-[5/3] rounded-[15px] border border-border" style={{ background: tur.zemin ?? 'var(--muted)' }}>
        <svg aria-hidden="true" viewBox="0 0 100 60" className="absolute inset-0 size-full overflow-hidden rounded-[15px]">
          {tur.yollar?.map((y, i) => <path key={i} d={y.d} fill={y.dolgu ?? 'none'} stroke={y.cizgi ?? 'var(--muted-foreground)'} strokeWidth={y.genislik ?? 0.6} strokeLinecap="round" strokeLinejoin="round" />)}
          {tur.noktalar.filter((n) => n.seciliYol && secilen.includes(n.id)).map((n) =>
            <path key={n.id} d={n.seciliYol} fill="none" stroke="var(--primary)" strokeWidth={1.8} strokeLinecap="round" />)}
        </svg>
        {tur.noktalar.map((n, i) => (
          <button type="button" key={n.id} aria-label={n.ad} aria-pressed={secilen.includes(n.id)} disabled={kilitli} onClick={() => sec(n.id)}
            className={cn('absolute z-[1] grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-black focus-visible:outline-2 focus-visible:outline-ring',
              tur.tekSecim ? 'h-[11%] w-[10%]' : 'size-10')}
            style={{ left: `${n.x}%`, top: `${n.y / 0.6}%` }}>
            <span className={cn('grid size-6 place-items-center rounded-full border-2 border-current bg-card text-foreground shadow-sm', secilen.includes(n.id) && 'border-primary-derin bg-primary-derin text-white')}>
              {tur.etiketleriGizle ? (secilen.includes(n.id) ? '✓' : '·') : String.fromCharCode(65 + i)}
            </span>
          </button>
        ))}
      </div>
      {tur.altyazi && <figcaption className="mt-2 text-xs font-bold text-muted-foreground">{tur.altyazi}</figcaption>}
      {!tur.etiketleriGizle && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground" aria-hidden>
          {tur.noktalar.map((n, i) => <span key={n.id}>{String.fromCharCode(65 + i)} · {n.ad}</span>)}
        </div>
      )}
    </figure>
  )
}

function SurukleSirala({ sira, parcalar, kilitli, tasi }: {
  sira: readonly string[]
  parcalar: readonly HaritaParca[]
  kilitli: boolean
  tasi: (id: string, hedef: string) => void
}) {
  const liste = useRef<HTMLOListElement>(null)
  const surukleme = useRef<{ id: string; pointer: number; y: number; tasindi: boolean } | null>(null)
  const [alinan, setAlinan] = useState<string | null>(null)
  const [hedef, setHedef] = useState<string | null>(null)
  const [duyuru, setDuyuru] = useState('')

  const hedefBul = (y: number) => {
    const satirlar = liste.current?.querySelectorAll<HTMLElement>('[data-sira-karti]')
    if (!satirlar?.length) return null
    const ilk = satirlar[0].getBoundingClientRect()
    const son = satirlar[satirlar.length - 1].getBoundingClientRect()
    if (y < ilk.top - 24 || y > son.bottom + 24) return null
    return Array.from(satirlar).reduce((enYakin, satir) => {
      const orta = (el: HTMLElement) => {
        const r = el.getBoundingClientRect()
        return r.top + r.height / 2
      }
      return Math.abs(y - orta(satir)) < Math.abs(y - orta(enYakin)) ? satir : enYakin
    }).dataset.siraKarti ?? null
  }

  const hareket = (olay: PointerEvent<HTMLButtonElement>) => {
    const suruk = surukleme.current
    if (!suruk || olay.pointerId !== suruk.pointer) return
    if (!suruk.tasindi && Math.abs(olay.clientY - suruk.y) < 7) return
    suruk.tasindi = true
    const yeni = hedefBul(olay.clientY)
    setAlinan(suruk.id)
    setHedef(yeni)
  }

  const yerlestir = (id: string, hedefId: string) => {
    if (id !== hedefId) {
      tasi(id, hedefId)
      setDuyuru(`${parcalar.find((p) => p.id === id)?.ad}, ${sira.indexOf(hedefId) + 1}. sıraya taşındı.`)
    }
    setAlinan(null)
    setHedef(null)
  }

  const iptal = () => {
    if (!surukleme.current) return
    surukleme.current = null
    setAlinan(null)
    setHedef(null)
  }

  return (
    <div>
      <p className="mb-2 text-sm font-bold text-muted-foreground">Kartı tutup yeni sırasına sürükle. İstersen karta, sonra yeni yerine dokun.</p>
      <p className="sr-only" role="status">{duyuru}</p>
      <ol ref={liste} className="space-y-2">
        {sira.map((id, i) => {
          const ad = parcalar.find((p) => p.id === id)?.ad
          return (
            <li key={id} data-sira-karti={id}>
              <button type="button" disabled={kilitli} aria-label={`${i + 1}. sıra: ${ad}`} aria-pressed={alinan === id}
                className={cn(dugme, 'flex w-full items-center gap-2 text-left text-sm select-none touch-none enabled:cursor-grab enabled:active:cursor-grabbing',
                  alinan === id && etkin, hedef === id && alinan !== id && 'outline-2 outline-primary')}
                onPointerDown={(olay) => {
                  if (!olay.isPrimary || olay.button !== 0) return
                  surukleme.current = { id, pointer: olay.pointerId, y: olay.clientY, tasindi: false }
                  olay.currentTarget.setPointerCapture(olay.pointerId)
                }}
                onPointerMove={hareket}
                onPointerCancel={iptal}
                onLostPointerCapture={iptal}
                onContextMenu={(olay) => olay.preventDefault()}
                onPointerUp={(olay) => {
                  const suruk = surukleme.current
                  if (!suruk || olay.pointerId !== suruk.pointer) return
                  surukleme.current = null
                  if (suruk.tasindi) yerlestir(suruk.id, hedefBul(olay.clientY) ?? suruk.id)
                  else if (alinan) yerlestir(alinan, id)
                  else setAlinan(id)
                }}
                onClick={(olay) => {
                  // Fare/dokunma pointerup'ta, klavye ve yardımcı teknolojiler burada.
                  if (olay.detail !== 0) return
                  if (alinan) yerlestir(alinan, id)
                  else setAlinan(id)
                }}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-primary">{i + 1}</span>
                <span className="min-w-0 flex-1">{ad}</span>
                <GripVertical size={18} aria-hidden className="shrink-0 text-muted-foreground" />
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
