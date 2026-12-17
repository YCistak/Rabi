'use client'

import { ArrowDown, ArrowRight, ArrowUp, Check, Gamepad2, RotateCcw, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useGeriKatmani } from '@/lib/geri'
import { oyunSesiCal } from '@/lib/oyunlar/oyun-sesi'
import type { HaritaOyunu, HaritaParca, HaritaTur } from '@/lib/oyunlar/harita/tip'
import { baslangicSirasi, sayiyiOku, turCevabiMetni, turCozulduMu } from '@/lib/oyunlar/harita/tur'
import { cn } from '@/lib/utils'

const dugme = 'min-h-11 rounded-[15px] border border-border bg-card px-3 py-2 font-extrabold text-foreground transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
const birincil = 'min-h-12 rounded-[15px] bg-primary-derin px-4 py-2 font-extrabold text-white transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50'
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
  const [puan, setPuan] = useState(0)
  const [deneme, setDeneme] = useState(0)
  const [cikis, setCikis] = useState(false)
  const bitti = sira >= oyun.turlar.length
  const tur = oyun.turlar[(sira + deneme) % oyun.turlar.length]
  const kapat = () => {
    if (bitti || cikis) onKapat()
    else setCikis(true)
  }
  // Yerel geri tuşu çağırmadan önce katmanı yığından çıkarır.
  // Onayın ayrı kaydı, vazgeçince oyun katmanını yeniden kurar.
  useGeriKatmani(!cikis, kapat)
  useGeriKatmani(cikis, () => setCikis(false))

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
      onCancel={(olay) => {
        olay.preventDefault()
        if (cikis) setCikis(false)
        else kapat()
      }}
      className="tam-katman-girisi fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-background p-0 text-foreground"
    >
      <div className="mx-auto min-h-full max-w-xl px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-black tracking-[.2em] text-ikincil"><Gamepad2 size={15} aria-hidden /> RABİ · MİNİ OYUN</p>
            <h1 id={baslik} className="mt-1 font-display text-[25px] font-extrabold tracking-tight">{oyun.ad}</h1>
            <p className="mt-1 text-sm font-bold text-muted-foreground">{konuAdi ?? oyun.aciklama}</p>
          </div>
          <button type="button" onClick={kapat} aria-label="Oyunu kapat" className={cn(dugme, 'grid size-11 shrink-0 place-items-center rounded-full p-0')}><X size={20} aria-hidden /></button>
        </header>

        {cikis ? (
          <section aria-label="Çıkış onayı" className="golge-kart rounded-[22px] bg-card p-5">
            <h2 className="font-display text-lg font-extrabold">Turdan çıkılsın mı?</h2>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">Bu turdaki ilerleme kaydedilmez.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => setCikis(false)} className={birincil} autoFocus>Oyuna dön</button>
              <button type="button" onClick={onKapat} className={dugme}>Çık</button>
            </div>
          </section>
        ) : null}

        <div hidden={cikis}>
          {bitti ? (
            <section className="golge-kart space-y-4 rounded-[22px] bg-card p-5 text-center" aria-live="polite" data-harita-oyun-sonu>
              <span className="mx-auto grid size-14 place-items-center rounded-[18px] bg-primary-soft text-primary"><Check size={28} aria-hidden /></span>
              <h2 className="font-display text-2xl font-extrabold">Tur tamamlandı</h2>
              <p className="text-lg font-extrabold">{puan} / {oyun.turlar.length} doğru</p>
              <p className="text-sm font-semibold text-muted-foreground">Rahat pratik · Ders ilerlemeni ve rekorlarını değiştirmez.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" className={cn(birincil, 'inline-flex items-center gap-2')} onClick={() => {
                  setSira(0)
                  setPuan(0)
                  setDeneme((d) => d + 1)
                }}><RotateCcw size={17} aria-hidden /> Tekrar oyna</button>
                <button type="button" className={dugme} onClick={onKapat}>Geri dön</button>
              </div>
            </section>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-3 text-sm font-extrabold">
                <span className="shrink-0 rounded-full bg-primary-soft px-3 py-1 text-primary">Rahat · Süresiz</span>
                <progress value={sira + 1} max={oyun.turlar.length} aria-label="Tur ilerlemesi" className="min-w-0 flex-1 accent-primary" />
                <span className="shrink-0 tabular-nums" aria-label={`${oyun.turlar.length} görevden ${sira + 1}. görev`}>{sira + 1}/{oyun.turlar.length}</span>
              </div>
              <TurEkrani
                key={`${sira}-${deneme}`}
                tur={tur}
                donus={sira + deneme + 1}
                son={sira + 1 === oyun.turlar.length}
                onCevap={(dogru) => {
                  if (dogru) setPuan((p) => p + 1)
                  oyunSesiCal(dogru ? 'dogru' : 'yanlis', sesAcik)
                }}
                onIlerle={() => {
                  setSira((s) => s + 1)
                  if (sira + 1 === oyun.turlar.length) oyunSesiCal('bitis', sesAcik)
                }}
              />
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

function TurEkrani({ tur, donus, son, onCevap, onIlerle }: {
  tur: HaritaTur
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
    <section className="golge-kart space-y-4 rounded-[22px] bg-card p-4 sm:p-5" data-etkilesim={tur.tur}>
      <h2 ref={baslik} tabIndex={-1} className="font-display text-[19px] font-extrabold leading-snug outline-none">{tur.soru}</h2>
      {tur.baglam && <p className="whitespace-pre-line rounded-[15px] bg-muted p-3 text-sm font-bold leading-relaxed">{tur.baglam}</p>}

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
          <div ref={geriBildirim} tabIndex={-1} role="status" className={cn('rounded-[15px] border p-3 outline-none', sonuc ? 'border-success bg-success-soft' : 'border-primary bg-primary-soft')}>
            <p className="font-extrabold">{sonuc ? 'Doğru!' : 'Bu kez olmadı'}</p>
            {!sonuc && <p className="mt-1 text-sm font-extrabold">{turCevabiMetni(tur)}</p>}
            <p className="mt-1 text-sm font-semibold leading-relaxed">{tur.aciklama}</p>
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
