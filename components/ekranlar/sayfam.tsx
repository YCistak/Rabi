'use client'

/**
 * Sayfam: alt menünün son sekmesi. Hesap, çalışma takvimi, denemeler,
 * arkadaşlar ve en altta Ayarlar (kullanıcı istedi, 2026-12-10; Ayarlar eskiden sekmeydi).
 *
 * Bulut bayrağı kapalıyken hesap ve arkadaş satırları yok; ad, seri, rozet,
 * takvim, denemeler ve Ayarlar kalır. Bayrak açıkken de Firebase yalnız bu cihazda
 * daha önce giriş yapılmışsa yüklenir: hiç giriş yapmamış öğrenci Sayfam'a
 * bakınca ağa çıkılmaz.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { ChartNoAxesColumn, Check, ChevronRight, Pencil, SlidersHorizontal, Users, type LucideIcon } from 'lucide-react'
import { AltPencere, SeriRozet } from '@/components/ekranlar/arkadaslar'
import { CalismaTakvimi, Denemelerim } from '@/components/calisma-takvimi'
import { Rabi } from '@/components/maskot/rabi'
import { Kart } from '@/components/ui'
import { useArkadas } from '@/lib/bulut/arkadas-kolu'
import type { OzetGirdisi } from '@/lib/bulut/arayuzler/arkadas'
import { haftalikOzetHesapla, ozetleriBirlestir } from '@/lib/bulut/arkadas/ozet-hesap'
import { yerelOzetVerisiniOku } from '@/lib/bulut/arkadas/yerel-veri'
import { useKimlik } from '@/lib/bulut/kimlik-kolu'
import { yerelProfilIpucu } from '@/lib/bulut/yerel-profil'
import { girisIziVar } from '@/lib/bulut/yerel-riza'
import { denemeGidisatlari, denemeGunleri, takvimGunleri } from '@/lib/calisma-takvimi'
import { haftaGunleriniCikar } from '@/lib/hafta-karti'
import type { Deneme, Sablon } from '@/lib/types'
import { cn } from '@/lib/utils'
import { PROFIL_RESIMLERI, profilResmiGecerli, profilResmiYolu, type ProfilResmi } from '@/lib/profil-resmi'

type Girdi = {
  /** Ayarlar'daki ad; hesap yokken kartta bu yazar. */
  ad: string
  /** Seçili profil resmi (`Ayarlar.profilResmi`); `null` = Rabi'nin kafası. */
  profilResmi: string | null
  onProfilResmi: (r: string | null) => void
  bugunIso: string
  denemeler: Deneme[]
  sablonlar: Sablon[]
  onDenemeler: () => void
  onDenemeEkle: () => void
  onAyarlar: () => void
  onHesap: () => void
  onArkadaslar: () => void
  onSiralama: () => void
}

export function SayfamEkrani(p: Girdi) {
  const [girisli] = useState(() => process.env.NEXT_PUBLIC_BULUT_ACIK === '1' && girisIziVar())
  if (girisli) return <HesapliSayfam {...p} />
  return (
    <Govde
      {...p}
      hesap={(cipler) =>
        process.env.NEXT_PUBLIC_BULUT_ACIK === '1' ? (
          <GirisDaveti onClick={p.onHesap} />
        ) : (
          <HesapKarti baslik={p.ad || 'Sayfam'} alt={cipler} />
        )
      }
    />
  )
}

/** Bu cihazda daha önce giriş yapılmış: oturum ve arkadaş verisi okunur. */
function HesapliSayfam(p: Girdi) {
  const kimlik = useKimlik()
  const ark = useArkadas(kimlik)
  const uid = kimlik.kullanici?.uid ?? null
  // Oturum okunurken son bilinen ad: kart "Giriş yap"tan ada zıplamasın.
  const [ipucu] = useState(() => yerelProfilIpucu.sonAd())
  const ad = ark.profil?.kullaniciAdi ?? (uid ? yerelProfilIpucu.ad(uid) : kimlik.hazir ? null : ipucu)
  const cevrimici = kimlik.hazir ? kimlik.cevrimiciKullanilabilir && ad !== null : ipucu !== null
  const benim = ark.siralama.find((s) => s.ben)

  return (
    <Govde
      {...p}
      buluttaki={uid ? ark.ozetler.get(uid) : undefined}
      hesap={(cipler) => {
        if (ad !== null) return <HesapKarti baslik={`@${ad}`} alt={cipler} onClick={p.onHesap} />
        if (!kimlik.hazir) return <HesapKarti baslik="Hesabın" alt={cipler} onClick={p.onHesap} />
        if (!kimlik.kullanici) return <GirisDaveti onClick={p.onHesap} />
        return (
          <HesapKarti
            baslik="Hesabını tamamla"
            alt={kimlik.cevrimiciKullanilabilir ? 'Kullanıcı adını seç.' : 'E-postanı doğrula.'}
            onClick={p.onHesap}
          />
        )
      }}
      arkadaslar={
        cevrimici && (
          <section>
            <h2 className="mb-2.5 px-1 text-[17px] font-extrabold">Arkadaşlarla</h2>
            <Kart className="rounded-[22px] py-0">
              <Satir
                Simge={Users}
                ad="Arkadaşlar"
                onClick={p.onArkadaslar}
                sag={
                  ark.istekler.length > 0 && (
                    <span className="rounded-full bg-primary-dolu px-2.5 py-0.5 text-[13px] font-extrabold text-white">
                      {ark.istekler.length} istek
                    </span>
                  )
                }
              />
              <Satir
                Simge={ChartNoAxesColumn}
                ad="Haftalık sıralama"
                onClick={p.onSiralama}
                sag={
                  benim && ark.arkadaslar.length > 0 && (
                    <span className="rakam text-[13px] font-extrabold text-muted-foreground">{benim.sira}. sıradasın</span>
                  )
                }
              />
            </Kart>
          </section>
        )
      }
    />
  )
}

function Govde({
  profilResmi,
  onProfilResmi,
  bugunIso,
  denemeler,
  sablonlar,
  onDenemeler,
  onDenemeEkle,
  onAyarlar,
  hesap,
  arkadaslar,
  buluttaki,
}: Girdi & {
  hesap: (cipler: ReactNode) => ReactNode
  arkadaslar?: ReactNode
  /** Kendi yayınlanmış özetim: başka telefondaki sayılar da sayılsın, sıralamayla tutsun. */
  buluttaki?: OzetGirdisi
}) {
  const yerel = useMemo(() => {
    const veri = yerelOzetVerisiniOku()
    return { veri, ozet: haftalikOzetHesapla(veri, bugunIso, '') }
  }, [bugunIso])
  const ozet = ozetleriBirlestir(buluttaki ?? null, yerel.ozet)
  const gunler = takvimGunleri(yerel.veri, bugunIso, haftaGunleriniCikar(ozet.gunler))
  const denemeGunu = useMemo(() => denemeGunleri(denemeler, sablonlar), [denemeler, sablonlar])
  const gidisatlar = useMemo(() => denemeGidisatlari(denemeler, sablonlar), [denemeler, sablonlar])

  return (
    <ResimBaglami.Provider value={{ resim: profilResmi, degistir: onProfilResmi }}>
      <div className="space-y-5">
        <header className="px-1 pt-1">
          <p className="text-[11px] font-black tracking-[0.2em] text-ikincil">RABİ</p>
          <h1 className="mt-1 font-display text-[27px] font-extrabold tracking-tight">Sayfam</h1>
        </header>
        {hesap(
          <SeriRozet seri={ozet.seri} rozet={ozet.rozetSayisi} />,
        )}
        <CalismaTakvimi key={bugunIso} gunler={gunler} bugunIso={bugunIso} denemeler={denemeGunu} />
        <Denemelerim gidisatlar={gidisatlar} bugunIso={bugunIso} onAc={onDenemeler} onEkle={onDenemeEkle} />
        {arkadaslar}
        <Kart className="rounded-[22px] py-0">
          <Satir Simge={SlidersHorizontal} ad="Ayarlar" onClick={onAyarlar} />
        </Kart>
      </div>
    </ResimBaglami.Provider>
  )
}

function GirisDaveti({ onClick }: { onClick: () => void }) {
  return <HesapKarti baslik="Giriş yap" alt="Arkadaşlarını ekle, verilerin yedeklensin." onClick={onClick} />
}

/** Kendi resmim: Govde verir, hesap kartı okur (kart `hesap` işleviyle dışarıda kuruluyor). */
const ResimBaglami = createContext<{ resim: string | null; degistir: (r: string | null) => void }>({
  resim: null,
  degistir: () => {},
})

/**
 * Hesap kartı. Daire ayrı bir düğme: profil resmi seçiciyi açar (bulut kapalıyken
 * de, resim yerelde). Kartın geri kalanı hesap ekranına gider.
 */
function HesapKarti({ baslik, alt, onClick }: { baslik: string; alt: ReactNode; onClick?: () => void }) {
  const { resim: secili, degistir } = useContext(ResimBaglami)
  const [secici, setSecici] = useState(false)
  const resim = profilResmiGecerli(secili) ? secili : null
  const metin = (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[19px] leading-tight font-extrabold">{baslik}</span>
      <span className="mt-1 block text-[13.5px] leading-snug font-semibold text-muted-foreground">{alt}</span>
    </span>
  )
  return (
    <div className="golge-kart flex w-full items-center gap-3.5 rounded-[22px] bg-card p-4">
      <button
        type="button"
        onClick={() => setSecici(true)}
        aria-label="Profil resmini değiştir"
        className="relative shrink-0 rounded-full transition active:scale-95"
      >
        <span className="flex size-[60px] items-center justify-center overflow-hidden rounded-full bg-primary-soft">
          {resim ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profilResmiYolu(resim)} alt="" draggable={false} className="size-full object-cover" />
          ) : (
            <Rabi poz="kafa" boyut={50} />
          )}
        </span>
        <span className="absolute -right-0.5 -bottom-0.5 grid size-[22px] place-items-center rounded-full border-2 border-card bg-primary-dolu text-white" aria-hidden>
          <Pencil size={11} strokeWidth={2.8} />
        </span>
      </button>
      {onClick ? (
        <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-2 text-left transition active:opacity-70">
          {metin}
          <ChevronRight size={20} className="shrink-0 text-muted-foreground" aria-hidden />
        </button>
      ) : (
        metin
      )}
      {secici && (
        <ProfilResmiSecici
          secili={resim}
          onSec={(r) => {
            degistir(r)
            setSecici(false)
          }}
          onKapat={() => setSecici(false)}
        />
      )}
    </div>
  )
}

/** Izgara: dokununca seçilir ve kapanır (Kaydet yok). İlk kutu varsayılana döner. */
function ProfilResmiSecici({ secili, onSec, onKapat }: { secili: ProfilResmi | null; onSec: (r: ProfilResmi | null) => void; onKapat: () => void }) {
  const kutu = 'relative grid aspect-square w-full place-items-center overflow-hidden rounded-full bg-primary-soft transition active:scale-95'
  const isaret = (
    <span className="absolute right-0 bottom-0 grid size-6 place-items-center rounded-full border-2 border-card bg-primary-dolu text-white" aria-hidden>
      <Check size={13} strokeWidth={3} />
    </span>
  )
  return (
    <AltPencere etiket="Profil resmi" onKapat={onKapat}>
      <h2 className="px-2 pb-1 text-[19px] font-extrabold">Profil resmi</h2>
      <p className="px-2 pb-4 text-[13.5px] font-semibold text-muted-foreground">Arkadaşların da bunu görür.</p>
      <ul className="grid grid-cols-4 gap-3 px-2 pb-1">
        <li>
          <button
            type="button"
            aria-label="Varsayılan"
            aria-pressed={secili === null}
            onClick={() => onSec(null)}
            className={cn(kutu, secili === null && 'ring-[3px] ring-primary ring-offset-2 ring-offset-card')}
          >
            <Rabi poz="kafa" boyut={56} />
            {secili === null && isaret}
          </button>
        </li>
        {PROFIL_RESIMLERI.map((r) => (
          <li key={r.kimlik}>
            <button
              type="button"
              aria-label={r.ad}
              aria-pressed={secili === r.kimlik}
              onClick={() => onSec(r.kimlik)}
              className={cn(kutu, secili === r.kimlik && 'ring-[3px] ring-primary ring-offset-2 ring-offset-card')}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={profilResmiYolu(r.kimlik)} alt="" draggable={false} loading="lazy" className="size-full object-cover" />
              {secili === r.kimlik && isaret}
            </button>
          </li>
        ))}
      </ul>
    </AltPencere>
  )
}

function Satir({ Simge, ad, sag, onClick }: { Simge: LucideIcon; ad: string; sag?: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[58px] w-full items-center gap-3.5 border-t border-border text-left transition first:border-t-0 active:opacity-70"
    >
      <Simge size={21} className="shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[15.5px] font-bold">{ad}</span>
      {sag}
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />
    </button>
  )
}
