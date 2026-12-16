'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronRight, ChevronUp, Layers, PenLine, Search, X } from 'lucide-react'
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
  type Universite,
} from '@/lib/hedef-katalog'
import { kapsamYaz, tahminiSira, type NetDurumu } from '@/lib/hedef-net'
import { useGeriKatmani } from '@/lib/geri'
import { cn } from '@/lib/utils'
import { Anahtar, Buton } from '@/components/ui'
import { HedefKontrolu } from '@/components/hedef-secici'
import { BilgiDugmesi } from '@/components/hedef/bilgi'
import { Katla, KatlaVeKaldir, useSayfaKaydir } from '@/components/hedef/katla'
import { PUAN_TURU_ADI } from '@/components/hedef/kart'

/** Liste kaçar kaçar açılıyor; çoğu öğrenci ilk ekrandan seçiyor. */
const DUZ_SATIR = 20
/** Bölüm ve üniversite sonuçları alt alta; ikincisi ekranın çok altında kalmasın. */
const ARAMA_SATIRI = 8

/** Listenin neye göre kurulduğu: bir bölümü açan üniversiteler ya da tersi. */
type Secenek = { tur: 'bolum'; ad: string } | { tur: 'universite'; universite: Universite }


/**
 * Hedef seçme: tek arama kutusu, altında en iyi sıradan en kötüye tek liste. Sağda
 * üniversitenin kaç sırayla aldığı yazar; öğrenciye uzaklığı ve "çok çalışman gerek"
 * grupları vardı, kullanıcı kaldırttı (2026-12-16).
 *
 * Satırda yalnız üniversitenin adı var; şehir ve program türü dokununca açılıyor
 * (kullanıcı istedi). Açılan satır tek başına kalıyor, diğerleri katlanıyor.
 */
export function HedefSecimi({
  hedef,
  alan,
  durum,
  onSec,
  onElle,
  onBilgi,
}: {
  hedef: Hedef | null
  alan: PuanTuru | null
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
  const kumeler = useMemo(
    () => programlariTopla(programAra(hepsi, sorgu), secenek?.tur ?? 'bolum'),
    [hepsi, sorgu, secenek],
  )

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
      : kumeler.length === 0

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
        {secenek === null && (
          <button
            type="button"
            onClick={onElle}
            className="mt-2.5 flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-primary-soft px-3.5 py-2 text-left text-[13.5px] font-extrabold text-primary transition active:opacity-70"
          >
            <PenLine size={18} strokeWidth={2.4} aria-hidden className="shrink-0" />
            <span className="min-w-0 flex-1">Bölümüm listede yok, kendim yazayım</span>
          </button>
        )}
        {/* Alanını seçmemiş öğrenciye liste zaten açık; tek bölümün listesinde de
            süzülecek başka alan yok. */}
        {alan !== null && secenek?.tur !== 'bolum' && (
          <Katla acik={secili === null}>
            <div className="pt-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={alanDisi}
                onClick={() => {
                  setAlanDisi((a) => !a)
                  listeyiSifirla()
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl border-[1.5px] px-3 py-2.5 text-left transition active:opacity-80',
                  alanDisi ? 'border-primary bg-primary-soft' : 'border-input bg-background',
                )}
              >
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-xl transition',
                    alanDisi ? 'bg-primary-derin text-white' : 'bg-muted text-foreground',
                  )}
                >
                  <Layers size={18} strokeWidth={2.4} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-tight font-extrabold">
                    Alanım dışındakileri de göster
                  </span>
                  <span className="mt-0.5 block text-[12.5px] font-semibold text-muted-foreground">
                    {alanDisi ? 'Açık, bütün alanlar' : `Kapalı, yalnız ${PUAN_TURU_ADI[alan]}`}
                  </span>
                </span>
                <Anahtar acik={alanDisi} belirgin />
              </button>
            </div>
          </Katla>
        )}
        {secenek !== null && durum !== null && (
          <p className="mt-3 text-[13.5px] font-semibold text-muted-foreground">
            Tahminî sıran{' '}
            <strong className="rakam text-foreground">~{siraYaz(tahminiSira(durum))}</strong>
            {durum.kapsam !== 'ikisi' && ` (${kapsamYaz(durum.kapsam, durum.tur)})`}
          </p>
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

      {kumeler.length > 0 && (
        <Grup
          baslik={secenek?.tur === 'universite' ? 'Bölümünü seç' : 'Üniversiteni seç'}
          sag={<BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-1.5" />}
        >
          {kumeler.slice(0, duzSinir).map(({ id, programlar }) => (
            <Katla key={id} etiket="li" acik={secili === null || secili === id}>
              <ProgramSatiri
                programlar={programlar}
                universiteSecili={secenek?.tur === 'universite'}
                turYaz={suzgec === null}
                acik={secili === id}
                onAc={() => ac(id)}
                onKapat={kapat}
                onSec={onSec}
              />
            </Katla>
          ))}
          {kumeler.length > duzSinir && (
            <Katla etiket="li" acik={secili === null}>
              <DahaDugmesi onClick={() => setDuzSinir((n) => n + DUZ_SATIR)}>
                Daha fazla göster
              </DahaDugmesi>
            </Katla>
          )}
        </Grup>
      )}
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
  universiteSecili,
  turYaz,
  acik,
  onAc,
  onKapat,
  onSec,
}: {
  /** Aynı üniversitenin (ya da bölümün) türleri, sırası iyi olan önde; en az bir tane. */
  programlar: Program[]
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
        <span className="rakam shrink-0 text-[14.5px] font-extrabold">
          {siraYaz(bolum.basariSirasi)}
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
