'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronRight, ChevronUp, Search, X } from 'lucide-react'
import type { Hedef, PuanTuru } from '@/lib/types'
import { siraYaz } from '@/lib/siralama'
import {
  bolumBul,
  bolumEki,
  bolumKoku,
  bolumKokuAra,
  bolumuAcanlar,
  hedefSayilariGecerli,
  programAra,
  programlariTopla,
  puanMetni,
  sayiOku,
  tahminEt,
  universiteAra,
  universiteBul,
  universiteProgramlari,
  type Program,
  type ProgramKumesi,
  type Universite,
} from '@/lib/hedef-katalog'
import { cokCalismaSiniri, yakinlik, type NetDurumu, type Yakinlik } from '@/lib/hedef-net'
import { useGeriKatmani } from '@/lib/geri'
import { cn } from '@/lib/utils'
import { Anahtar, Buton } from '@/components/ui'
import { HedefKontrolu } from '@/components/hedef-secici'
import { BilgiDugmesi } from '@/components/hedef/bilgi'
import { Katla, KatlaVeKaldir, useSayfaKaydir } from '@/components/hedef/katla'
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


/**
 * Hedef seçme: tek arama kutusu, sonra üniversiteler öğrencinin sırasına göre
 * üç grupta ve "+68.802 sıra" diye (kullanıcı seçti, 2026-12-16). Denemesi
 * olmayanda karşılaştıracak sıra yok; gruplar yerine başarı sırasına göre düz
 * liste (kullanıcı istedi).
 *
 * Satırda yalnız üniversitenin adı var; şehir ve program türü dokununca açılıyor
 * (kullanıcı istedi). Açılan satır tek başına kalıyor, diğerleri katlanıyor.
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

  const { enUste, geriDon, unut } = useSayfaKaydir()

  const ac = (id: string) => {
    setSecili(id)
    enUste()
  }
  const kapat = () => {
    setSecili(null)
    geriDon()
  }
  useGeriKatmani(secili !== null, kapat)

  /** Liste değişiyor: açık satır da, dönülecek kaydırma yeri de artık geçersiz. */
  const listeyiSifirla = () => {
    setSecili(null)
    setDuzSinir(DUZ_SATIR)
    unut()
  }

  const sec = (yeni: Secenek | null) => {
    setSecenek(yeni)
    setSorgu('')
    setAcikGruplar([])
    listeyiSifirla()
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

  const satirlar = (grup: string, kumeler: ProgramKumesi[]) =>
    kumeler.map((kume) => {
      const id = `${grup}|${kume.id}`
      return (
        <Katla key={id} etiket="li" acik={secili === null || secili === id}>
          <ProgramSatiri
            programlar={kume.programlar}
            // Öğrencinin sırası yalnız kendi puan türünde karşılaştırılabiliyor.
            siram={grup === 'duz' ? null : siram}
            universiteSecili={secenek?.tur === 'universite'}
            turYaz={suzgec === null}
            acik={secili === id}
            onAc={() => ac(id)}
            onKapat={kapat}
            onSec={onSec}
          />
        </Katla>
      )
    })

  const grupGorunur = (grup: string) => secili === null || secili.startsWith(`${grup}|`)
  const birim = secenek?.tur === 'universite' ? 'bölüm' : 'üniversite'
  const topla = (liste: Program[]) => programlariTopla(liste, secenek?.tur ?? 'bolum')
  const duzKumeler = topla(duz)

  const ipucu =
    secenek === null
      ? 'Bölüm ya da üniversite ara'
      : secenek.tur === 'bolum'
        ? 'Üniversite…'
        : 'Bölüm…'
  const secenekAdi =
    secenek === null ? '' : secenek.tur === 'bolum' ? secenek.ad : secenek.universite.ad
  const aramaBos = sorgu.trim() === ''
  const sonucYok =
    secenek === null
      ? !aramaBos && bolumler.length + universiteler.length === 0
      : programlar.length === 0
  const karsilastirma = alanim.length > 0 && siram !== null

  return (
    // Katlanırken tarayıcı kaydırmayı kendi kafasına göre düzeltmesin; kaydırma bizde.
    <div className="[overflow-anchor:none]">
      <section className="golge-kart rounded-[20px] bg-card p-4 text-card-foreground">
        {/* Seçilen ad kutunun içinde değil üstünde: uzun ad aramayı ikinci satıra itiyordu. */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="min-w-0 text-[16.5px] leading-tight font-extrabold">
            {secenek === null ? 'Hangi bölümü istiyorsun?' : secenekAdi}
          </h2>
          {secenek && (
            <button
              type="button"
              onClick={() => sec(null)}
              aria-label={`${secenekAdi}, seçimi kaldır`}
              className="relative -my-1 grid size-8 shrink-0 place-items-center rounded-full bg-muted transition after:absolute after:-inset-1.5 active:opacity-70"
            >
              <X size={16} strokeWidth={2.6} aria-hidden />
            </button>
          )}
        </div>
        <div className="flex min-h-[50px] items-center gap-2 rounded-2xl border border-input bg-background px-3 py-1.5 focus-within:border-ring">
          <Search size={18} aria-hidden className="shrink-0 text-muted-foreground" />
          <input
            value={sorgu}
            onChange={(e) => {
              setSorgu(e.target.value)
              listeyiSifirla()
            }}
            aria-label={ipucu}
            placeholder={ipucu}
            autoComplete="off"
            enterKeyHint="search"
            className="h-9 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
          />
        </div>
        {sonucYok && (
          <p className="mt-3 text-[13.5px] font-semibold text-muted-foreground">
            {secenek === null
              ? 'Bu adla bölüm ya da üniversite bulamadım.'
              : aramaBos
                ? 'Alanına uyan bir bölüm yok.'
                : 'Bu aramaya uyan bir yer bulamadım.'}
          </p>
        )}
        {karsilastirma && (
          <div className="mt-3 flex items-center justify-between text-[13.5px] font-semibold text-muted-foreground">
            <p>
              Tahminî sıran <strong className="rakam text-foreground">~{siraYaz(siram)}</strong>
            </p>
            <BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-1.5" />
          </div>
        )}
      </section>

      {bolumler.length > 0 && (
        <Grup baslik="Bölümler">
          {bolumler.map((ad) => (
            <AramaSatiri key={ad} onSec={() => sec({ tur: 'bolum', ad })}>
              {ad}
            </AramaSatiri>
          ))}
        </Grup>
      )}
      {universiteler.length > 0 && (
        <Grup baslik="Üniversiteler">
          {universiteler.map((u) => (
            <AramaSatiri key={u.id} onSec={() => sec({ tur: 'universite', universite: u })}>
              {u.ad}
            </AramaSatiri>
          ))}
        </Grup>
      )}

      {siram !== null &&
        GRUPLAR.map(({ id, baslik }) => {
          const kumeler = topla(
            alanim.filter((p) => yakinlik(p.bolum.basariSirasi, siram, sinir) === id),
          )
          if (kumeler.length === 0) return null
          // Arama zaten daraltıyor; aranan satır "Hepsini göster"in ardında kalmasın.
          const hepsiAcik =
            !aramaBos || acikGruplar.includes(id) || kumeler.length <= GRUP_SATIRI + 1
          return (
            <Katla key={id} acik={grupGorunur(id)}>
              <Grup baslik={baslik} sag={`${kumeler.length} ${birim}`}>
                {satirlar(id, hepsiAcik ? kumeler : kumeler.slice(0, GRUP_SATIRI))}
                {!hepsiAcik && (
                  <Katla etiket="li" acik={secili === null}>
                    <DahaDugmesi onClick={() => setAcikGruplar((o) => [...o, id])}>
                      Hepsini göster
                    </DahaDugmesi>
                  </Katla>
                )}
              </Grup>
            </Katla>
          )
        })}

      {duzKumeler.length > 0 && (
        <Katla acik={grupGorunur('duz')}>
          <Grup
            baslik={
              karsilastirma
                ? 'Alanın dışında'
                : secenek?.tur === 'universite'
                  ? 'Bölümünü seç'
                  : 'Üniversiteni seç'
            }
            sag={<BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-1.5" />}
          >
            {satirlar('duz', duzKumeler.slice(0, duzSinir))}
            {duzKumeler.length > duzSinir && (
              <Katla etiket="li" acik={secili === null}>
                <DahaDugmesi onClick={() => setDuzSinir((n) => n + DUZ_SATIR)}>
                  Daha fazla göster
                </DahaDugmesi>
              </Katla>
            )}
          </Grup>
        </Katla>
      )}

      <Katla acik={secili === null}>
        <div className="pt-3">
          <div className="golge-kart divide-y divide-border overflow-hidden rounded-[20px] bg-card text-card-foreground">
            {/* Anahtar yalnız süzgeç varken: alanını seçmemiş öğrenciye liste zaten açık. */}
            {alan !== null && (
              <button
                type="button"
                role="switch"
                aria-checked={alanDisi}
                onClick={() => {
                  setAlanDisi((a) => !a)
                  listeyiSifirla()
                }}
                className="flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left text-[14.5px] font-bold transition active:bg-muted"
              >
                <span className="min-w-0 flex-1">Alanım dışındakileri de göster</span>
                <Anahtar acik={alanDisi} />
              </button>
            )}
            <button
              type="button"
              onClick={onElle}
              className="flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left text-[14.5px] font-bold transition active:bg-muted"
            >
              <span className="min-w-0 flex-1">Bölümüm listede yok, kendim yazayım</span>
              <ChevronRight size={16} aria-hidden className="shrink-0 text-muted-foreground/70" />
            </button>
          </div>
        </div>
      </Katla>
    </div>
  )
}

/** Üst boşluk kartın içinde: katlanınca o da kapansın, yerinde aralık kalmasın. */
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
    <div className="pt-3">
      <section className="golge-kart overflow-hidden rounded-[20px] bg-card text-card-foreground">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2.5">
          <h2 className="text-[16.5px] leading-tight font-extrabold">{baslik}</h2>
          {sag && (
            <div className="rakam shrink-0 text-[12.5px] font-semibold text-muted-foreground">
              {sag}
            </div>
          )}
        </div>
        <ul>{children}</ul>
      </section>
    </div>
  )
}

function AramaSatiri({ onSec, children }: { onSec: () => void; children: React.ReactNode }) {
  return (
    <li className="border-t border-border">
      <button
        type="button"
        onClick={onSec}
        className="flex min-h-12 w-full items-center gap-2 px-4 py-2.5 text-left transition active:bg-muted"
      >
        <span className="min-w-0 flex-1 text-[14.5px] leading-tight font-extrabold">
          {children}
        </span>
        <ChevronRight size={16} aria-hidden className="shrink-0 text-muted-foreground/70" />
      </button>
    </li>
  )
}

function DahaDugmesi({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 w-full border-t border-border text-[13.5px] font-extrabold text-ikincil transition active:bg-muted"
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
  programlar,
  siram,
  universiteSecili,
  turYaz,
  acik,
  onAc,
  onKapat,
  onSec,
}: {
  /** Aynı üniversitenin (ya da bölümün) bu gruba düşen türleri; en az bir tane. */
  programlar: Program[]
  /** Öğrencinin sırası; karşılaştırılamıyorsa `null`, o zaman programın sırası yazar. */
  siram: number | null
  universiteSecili: boolean
  turYaz: boolean
  acik: boolean
  onAc: () => void
  onKapat: () => void
  onSec: (hedef: Hedef) => void
}) {
  const [secim, setSecim] = useState(0)
  const program = programlar[secim] ?? programlar[0]
  const { universite, bolum } = program
  const fark = siram === null ? null : siram - bolum.basariSirasi

  return (
    <div className="border-t border-border">
      <button
        type="button"
        onClick={acik ? onKapat : onAc}
        aria-expanded={acik}
        className="flex min-h-13 w-full items-center gap-2.5 px-4 py-2.5 text-left transition active:bg-muted"
      >
        <span className="min-w-0 flex-1 text-[14.5px] leading-tight font-extrabold">
          {universiteSecili ? bolumKoku(bolum.ad) : universite.ad}
        </span>
        <span
          className={cn(
            'rakam shrink-0 text-[14.5px] font-extrabold',
            fark !== null && (fark <= 0 ? 'text-success' : 'text-primary'),
          )}
        >
          {fark === null
            ? siraYaz(bolum.basariSirasi)
            : fark <= 0
              ? 'Sıran yetiyor'
              : `+${siraYaz(fark)} sıra`}
        </span>
      </button>
      <KatlaVeKaldir acik={acik}>
        <div className="space-y-3 px-4 pb-4">
          {programlar.length > 1 ? (
            <div role="radiogroup" aria-label="Program türü" className="space-y-2">
              {programlar.map((p, i) => (
                <button
                  key={`${p.bolum.ad}|${p.bolum.puanTuru}`}
                  type="button"
                  role="radio"
                  aria-checked={i === secim}
                  onClick={() => setSecim(i)}
                  className={cn(
                    'flex min-h-11 w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left text-[13.5px] font-bold transition active:opacity-70',
                    i === secim ? 'border-primary bg-primary-soft' : 'border-border',
                  )}
                >
                  <span className="min-w-0 flex-1">{programTuru(p, turYaz)}</span>
                  <span className="rakam shrink-0">{siraYaz(p.bolum.basariSirasi)}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[13.5px] font-semibold text-muted-foreground">
              {[universite.sehir, programTuru(program, turYaz, '')].filter(Boolean).join(', ')}
            </p>
          )}
          <ProgramKontrolu
            key={`${bolum.ad}|${bolum.puanTuru}`}
            program={program}
            onSec={onSec}
            onKapat={onKapat}
          />
        </div>
      </KatlaVeKaldir>
    </div>
  )
}

/** "İngilizce, Burslu"; ekin olmadığı düz programa `eksizse` yazılıyor. */
function programTuru({ bolum }: Program, turYaz: boolean, eksizse = 'Normal'): string {
  return [bolumEki(bolum.ad) || eksizse, turYaz ? PUAN_TURU_ADI[bolum.puanTuru] : '']
    .filter(Boolean)
    .join(', ')
}

function ProgramKontrolu({
  program,
  onSec,
  onKapat,
}: {
  program: Program
  onSec: (hedef: Hedef) => void
  onKapat: () => void
}) {
  const { universite, bolum } = program
  // Kutular satır her açıldığında katalogdan doluyor; yarım düzeltme taşınmıyor.
  const [tabanPuan, setTabanPuan] = useState(() => puanMetni(tahminEt(universite, bolum).tabanPuan))
  const [basariSirasi, setBasariSirasi] = useState(() => bolum.basariSirasi.toString())

  return (
    <>
      <HedefKontrolu
        idOneki="hedef-kontrol"
        tabanPuan={tabanPuan}
        basariSirasi={basariSirasi}
        onTabanPuan={setTabanPuan}
        onBasariSirasi={setBasariSirasi}
      />
      <div className="flex gap-2">
        <Buton
          className="flex-1"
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
        <Buton bicim="ikincil" boy="simge" onClick={onKapat} aria-label="Kapat, listeye dön">
          <ChevronUp size={20} strokeWidth={2.4} aria-hidden />
        </Buton>
      </div>
    </>
  )
}
