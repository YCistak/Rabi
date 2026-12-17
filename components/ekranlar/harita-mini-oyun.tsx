'use client'

import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useGeriKatmani } from '@/lib/geri'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import type { HaritaOyunu, HaritaParca, HaritaTur } from '@/lib/oyunlar/harita/tip'
import { baslangicSirasi, sayiyiOku, turCevabiMetni, turCozulduMu } from '@/lib/oyunlar/harita/tur'
import { Bildirim, OyunKabugu, TurSonu } from '@/components/oyun-kabuk'
import { PratikOyunTanitim } from '@/components/oyun-tanitim'
import { GeriSayim } from '@/components/oyun-geri-sayim'
import { dersVurgusu } from '@/components/ders-renkleri'
import { Rabi } from '@/components/maskot/rabi'
import { cn } from '@/lib/utils'

const dugme = 'min-h-11 rounded-[17px] border-2 border-[var(--vurgu-kenar)] bg-card px-3 py-2 font-display font-extrabold text-foreground shadow-[0_3px_0_var(--vurgu-kenar)] transition enabled:active:translate-y-[3px] enabled:active:shadow-none focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
const birincil = 'min-h-12 rounded-[17px] bg-primary-dolu px-4 py-2 font-display text-[15px] font-extrabold text-white transition active:brightness-95 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
const etkin = 'border-primary bg-primary-soft text-primary'

export function HaritaMiniOyun({ oyun, konuAdi, sesAcik, onKapat }: {
  oyun: HaritaOyunu
  konuAdi?: string
  sesAcik: boolean
  onKapat: () => void
}) {
  const pencere = useRef<HTMLDialogElement>(null)
  const baslik = useId()
  const [sira, setSira] = useState(0)
  const [cevaplar, setCevaplar] = useState<boolean[]>([])
  const [deneme, setDeneme] = useState(0)
  const [cikis, setCikis] = useState(false)
  const [asama, setAsama] = useState<'tanitim' | 'sayim' | 'oyun'>('tanitim')
  const [yardim, setYardim] = useState(false)
  const bitti = sira >= oyun.turlar.length
  const tur = oyun.turlar[(sira + deneme) % oyun.turlar.length]
  const dogru = cevaplar.filter(Boolean).length
  let seri = 0
  let enIyiSeri = 0
  for (const cevap of cevaplar) {
    seri = cevap ? seri + 1 : 0
    enIyiSeri = Math.max(seri, enIyiSeri)
  }
  const baslat = useCallback(() => setAsama('oyun'), [])
  const tekrar = useCallback(() => {
    setSira(0)
    setCevaplar([])
    setDeneme((d) => d + 1)
  }, [])
  const geri = () => {
    if (cikis) setCikis(false)
    else if (yardim) setYardim(false)
    else if (asama !== 'oyun' || bitti) onKapat()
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
          baslatir={asama === 'tanitim'}
          onKapat={asama === 'tanitim' ? onKapat : () => setYardim(false)}
          onBasla={() => setAsama('sayim')}
        />
      )}
      {asama === 'sayim' && <GeriSayim onBitti={baslat} />}
      {asama === 'oyun' && (
        <div hidden={yardim}>
          <OyunKabugu
            ders={oyun.ders}
            baslik={oyun.ad}
            sayac={bitti ? null : { kalan: 0, toplam: 0, mod: 'rahat', sira: sira + 1,
              dogru, yanlis: cevaplar.length - dogru, rekor: 0, seri, enIyiSeri, gorevSayisi: oyun.turlar.length }}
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
                  yanlis={cevaplar.length - dogru}
                  enIyiSeri={enIyiSeri}
                  rekor={0}
                  yeniRekor={false}
                  bankaTuru={false}
                  mod="rahat"
                  altBaslik="Ders ilerlemeni ve rekorlarını değiştirmez."
                  bolumBasligi=""
                  bolumAltYazisi=""
                  onTekrar={tekrar}
                  onCik={onKapat}
                />
              </div>
            ) : (
              <TurEkrani
                key={`${sira}-${deneme}`}
                tur={tur}
                konuAdi={konuAdi}
                donus={sira + deneme + 1}
                son={sira + 1 === oyun.turlar.length}
                onCevap={(dogru) => {
                  setCevaplar((c) => [...c, dogru])
                  oyunSesiCal(dogru ? 'dogru' : 'yanlis', sesAcik)
                }}
                onIlerle={() => {
                  setSira((s) => s + 1)
                  if (sira + 1 === oyun.turlar.length) oyunSesiCal('bitis', sesAcik)
                }}
              />
            )}
          </OyunKabugu>
        </div>
      )}
    </dialog>
  )
}

function TurEkrani({ tur, konuAdi, donus, son, onCevap, onIlerle }: {
  tur: HaritaTur
  konuAdi?: string
  donus: number
  son: boolean
  onCevap: (dogru: boolean) => void
  onIlerle: () => void
}) {
  const [secilen, setSecilen] = useState<string[]>(() => tur.tur === 'sirala' ? baslangicSirasi(tur, donus) : [])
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

  const sec = (id: string) => setSecilen((eski) => eski.includes(id) ? eski.filter((x) => x !== id) : [...eski, id])
  const kaydir = (i: number, yon: number) => setSecilen((eski) => {
    const j = i + yon
    if (j < 0 || j >= eski.length) return eski
    const yeni = [...eski]
    ;[yeni[i], yeni[j]] = [yeni[j], yeni[i]]
    return yeni
  })
  const sayilar = metinler.map(sayiyiOku)
  const hazir = tur.tur === 'sayi'
    ? tur.alanlar.every((a, i) => sayilar[i] !== null && sayilar[i] >= a.min && sayilar[i] <= a.max)
    : tur.tur === 'esle'
      ? tur.parcalar.every(({ id }) => Object.hasOwn(eslesmeler, id))
      : secilen.length > 0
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
      className={cn(dugme, secilen.includes(p.id) && etkin)}>{p.ad}</button>
  )
  return (
    <section className="flex flex-1 flex-col justify-center gap-3 py-2" data-etkilesim={tur.tur}>
      <div className="grid place-items-center">
        <Rabi durum={sonuc === null ? 'calisiyor' : sonuc ? 'mutlu' : 'uzgun'} poz="yapboz" boyut={96} />
      </div>
      <div className="golge-kart rounded-[20px] bg-card px-4 py-3.5 text-center">
        {konuAdi && <p className="mb-1 text-[11.5px] font-extrabold text-muted-foreground">{konuAdi}</p>}
        <h2 ref={baslik} tabIndex={-1} className="font-display text-[19px] font-extrabold leading-snug outline-none">{tur.soru}</h2>
        {tur.baglam && <p className="mt-2 whitespace-pre-line text-sm font-bold leading-relaxed">{tur.baglam}</p>}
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

      {tur.tur === 'sirala' && (
        <ol className="space-y-2">
          {secilen.map((id, i) => {
            const ad = tur.parcalar.find((p) => p.id === id)?.ad
            return (
              <li key={id} className="flex items-center gap-2 rounded-[15px] bg-muted p-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card font-extrabold text-primary">{i + 1}</span>
                <span className="min-w-0 flex-1 text-sm font-bold">{ad}</span>
                <button type="button" className={cn(dugme, 'grid size-11 place-items-center p-0')} aria-label={`${ad}: yukarı taşı`} disabled={kilitli || i === 0} onClick={() => kaydir(i, -1)}><ArrowUp size={18} aria-hidden /></button>
                <button type="button" className={cn(dugme, 'grid size-11 place-items-center p-0')} aria-label={`${ad}: aşağı taşı`} disabled={kilitli || i === secilen.length - 1} onClick={() => kaydir(i, 1)}><ArrowDown size={18} aria-hidden /></button>
              </li>
            )
          })}
        </ol>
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
          {tur.gorsel === 'dogru' && <SayiDogrusunuCiz tur={tur} sayilar={sayilar} kilitli={kilitli} degistir={metniDegistir} />}
          {tur.gorsel === 'parabol' && <ParaboluCiz sayilar={sayilar} />}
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
          }}>{son ? 'Sonucu gör' : 'Sonraki görev'}<ArrowRight size={17} aria-hidden /></button>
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
            className="absolute z-[1] grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-black focus-visible:outline-2 focus-visible:outline-ring"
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

function SayiDogrusunuCiz({ tur, sayilar, kilitli, degistir }: {
  tur: Extract<HaritaTur, { tur: 'sayi' }>
  sayilar: readonly (number | null)[]
  kilitli: boolean
  degistir: (i: number, metin: string) => void
}) {
  const ikiAlan = tur.alanlar.slice(0, 2)
  const alt = Math.min(...ikiAlan.map((a) => a.min))
  const ust = Math.max(...ikiAlan.map((a) => a.max))
  const indis = sayilar[0] === null ? 0 : sayilar[1] === null ? 1 : 0
  const [uc, setUc] = useState<number | null>(null)
  if (ikiAlan.length !== 2 || !Number.isInteger(alt) || !Number.isInteger(ust) || ust - alt > 12) return null
  const tikler = Array.from({ length: ust - alt + 1 }, (_, i) => alt + i)
  return (
    <div className="rounded-[15px] bg-muted p-3">
      <p className="mb-2 text-xs font-bold text-muted-foreground">Sayı doğrusu · Dokunarak uçları yerleştir</p>
      <div className="grid auto-cols-[minmax(2rem,1fr)] grid-flow-col gap-1 overflow-x-auto">
        {tikler.map((x) => {
          const hedef = uc ?? indis
          const ucta = sayilar.slice(0, 2).includes(x)
          const arada = sayilar[0] !== null && sayilar[1] !== null && x > sayilar[0] && x < sayilar[1]
          return <button key={x} type="button" aria-label={`Sayı doğrusu: ${x}`} aria-pressed={ucta}
            disabled={kilitli || x < ikiAlan[hedef].min || x > ikiAlan[hedef].max} className={cn(dugme, 'min-w-0 px-0 tabular-nums', (ucta || arada) && etkin)}
            onClick={() => { degistir(hedef, String(x)); setUc(1 - hedef) }}>{x}</button>
        })}
      </div>
    </div>
  )
}

function ParaboluCiz({ sayilar }: { sayilar: readonly (number | null)[] }) {
  const cizimSiniri = useId()
  const a = sayilar[0] ?? 1
  const h = sayilar[1] ?? 0
  const k = sayilar[2] ?? 0
  const noktalar = Array.from({ length: 121 }, (_, i) => {
    const x = -6 + i / 10
    const y = a * (x - h) ** 2 + k
    return `${i === 0 ? 'M' : 'L'} ${(x * 10 + 65).toFixed(2)} ${(45 - y * 5).toFixed(2)}`
  }).join(' ')
  return (
    <svg role="img" aria-label={`Grafik önizlemesi: a ${a}, h ${h}, k ${k}`} viewBox="0 0 130 90" className="max-h-52 w-full rounded-[15px] bg-muted">
      <path d="M 5 45 H 125 M 65 5 V 85" stroke="var(--muted-foreground)" strokeWidth=".7" />
      <defs><clipPath id={cizimSiniri}><rect x="5" y="5" width="120" height="80" /></clipPath></defs>
      <path d={noktalar} fill="none" stroke="var(--primary)" strokeWidth="1.8" clipPath={`url(#${cizimSiniri})`} />
      {Math.abs(h) <= 6 && Math.abs(k) <= 8 && <circle cx={h * 10 + 65} cy={45 - k * 5} r="2.5" fill="var(--primary)" />}
      <text x="120" y="41" fontSize="5" fill="var(--foreground)">x</text>
      <text x="69" y="10" fontSize="5" fill="var(--foreground)">y</text>
    </svg>
  )
}
