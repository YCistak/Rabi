'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, Search, X } from 'lucide-react'
import type { Hedef, PuanTuru } from '@/lib/types'
import { siraYaz } from '@/lib/siralama'
import {
  KATALOG_VERI_YILI,
  bolumBul,
  bolumEki,
  bolumKoku,
  bolumKokuAra,
  bolumuAcanlar,
  hedefSayilariGecerli,
  programAra,
  puanMetni,
  sayiOku,
  tahminEt,
  turAdi,
  universiteAra,
  universiteBul,
  universiteProgramlari,
  type Program,
  type Universite,
} from '@/lib/hedef-katalog'
import { cokCalismaSiniri, yakinlik, type NetDurumu, type Yakinlik } from '@/lib/hedef-net'
import { Buton } from '@/components/ui'
import { HedefKontrolu } from '@/components/hedef-secici'
import { BilgiDugmesi } from '@/components/hedef/bilgi'
import { PUAN_TURU_ADI } from '@/components/hedef/kart'

/** Grup kapalıyken kaç satır görünüyor; düz listede kaçar kaçar açılıyor. */
const GRUP_SATIRI = 3
const DUZ_SATIR = 20
/** Bölüm ve üniversite sonuçları alt alta; ikincisi ekranın çok altında kalmasın. */
const ARAMA_SATIRI = 8

const GRUPLAR: { id: Yakinlik; baslik: string }[] = [
  { id: 'cok-calis', baslik: 'Çok çalışman gerek' },
  { id: 'calis', baslik: 'Çalışman gerek' },
  { id: 'yetiyor', baslik: 'Şu an gidebilirsin' },
]

/** Listenin neye göre kurulduğu: bir bölümü açan üniversiteler ya da tersi. */
type Secenek = { tur: 'bolum'; ad: string } | { tur: 'universite'; universite: Universite }

const anahtar = (p: Program) => `${p.universite.id}|${p.bolum.ad}|${p.bolum.puanTuru}`

/**
 * Hedef seçme: tek arama kutusu, sonra üniversiteler öğrencinin sırasına göre
 * üç grupta ve "+68.802 sıra" diye (kullanıcı seçti, 2026-12-16). Denemesi
 * olmayanda karşılaştıracak sıra yok; gruplar yerine başarı sırasına göre düz
 * liste (kullanıcı istedi).
 */
export function HedefSecimi({
  hedef,
  alan,
  siram,
  durum,
  onSec,
  onElle,
  onBilgi,
}: {
  hedef: Hedef | null
  alan: PuanTuru | null
  siram: number | null
  durum: NetDurumu | null
  onSec: (hedef: Hedef) => void
  onElle: () => void
  onBilgi: () => void
}) {
  // Hedefini değiştiren çoğunlukla aynı bölümün başka üniversitesine bakıyor.
  const [secenek, setSecenek] = useState<Secenek | null>(() => {
    const kayitli = hedef && bolumBul(universiteBul(hedef.universite), hedef.bolum)
    return kayitli ? { tur: 'bolum', ad: bolumKoku(kayitli.ad) } : null
  })
  const [sorgu, setSorgu] = useState('')
  /*
    Liste öğrencinin alanına göre süzülüyor: giremeyeceği bölümü hedef
    kaydedince "ne kadar kaldı" ölçtüğü şeyi kaybediyor. Anahtar da şart;
    alan değiştirmeyi düşünen öğrenci aradığını hiç bulamazdı.
  */
  const [alanDisi, setAlanDisi] = useState(false)
  const suzgec = alanDisi ? null : alan
  const [acikGruplar, setAcikGruplar] = useState<readonly string[]>([])
  const [duzSinir, setDuzSinir] = useState(DUZ_SATIR)
  const [secili, setSecili] = useState<string | null>(null)

  const sec = (yeni: Secenek | null) => {
    setSecenek(yeni)
    setSorgu('')
    setAcikGruplar([])
    setDuzSinir(DUZ_SATIR)
    setSecili(null)
  }

  const bolumler = useMemo(
    () => (secenek === null ? bolumKokuAra(sorgu, suzgec).slice(0, ARAMA_SATIRI) : []),
    [secenek, sorgu, suzgec],
  )
  const universiteler = useMemo(
    () => (secenek === null ? universiteAra(sorgu, suzgec).slice(0, ARAMA_SATIRI) : []),
    [secenek, sorgu, suzgec],
  )
  const hepsi = useMemo(() => {
    if (secenek === null) return []
    return secenek.tur === 'bolum'
      ? bolumuAcanlar(secenek.ad, suzgec)
      : universiteProgramlari(secenek.universite, suzgec)
  }, [secenek, suzgec])
  const programlar = useMemo(() => programAra(hepsi, sorgu), [hepsi, sorgu])

  const sinir = useMemo(() => (durum ? cokCalismaSiniri(durum) : 0), [durum])
  const siraVar = durum !== null && siram !== null && alan !== null
  const alanim = siraVar ? programlar.filter((p) => p.bolum.puanTuru === alan) : []
  // Öğrencinin sırası yalnız kendi puan türünde; alan dışı programla karşılaştırılmıyor.
  const duz = siraVar ? programlar.filter((p) => p.bolum.puanTuru !== alan) : programlar

  const satir = (p: Program) => {
    const id = anahtar(p)
    return (
      <ProgramSatiri
        key={id}
        program={p}
        fark={siraVar && p.bolum.puanTuru === alan ? siram - p.bolum.basariSirasi : null}
        universiteSecili={secenek?.tur === 'universite'}
        turYaz={suzgec === null}
        acik={secili === id}
        onAc={() => setSecili((o) => (o === id ? null : id))}
        onSec={onSec}
      />
    )
  }

  const ipucu =
    secenek === null ? 'Bölüm ya da üniversite ara' : secenek.tur === 'bolum' ? 'Şehir…' : 'Bölüm…'
  const secenekAdi =
    secenek === null ? '' : secenek.tur === 'bolum' ? secenek.ad : secenek.universite.ad

  return (
    <div className="space-y-3">
      <div className="flex min-h-[50px] flex-wrap items-center gap-2 rounded-2xl border border-input bg-card px-3 py-1.5 focus-within:border-ring">
        <Search size={18} aria-hidden className="shrink-0 text-muted-foreground" />
        {secenek && (
          <button
            type="button"
            onClick={() => sec(null)}
            aria-label={`${secenekAdi}, seçimi kaldır`}
            className="flex min-h-9 max-w-[calc(100%-2rem)] items-center gap-1.5 rounded-[10px] bg-muted py-1 pr-2 pl-2.5 text-left text-sm leading-tight font-extrabold transition active:opacity-70"
          >
            {secenekAdi}
            <X size={15} strokeWidth={2.6} aria-hidden className="shrink-0" />
          </button>
        )}
        <input
          value={sorgu}
          onChange={(e) => {
            setSorgu(e.target.value)
            setDuzSinir(DUZ_SATIR)
          }}
          aria-label={secenek?.tur === 'bolum' ? 'Şehir ya da üniversite ara' : ipucu}
          placeholder={ipucu}
          autoComplete="off"
          enterKeyHint="search"
          className="h-9 min-w-16 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
      </div>

      {secenek === null ? (
        bolumler.length + universiteler.length === 0 ? (
          <Bos>
            {sorgu.trim() === ''
              ? 'Hangi bölümü istiyorsun? Yazmaya başla.'
              : 'Bu adla bölüm ya da üniversite bulamadım.'}
          </Bos>
        ) : (
          <>
            {bolumler.length > 0 && (
              <Grup baslik="Bölümler">
                {bolumler.map((ad) => (
                  <AramaSatiri key={ad} baslik={ad} onSec={() => sec({ tur: 'bolum', ad })} />
                ))}
              </Grup>
            )}
            {universiteler.length > 0 && (
              <Grup baslik="Üniversiteler">
                {universiteler.map((u) => (
                  <AramaSatiri
                    key={u.id}
                    baslik={u.ad}
                    alt={[u.sehir, turAdi(u)].filter(Boolean).join(', ')}
                    onSec={() => sec({ tur: 'universite', universite: u })}
                  />
                ))}
              </Grup>
            )}
          </>
        )
      ) : programlar.length === 0 ? (
        <Bos>
          {sorgu.trim() === '' ? 'Alanına uyan bir bölüm yok.' : 'Bu aramaya uyan bir yer bulamadım.'}
        </Bos>
      ) : (
        <>
          {alanim.length > 0 && siram !== null && (
            <div className="flex items-center justify-between pl-1 text-[13.5px] font-semibold text-muted-foreground">
              <p>
                Tahminî sıran <strong className="rakam text-foreground">~{siraYaz(siram)}</strong>
              </p>
              <BilgiDugmesi onClick={onBilgi} className="-my-1.5" />
            </div>
          )}
          {siram !== null &&
            GRUPLAR.map(({ id, baslik }) => {
              const liste = alanim.filter(
                (p) => yakinlik(p.bolum.basariSirasi, siram, sinir) === id,
              )
              if (liste.length === 0) return null
              // Arama zaten daraltıyor; aranan satır "Hepsini göster"in ardında kalmasın.
              const acik =
                sorgu.trim() !== '' || acikGruplar.includes(id) || liste.length <= GRUP_SATIRI + 1
              return (
                <Grup key={id} baslik={baslik} sag={adetYaz(liste, secenek)}>
                  {(acik ? liste : liste.slice(0, GRUP_SATIRI)).map(satir)}
                  {!acik && (
                    <DahaSatiri onClick={() => setAcikGruplar((o) => [...o, id])}>
                      Hepsini göster
                    </DahaSatiri>
                  )}
                </Grup>
              )
            })}
          {duz.length > 0 && (
            <Grup
              baslik={
                alanim.length > 0
                  ? 'Alanın dışında'
                  : secenek.tur === 'bolum'
                    ? 'Üniversiteni seç'
                    : 'Bölümünü seç'
              }
              sag={
                <span className="flex items-center gap-1">
                  {KATALOG_VERI_YILI} başarı sırası
                  <BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-2" />
                </span>
              }
            >
              {duz.slice(0, duzSinir).map(satir)}
              {duz.length > duzSinir && (
                <DahaSatiri onClick={() => setDuzSinir((n) => n + DUZ_SATIR)}>
                  Daha fazla göster
                </DahaSatiri>
              )}
            </Grup>
          )}
        </>
      )}

      <div>
        {/* Anahtar yalnız süzgeç varken: alanını seçmemiş öğrenciye liste zaten açık. */}
        {alan !== null && (
          <AltDugme onClick={() => setAlanDisi((a) => !a)}>
            {alanDisi ? 'Yalnızca alanımdakileri göster' : 'Alanım dışındakileri de göster'}
          </AltDugme>
        )}
        <AltDugme onClick={onElle}>Bölümüm listede yok, kendim yazayım</AltDugme>
      </div>
    </div>
  )
}

/** "12 üniversite": aynı üniversitenin İngilizce programı ikinci kez sayılmıyor. */
function adetYaz(liste: Program[], secenek: Secenek): string {
  return secenek.tur === 'bolum'
    ? `${new Set(liste.map((p) => p.universite.id)).size} üniversite`
    : `${liste.length} bölüm`
}

function Bos({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-4 py-8 text-center text-sm font-semibold text-muted-foreground">{children}</p>
  )
}

function Grup({
  baslik,
  sag,
  children,
}: {
  baslik: string
  sag?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="golge-kart overflow-hidden rounded-[20px] bg-card text-card-foreground">
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2.5">
        <h2 className="text-[16.5px] leading-tight font-extrabold">{baslik}</h2>
        {sag && (
          <div className="rakam shrink-0 text-[12.5px] font-semibold text-muted-foreground">
            {sag}
          </div>
        )}
      </div>
      <ul className="divide-y divide-border border-t border-border">{children}</ul>
    </section>
  )
}

function AramaSatiri({ baslik, alt, onSec }: { baslik: string; alt?: string; onSec: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onSec}
        className="flex min-h-12 w-full items-center gap-2 px-4 py-2.5 text-left transition active:bg-muted"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] leading-tight font-extrabold">{baslik}</span>
          {alt && (
            <span className="block text-[12.5px] font-semibold text-muted-foreground">{alt}</span>
          )}
        </span>
        <ChevronRight size={16} aria-hidden className="shrink-0 text-muted-foreground/70" />
      </button>
    </li>
  )
}

function DahaSatiri({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="min-h-11 w-full text-[13.5px] font-extrabold text-ikincil transition active:bg-muted"
      >
        {children}
      </button>
    </li>
  )
}

function AltDugme({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block min-h-10 w-full rounded-lg text-center text-[13px] font-bold text-ikincil transition active:opacity-70"
    >
      {children}
    </button>
  )
}

/**
 * Listenin satırı. Dokunmak kaydetmiyor: altında sıra ve puan kutuları açılıyor
 * (kaydetmeden önce elle kontrol, kullanıcı istedi), kaydı "Hedefim yap" yapıyor.
 */
function ProgramSatiri({
  program,
  fark,
  universiteSecili,
  turYaz,
  acik,
  onAc,
  onSec,
}: {
  program: Program
  /** Öğrencinin sırası − programın sırası; karşılaştırılamıyorsa `null`. */
  fark: number | null
  universiteSecili: boolean
  turYaz: boolean
  acik: boolean
  onAc: () => void
  onSec: (hedef: Hedef) => void
}) {
  const { universite, bolum } = program
  const sira = siraYaz(bolum.basariSirasi)
  const alt = [
    universiteSecili ? null : bolumEki(bolum.ad),
    universiteSecili ? null : universite.sehir,
    turYaz ? PUAN_TURU_ADI[bolum.puanTuru] : null,
    // Karşılaştırma yokken sıra sağda büyük yazıyor, ikinci kez yazılmıyor.
    // Bölünmez boşluk: 360 px'te "113." ile "sıra" ayrı satıra düşüyordu.
    fark === null ? null : `${sira}.\u00a0sıra`,
  ].filter(Boolean)

  return (
    <li>
      <button
        type="button"
        onClick={onAc}
        aria-expanded={acik}
        className="flex min-h-14 w-full items-center gap-2.5 px-4 py-2.5 text-left transition active:bg-muted"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] leading-tight font-extrabold">
            {universiteSecili ? bolum.ad : universite.ad}
          </span>
          {alt.length > 0 && (
            <span className="rakam block text-[12.5px] font-semibold text-muted-foreground">
              {alt.join(', ')}
            </span>
          )}
        </span>
        <span
          className={
            fark === null
              ? 'rakam shrink-0 text-[14.5px] font-extrabold'
              : fark <= 0
                ? 'shrink-0 text-[14.5px] font-extrabold text-success'
                : 'rakam shrink-0 text-[14.5px] font-extrabold text-primary'
          }
        >
          {fark === null ? sira : fark <= 0 ? 'Sıran yetiyor' : `+${siraYaz(fark)} sıra`}
        </span>
      </button>
      {acik && <ProgramKontrolu program={program} onSec={onSec} />}
    </li>
  )
}

function ProgramKontrolu({
  program,
  onSec,
}: {
  program: Program
  onSec: (hedef: Hedef) => void
}) {
  const { universite, bolum } = program
  // Kutular satır her açıldığında katalogdan doluyor; yarım düzeltme taşınmıyor.
  const [tabanPuan, setTabanPuan] = useState(() => puanMetni(tahminEt(universite, bolum).tabanPuan))
  const [basariSirasi, setBasariSirasi] = useState(() => bolum.basariSirasi.toString())
  const kutuRef = useRef<HTMLDivElement>(null)
  // Ekranın altındaki satırda kutular alt menünün ardında açılıyordu; dokunuş boşa
  // gitmiş gibi görünüyordu.
  useEffect(() => {
    kutuRef.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <div
      ref={kutuRef}
      className="acilir-giris scroll-mb-[calc(6rem+var(--guvenli-alt))] space-y-3 px-4 pb-4 tablet:scroll-mb-6"
    >
      <HedefKontrolu
        idOneki="hedef-kontrol"
        tabanPuan={tabanPuan}
        basariSirasi={basariSirasi}
        onTabanPuan={setTabanPuan}
        onBasariSirasi={setBasariSirasi}
      />
      <Buton
        className="w-full"
        disabled={!hedefSayilariGecerli(tabanPuan, basariSirasi)}
        onClick={() =>
          onSec({
            universite: universite.ad,
            bolum: bolum.ad,
            puanTuru: bolum.puanTuru,
            tabanPuan: sayiOku(tabanPuan),
            basariSirasi: sayiOku(basariSirasi),
          })
        }
      >
        <Check size={18} aria-hidden />
        Hedefim yap
      </Buton>
    </div>
  )
}
