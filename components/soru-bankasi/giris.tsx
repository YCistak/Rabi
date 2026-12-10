'use client'

import { Check, ChevronDown, ChevronRight, Play, RotateCcw, Shuffle, Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { OlcekliEmoji } from '@/components/olcekli-emoji'
import { Rabi } from '@/components/maskot/rabi'
import { BaslikSatiri, Halka } from '@/components/ui'
import { dersBul } from '@/lib/konu'
import { haritaTemasi } from '@/lib/konu/harita-temasi'
import { sureMetni } from '@/lib/soru-bankasi/bicim'
import { BANKA_DERSLERI, dersAdi, programDersi, type BankaDersi } from '@/lib/soru-bankasi/ders'
import { BANKA_DIZINLERI, bankaKonusuBul, type BankaKonusu } from '@/lib/soru-bankasi/dizin'
import { kaldiginYer, konuYuzdesi, testSayisi, testSoruSayisi, toplamYuzde } from '@/lib/soru-bankasi/ilerleme'
import { durumAl, TEST_BOYUTU } from '@/lib/soru-bankasi/mantik'
import type { OturumKayitlari } from '@/lib/soru-bankasi/oturum-kaydi'
import type { SoruBankasiKaydi } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { AltSayfa } from './alt-sayfa'
import { dersStili, HizliKutular, UstEtiket } from './ortak'

export type BankaSinifNo = 9 | 10 | 11
const SINIFLAR: BankaSinifNo[] = [9, 10, 11]
/** Seçilen ders kapanmadan önce vurgulu görünür (ms): Harita'daki seçimle aynı. */
const VURGU_SURESI = 300

export function sinifKonulari(ders: BankaDersi, sinif: BankaSinifNo): BankaKonusu[] {
  const veri = BANKA_DIZINLERI[ders].find((s) => s.sinif === sinif)
  return veri ? veri.temalar.flatMap((t) => t.konular) : []
}

function sinifDersleri(sinif: BankaSinifNo) {
  return BANKA_DERSLERI.filter((d) => sinifKonulari(d.id, sinif).length > 0)
}

function sinifOrtalamasi(kayit: SoruBankasiKaydi, sinif: BankaSinifNo): number {
  const liste = sinifDersleri(sinif)
    .map((d) => toplamYuzde(kayit, sinifKonulari(d.id, sinif)))
    .filter((y): y is number => y !== null)
  return liste.length === 0 ? 0 : Math.round(liste.reduce((a, b) => a + b, 0) / liste.length)
}

function DersSimgesi({ ders, boyut }: { ders: BankaDersi; boyut: number }) {
  const program = programDersi(ders)
  return (
    <span
      className="grid shrink-0 place-items-center rounded-xl"
      style={{ background: haritaTemasi(program).zemin, width: boyut, height: boyut }}
      aria-hidden
    >
      <OlcekliEmoji emoji={dersBul(program).ikon} boyut={Math.round(boyut * 0.55)} />
    </span>
  )
}

/**
 * Soru Bankası girişi: tek ders/sınıf kartı (Harita'daki gibi alttan açılan
 * seçim), yarım test varsa "Kaldığın yer", üç hızlı kutu ve konu listesi.
 * Arama, günlük hedef ve seri yok (kullanıcı onayladı, taslak 2026-12).
 */
export function SoruBankasiGiris({
  ders,
  sinif,
  kayit,
  oturumlar,
  yanlisVar,
  yildizVar,
  onSecim,
  onKonu,
  onKaldiginYer,
  onKarisik,
  onListe,
}: {
  ders: BankaDersi
  sinif: BankaSinifNo
  kayit: SoruBankasiKaydi
  oturumlar: OturumKayitlari
  yanlisVar: boolean
  yildizVar: boolean
  onSecim: (ders: BankaDersi, sinif: BankaSinifNo) => void
  onKonu: (konu: BankaKonusu) => void
  onKaldiginYer: (konu: BankaKonusu, test: number) => void
  onKarisik: () => void
  onListe: (tur: 'yanlis' | 'yildiz') => void
}) {
  const [secimAcik, setSecimAcik] = useState(false)
  const veri = BANKA_DIZINLERI[ders].find((s) => s.sinif === sinif)
  const konular = sinifKonulari(ders, sinif)
  const yuzde = toplamYuzde(kayit, konular)
  const havuzVar = konular.some((k) => k.sayi > 0 && k.yukle)
  const yarim = kaldiginYer(oturumlar, ders)
  const yarimKonu = yarim ? bankaKonusuBul(yarim.konu) : undefined

  return (
    <main className="sayfa-girisi mx-auto max-w-md px-4 pb-28 tablet:max-w-none tablet:px-0 tablet:pb-6">
      <BaslikSatiri baslik="Soru Bankası" />
      {/* Tablette geniş sayfada iki sütun: solda ders, kaldığın yer ve kutular
          (yapışık), sağda konular. Dar dikey tablette tek sütun. Telefonda bu
          iki kutu sınıfsız blok, görünüm aynı. */}
      <div className="tablet:@container">
      <div className="tablet:@min-[46rem]:grid tablet:@min-[46rem]:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] tablet:@min-[46rem]:items-start tablet:@min-[46rem]:gap-x-7">
      {/* Sol sütun, sağdaki "Konular" başlığı (4 + 25.5 px) ile ilk tema
          etiketinin (20 + 17.25 + 8 px) altından başlar: ders kartı ilk konu
          kartıyla aynı hizada. Başlıklar değişirse bu pay da değişir. Kenar
          payı (dolgu değil) yapışınca düşer. */}
      <div className="tablet:@min-[46rem]:sticky tablet:@min-[46rem]:top-[calc(1rem+var(--guvenli-ust))] tablet:@min-[46rem]:mt-[74.75px]">
      <button
        type="button"
        onClick={() => setSecimAcik(true)}
        aria-haspopup="dialog"
        aria-expanded={secimAcik}
        aria-label={`${sinif}. sınıf ${dersAdi(ders)}, değiştir`}
        className="golge-kart flex min-h-16 w-full items-center gap-3 rounded-[18px] border-[1.5px] border-border bg-card px-3 py-2.5 text-left transition active:scale-[0.985]"
      >
        <DersSimgesi ders={ders} boyut={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[16px] font-extrabold tracking-tight">
            <span className="rakam">{sinif}</span>. sınıf <span className="font-bold text-muted-foreground">·</span> {dersAdi(ders)}
          </span>
          {yuzde === null ? (
            <span className="mt-1 block text-[12px] font-bold text-muted-foreground">Sorular hazırlanıyor</span>
          ) : (
            <span className="mt-1.5 flex items-center gap-2">
              <span className="h-1 w-full max-w-[120px] overflow-hidden rounded-full bg-muted" aria-hidden>
                <span className="block h-full rounded-full bg-primary-parlak" style={{ width: `${yuzde}%` }} />
              </span>
              <span className="rakam shrink-0 text-[12px] font-extrabold text-muted-foreground">%{yuzde} tamamlandı</span>
            </span>
          )}
        </span>
        <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-primary-soft text-primary" aria-hidden>
          <ChevronDown size={18} strokeWidth={2.6} className={cn('transition-transform', secimAcik && 'rotate-180')} />
        </span>
      </button>

      {yarim && yarimKonu && (
        <KaldiginYerKarti
          ders={ders}
          konu={yarimKonu}
          test={yarim.test}
          kayit={kayit}
          secimler={yarim.kayit.secimler}
          sira={yarim.kayit.sira}
          sure={yarim.kayit.sureler.reduce((a, b) => a + b, 0) / 1000}
          baskaSinif={!konular.some((k) => k.id === yarim.konu)}
          onAc={() => onKaldiginYer(yarimKonu, yarim.test)}
        />
      )}

      <HizliKutular
        className="tablet:@min-[46rem]:mt-3 tablet:@min-[46rem]:grid-cols-1 tablet:@min-[46rem]:*:min-h-[4.25rem] tablet:@min-[46rem]:*:flex-row tablet:@min-[46rem]:*:items-center tablet:@min-[46rem]:*:justify-start tablet:@min-[46rem]:*:gap-3 tablet:@min-[46rem]:*:px-3"
        kutular={[
          { ad: 'Karışık test', ikon: Shuffle, ton: 'turuncu', var: havuzVar, onAc: onKarisik },
          { ad: 'Yanlışlarım', ikon: RotateCcw, ton: 'kirmizi', var: yanlisVar, onAc: () => onListe('yanlis') },
          { ad: 'Yıldızlılar', tamAd: 'Yıldızlı sorular', ikon: Star, ton: 'sari', var: yildizVar, onAc: () => onListe('yildiz') },
        ]}
      />

      </div>

      <div>
      <h2 className="mx-1 mt-[22px] mb-0 font-display text-[17px] font-black tablet:@min-[46rem]:mt-1">Konular</h2>
      {!veri || konular.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-2 text-center text-[14px] font-bold text-muted-foreground">
          <Rabi poz="kitapli" boyut={88} etiket="kitap okuyor" />
          {sinif}. sınıf {dersAdi(ders)} soruları hazırlanıyor.
        </div>
      ) : (
        veri.temalar.map((tema) => (
          <section key={tema.id}>
            <h3 className="mx-1 mt-5 mb-2 text-[11.5px] font-black tracking-[0.09em] text-muted-foreground uppercase">{tema.ad}</h3>
            <div className="golge-kart overflow-hidden rounded-[18px] border border-secili-kenar bg-card" style={dersStili(ders)}>
              {tema.konular.map((konu) => (
                <KonuSatiri key={konu.id} konu={konu} yuzde={konuYuzdesi(kayit, konu.id, konu.sayi)} onAc={() => onKonu(konu)} />
              ))}
            </div>
          </section>
        ))
      )}
      </div>
      </div>
      </div>

      {secimAcik && (
        <SecimPenceresi ders={ders} sinif={sinif} kayit={kayit} onSec={onSecim} onKapat={() => setSecimAcik(false)} />
      )}
    </main>
  )
}

function KonuSatiri({ konu, yuzde, onAc }: { konu: BankaKonusu; yuzde: number; onAc: () => void }) {
  const hazir = konu.sayi > 0 && !!konu.yukle
  return (
    <button
      type="button"
      disabled={!hazir}
      onClick={onAc}
      className="flex min-h-[68px] w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left transition last:border-b-0 active:bg-muted disabled:opacity-45"
    >
      <span className="relative size-11 shrink-0">
        <Halka deger={hazir ? yuzde : 0} hedef={100} boyut={44} kalinlik={4} renk="var(--d-ok)" />
        <span className="rakam absolute inset-0 grid place-items-center text-[10.5px] font-black tracking-tight text-[color:var(--d-koyu)]">
          {hazir ? `%${yuzde}` : '—'}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px] leading-tight font-extrabold">{konu.ad}</b>
        {hazir ? (
          <span className="mt-1.5 flex items-center gap-2">
            <span className="h-1 max-w-[150px] flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <i className="block h-full rounded-full bg-[color:var(--d-ok)]" style={{ width: `${yuzde}%` }} />
            </span>
            <small className="rakam shrink-0 text-[12px] font-extrabold text-muted-foreground">{testSayisi(konu.sayi)} test</small>
          </span>
        ) : (
          <small className="mt-0.5 block text-[12.5px] font-bold text-muted-foreground">Sorular hazırlanıyor</small>
        )}
      </span>
      {hazir && <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />}
    </button>
  )
}

function KaldiginYerKarti({
  ders,
  konu,
  test,
  kayit,
  secimler,
  sira,
  sure,
  baskaSinif,
  onAc,
}: {
  ders: BankaDersi
  konu: BankaKonusu
  test: number
  kayit: SoruBankasiKaydi
  secimler: Record<number, number>
  sira: number
  sure: number
  baskaSinif: boolean
  onAc: () => void
}) {
  const adet = testSoruSayisi(konu.sayi, test)
  const sinif = konu.id.match(/\d+/)?.[0]
  return (
    <button
      type="button"
      onClick={onAc}
      style={dersStili(ders)}
      className="golge-kart relative mt-2.5 flex w-full items-center gap-3 overflow-hidden rounded-[18px] border border-secili-kenar bg-card py-2.5 pr-2.5 pl-[15px] text-left transition active:scale-[0.985]"
    >
      <span aria-hidden className="absolute inset-y-0 left-0 w-[5px] bg-[color:var(--d-dolgu)]" />
      <span className="min-w-0 flex-1">
        <UstEtiket>Kaldığın yer</UstEtiket>
        <b className="mt-0.5 block truncate text-[15px] leading-tight font-black">{konu.ad}</b>
        <small className="rakam mt-px block text-[12.5px] font-bold text-muted-foreground">
          Test {test + 1} · {sira + 1}. soru · {sureMetni(sure)}
          {baskaSinif && sinif ? ` · ${sinif}. sınıf` : ''}
        </small>
        <span className="mt-[7px] flex gap-[3px]" aria-label={`${Object.keys(secimler).length} / ${adet} cevaplı`}>
          {Array.from({ length: adet }, (_, i) => {
            // Kalıcı kayıt hangi şıkkın seçildiğini değil d/y'yi tutar: şerit oradan boyanır.
            const durum = secimler[i] !== undefined ? durumAl(kayit, konu.id, test * TEST_BOYUTU + i) : '-'
            return (
              <i
                key={i}
                className={cn(
                  'h-1 flex-1 rounded-sm',
                  durum === 'd' ? 'bg-success-dolu' : durum === 'y' ? 'bg-danger-dolu' : i === sira ? 'bg-muted-foreground/50' : 'bg-muted',
                )}
              />
            )
          })}
        </span>
      </span>
      <span className="grid size-[46px] shrink-0 place-items-center rounded-full bg-primary-parlak text-white" aria-hidden>
        <Play size={20} className="ml-0.5 fill-current" />
      </span>
    </button>
  )
}

/**
 * Alttan açılan ders/sınıf seçimi (Harita'nın seçim penceresiyle aynı dil).
 * Sınıfa basmak yalnız listeyi değiştirir; seçim derse basınca biter, seçilen
 * ders kısa bir an vurgulu görünüp pencere kapanır.
 */
function SecimPenceresi({
  ders,
  sinif,
  kayit,
  onSec,
  onKapat,
}: {
  ders: BankaDersi
  sinif: BankaSinifNo
  kayit: SoruBankasiKaydi
  onSec: (ders: BankaDersi, sinif: BankaSinifNo) => void
  onKapat: () => void
}) {
  const [bakilan, setBakilan] = useState<BankaSinifNo>(sinif)
  const [secilen, setSecilen] = useState<{ ders: BankaDersi; sinif: BankaSinifNo } | null>(null)
  const zamanlayici = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(zamanlayici.current), [])
  const dersler = sinifDersleri(bakilan)
  const bilgi =
    bakilan !== sinif && sinifKonulari(ders, bakilan).length === 0 ? `${dersAdi(ders)} ${bakilan}. sınıfta yok, başka bir ders seç.` : ''

  return (
    <AltSayfa etiket="Sınıf ve ders seç" onKapat={onKapat} className={secilen ? '[&_button]:pointer-events-none' : undefined}>
      {(kapat) => (
        <>
          <h2 className="mt-1 px-0.5 font-display text-[17px] font-extrabold tracking-tight">Ne çalışacaksın?</h2>
          <p className="mt-3 mb-2 px-1 text-[10.5px] font-black tracking-[0.14em] text-muted-foreground">SINIF</p>
          <div role="group" aria-label="Sınıf" className="grid grid-cols-3 gap-1 rounded-[18px] bg-muted p-1">
            {SINIFLAR.map((s) => {
              const secili = s === bakilan
              const ortalama = sinifOrtalamasi(kayit, s)
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setBakilan(s)}
                  aria-pressed={secili}
                  aria-label={`${s}. sınıf, yüzde ${ortalama}`}
                  className={cn(
                    'flex min-h-[52px] flex-col items-center justify-center rounded-[14px] transition',
                    secili ? 'bg-primary-parlak text-white' : 'text-foreground active:bg-card/60',
                  )}
                >
                  <span className="rakam font-display text-[16px] leading-tight font-extrabold">{s}.</span>
                  <span className={cn('rakam mt-0.5 text-[11px] leading-[15px] font-bold', secili ? 'text-white/90' : 'text-muted-foreground')}>
                    %{ortalama}
                  </span>
                </button>
              )
            })}
          </div>
          {bilgi && (
            <p role="status" className="mt-2 px-1 text-[12.5px] font-bold text-muted-foreground">
              {bilgi}
            </p>
          )}
          <p className="mt-4 mb-2 px-1 text-[10.5px] font-black tracking-[0.14em] text-muted-foreground">
            <span className="rakam">{bakilan}</span>. SINIF DERSLERİ
          </p>
          <ul className="grid gap-1.5 rounded-[18px] bg-muted p-1.5">
            {dersler.map((d) => {
              const gecerli = secilen ?? { ders, sinif }
              const secili = bakilan === gecerli.sinif && d.id === gecerli.ders
              const yuzde = toplamYuzde(kayit, sinifKonulari(d.id, bakilan)) ?? 0
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (secilen) return
                      const yeni = { ders: d.id, sinif: bakilan }
                      setSecilen(yeni)
                      zamanlayici.current = window.setTimeout(() => kapat(() => onSec(yeni.ders, yeni.sinif)), VURGU_SURESI)
                    }}
                    aria-pressed={secili}
                    aria-label={`${d.ad}, yüzde ${yuzde}`}
                    className={cn(
                      'flex min-h-14 w-full items-center gap-3 rounded-[13px] border-[1.5px] px-2.5 py-2 text-left transition',
                      secili
                        ? 'border-primary-parlak bg-primary-soft'
                        : 'border-transparent bg-card shadow-[0_1px_3px_rgba(90,60,35,0.06)] active:brightness-[0.98]',
                    )}
                  >
                    <DersSimgesi ders={d.id} boyut={30} />
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-[15px] font-extrabold', secili && 'text-primary')}>{d.ad}</span>
                      <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <span className="block h-full rounded-full" style={{ width: `${yuzde}%`, background: haritaTemasi(programDersi(d.id)).murekkep }} />
                      </span>
                    </span>
                    <span className={cn('rakam w-9 shrink-0 text-right text-[12.5px] font-extrabold', secili ? 'text-primary' : 'text-muted-foreground')}>
                      %{yuzde}
                    </span>
                    <Check size={20} strokeWidth={2.6} aria-hidden className={cn('shrink-0 text-primary', !secili && 'invisible')} />
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </AltSayfa>
  )
}
