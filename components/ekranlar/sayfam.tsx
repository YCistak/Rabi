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

import { useMemo, useState, type ReactNode } from 'react'
import { ChartNoAxesColumn, ChevronRight, SlidersHorizontal, Users, type LucideIcon } from 'lucide-react'
import { SeriRozet } from '@/components/ekranlar/arkadaslar'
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

type Girdi = {
  /** Ayarlar'daki ad; hesap yokken kartta bu yazar. */
  ad: string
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
  )
}

function GirisDaveti({ onClick }: { onClick: () => void }) {
  return <HesapKarti baslik="Giriş yap" alt="Arkadaşlarını ekle, verilerin yedeklensin." onClick={onClick} />
}

function HesapKarti({ baslik, alt, onClick }: { baslik: string; alt: ReactNode; onClick?: () => void }) {
  const ic = (
    <>
      <span className="flex size-[60px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft" aria-hidden>
        <Rabi poz="kafa" boyut={50} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[19px] leading-tight font-extrabold">{baslik}</span>
        <span className="mt-1 block text-[13.5px] leading-snug font-semibold text-muted-foreground">{alt}</span>
      </span>
    </>
  )
  const sinif = 'golge-kart flex w-full items-center gap-3.5 rounded-[22px] bg-card p-4 text-left'
  if (!onClick) return <div className={sinif}>{ic}</div>
  return (
    <button type="button" onClick={onClick} className={cn(sinif, 'transition active:brightness-95')}>
      {ic}
      <ChevronRight size={20} className="shrink-0 text-muted-foreground" aria-hidden />
    </button>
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
