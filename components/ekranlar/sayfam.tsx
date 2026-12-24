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
import { ChartNoAxesColumn, Check, ChevronRight, Gift, Lock, Pencil, Plus, SlidersHorizontal, Users, WifiOff, type LucideIcon } from 'lucide-react'
import { KatalogSimgesi } from '@/components/katalog-simgesi'
import { AltPencere, SeriRozet } from '@/components/ekranlar/arkadaslar'
import type { DenemeBaslangici } from '@/components/sesli-giris'
import { DenemeYoluSecici } from '@/components/deneme-yolu-secici'
import { KADEME_SINIFI } from '@/components/rozet-renk'
import { CalismaTakvimi, Denemelerim } from '@/components/calisma-takvimi'
import { Rabi } from '@/components/maskot/rabi'
import { Anahtar, Kart } from '@/components/ui'
import { ANAHTARLAR, depo } from '@/lib/depo'
import { ROZETLER, type Rozet } from '@/lib/rozetler'
import { VITRIN_EN_COK, vitrinDegistir, vitrinRozetleri } from '@/lib/rozet-vitrini'
import type { KazanilanRozet } from '@/lib/types'
import { useArkadas } from '@/lib/bulut/arkadas-kolu'
import type { OzetGirdisi } from '@/lib/bulut/arayuzler/arkadas'
import { haftalikOzetHesapla, ozetleriBirlestir } from '@/lib/bulut/arkadas/ozet-hesap'
import { yerelOzetVerisiniOku } from '@/lib/bulut/arkadas/yerel-veri'
import { useKimlik } from '@/lib/bulut/kimlik-kolu'
import { yerelProfilIpucu } from '@/lib/bulut/yerel-profil'
import { useCevrimici } from '@/lib/cevrimici'
import { dakikaYaz, gunAyYaz, tamYaz } from '@/lib/ozet'
import { tumZamanlariHesapla } from '@/lib/tum-zamanlar'
import { girisIziVar } from '@/lib/bulut/yerel-riza'
import { denemeGidisatlari, denemeGunleri, takvimGunleri } from '@/lib/calisma-takvimi'
import { haftaGunleriniCikar } from '@/lib/hafta-karti'
import type { Ayarlar, Deneme, Sablon } from '@/lib/types'
import { cn } from '@/lib/utils'
import { PROFIL_RESIMLERI, profilResmiGecerli, profilResmiYolu, type ProfilResmi } from '@/lib/profil-resmi'
import { DAVET_ODULU, davetResmiMi } from '@/lib/davet-odulu'
import { davetKoduUret, davetLinki } from '@/lib/davet-linki'
import { linkiPaylas } from '@/lib/paylas'
import { davetResmiYereldeAcikMi, useSosyalSayac } from '@/lib/sosyal-sayac'

type Girdi = {
  /** Ayarlar'daki ad; hesap yokken kartta bu yazar. */
  ad: string
  /** Seçili profil resmi (`Ayarlar.profilResmi`); `null` = Rabi'nin kafası. */
  profilResmi: string | null
  onProfilResmi: (r: string | null) => void
  onDavetKodu: (kod: string) => void
  bugunIso: string
  denemeler: Deneme[]
  sablonlar: Sablon[]
  /** "Rabi'ye anlat" seçeneği (sesli giriş) için. */
  ayarlar: Ayarlar
  onDenemeler: () => void
  /** "Elle gir" ya da `okutAc` ile "Okut": deneme formunu açar. */
  onDenemeEkle: (okutAc?: boolean) => void
  /** "Rabi'ye anlat"tan çıkan taslakla formu açar. */
  onDenemeAc: (baslangic: DenemeBaslangici) => void
  /** Denemelerim'in altındaki "arkadaşlarım görsün" anahtarı (`Ayarlar.denemePaylas`). */
  onDenemePaylas: (acik: boolean) => void
  /** Hesap kartındaki rozet vitrini (`Ayarlar.sergilenenRozetler`). */
  onVitrin: (rozetler: string[]) => void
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
      paylasim={
        cevrimici && (
          <DenemePaylasAnahtari
            acik={p.ayarlar.denemePaylas}
            pasif={ark.mesgul}
            onDegis={(acik) => {
              p.onDenemePaylas(acik)
              // Ayar yerele yazıldıktan sonra özet zorla yeniden yayınlansın.
              setTimeout(() => void ark.yenile(), 0)
            }}
          />
        )
      }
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
            <h2 className="mb-2.5 px-1 text-[17px] font-extrabold">Sosyal</h2>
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
  ayarlar,
  onDenemeler,
  onDenemeEkle,
  onDenemeAc,
  onAyarlar,
  onVitrin,
  onDavetKodu,
  hesap,
  arkadaslar,
  paylasim,
  buluttaki,
}: Girdi & {
  hesap: (cipler: ReactNode) => ReactNode
  arkadaslar?: ReactNode
  /** Denemelerim kartının altına giren paylaşım anahtarı; hesap yoksa yok. */
  paylasim?: ReactNode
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
  const cevrimici = useCevrimici()
  const [tumZamanlar, setTumZamanlar] = useState(false)
  const [denemeYolu, setDenemeYolu] = useState(false)

  return (
    <ResimBaglami.Provider value={{ resim: profilResmi, degistir: onProfilResmi, vitrin: ayarlar.sergilenenRozetler, vitrinDegistir: onVitrin }}>
      <div className="space-y-5">
        <header className="px-1 pt-1">
          <p className="text-[11px] font-black tracking-[0.2em] text-ikincil">RABİ</p>
          <h1 className="mt-1 font-display text-[27px] font-extrabold tracking-tight">Sayfam</h1>
        </header>
        {/* Çevrimdışı: küçük ve sakin; profil kartının hemen üstünde. */}
        {!cevrimici && (
          <p role="status" className="-mb-2 flex items-center gap-1.5 px-1 text-[13px] font-bold text-muted-foreground">
            <WifiOff size={14} aria-hidden />
            Çevrimdışı
          </p>
        )}
        {hesap(
          <SeriRozet seri={ozet.seri} rozet={ozet.rozetSayisi} />,
        )}
        <CalismaTakvimi key={bugunIso} gunler={gunler} bugunIso={bugunIso} denemeler={denemeGunu} onTumZamanlar={() => setTumZamanlar(true)} />
        <Denemelerim gidisatlar={gidisatlar} bugunIso={bugunIso} onAc={onDenemeler} onEkle={() => setDenemeYolu(true)} alt={paylasim} />
        {arkadaslar}
        <Kart className="rounded-[22px] py-0">
          {process.env.NEXT_PUBLIC_BULUT_ACIK === '1' && <DavetSatiri kod={ayarlar.davetKodu} onKod={onDavetKodu} />}
          <Satir Simge={SlidersHorizontal} ad="Ayarlar" onClick={onAyarlar} />
        </Kart>
      </div>
      {tumZamanlar && <TumZamanlarPenceresi veri={yerel.veri} bugunIso={bugunIso} onKapat={() => setTumZamanlar(false)} />}
      {denemeYolu && (
        <DenemeYoluSecici
          sablonlar={sablonlar}
          ayarlar={ayarlar}
          onDenemeEkle={onDenemeEkle}
          onDenemeAc={onDenemeAc}
          onKapat={() => setDenemeYolu(false)}
        />
      )}
    </ResimBaglami.Provider>
  )
}

/**
 * Deneme netlerini arkadaşlara açma anahtarı. Eskiden Arkadaşlar ekranındaydı;
 * netlerin hemen altında ne paylaşıldığı daha açık (kullanıcı istedi, 2026-12-18).
 */
function DenemePaylasAnahtari({ acik, pasif, onDegis }: { acik: boolean; pasif: boolean; onDegis: (acik: boolean) => void }) {
  const cevrimici = useCevrimici()
  return (
    <Kart className="mt-2.5 rounded-[22px] py-0">
      <button
        type="button"
        role="switch"
        aria-checked={acik}
        disabled={pasif || !cevrimici}
        onClick={() => onDegis(!acik)}
        className="flex min-h-[64px] w-full items-center gap-3 py-2.5 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-extrabold">Netlerim arkadaşlarıma görünsün</span>
          <span className="block text-[13px] font-semibold text-muted-foreground">Son TYT/AYT netin ve tarihi, ders netleri gitmez</span>
        </span>
        <Anahtar acik={acik} />
      </button>
    </Kart>
  )
}

/** "Son 5 hafta" kartından açılan tüm zamanlar özeti; yerel veriden, yeni okuma yok. */
function TumZamanlarPenceresi({ veri, bugunIso, onKapat }: { veri: Parameters<typeof tumZamanlariHesapla>[0]; bugunIso: string; onKapat: () => void }) {
  const t = useMemo(() => tumZamanlariHesapla(veri, bugunIso), [veri, bugunIso])
  const enCok = Math.max(1, ...t.aylar.map((a) => a.soru))
  const kutular = [
    { ad: 'Toplam soru', deger: tamYaz(t.toplamSoru) },
    { ad: 'Toplam süre', deger: dakikaYaz(t.toplamDakika) },
    { ad: 'Çalıştığın gün', deger: tamYaz(t.calisilanGun) },
    { ad: 'Deneme', deger: tamYaz(t.denemeSayisi) },
  ]
  return (
    <AltPencere etiket="Tüm zamanlar" onKapat={onKapat}>
      <h2 className="px-2 text-[19px] font-extrabold">Tüm zamanlar</h2>
      <p className="px-2 pb-3 text-[13.5px] font-semibold text-muted-foreground">
        {t.ilkGun ? `${gunAyYaz(t.ilkGun)} ${t.ilkGun.slice(0, 4)} tarihinden beri` : 'Henüz kayıt yok'}
      </p>
      <dl className="grid grid-cols-2 gap-2.5 px-2">
        {kutular.map((k) => (
          <div key={k.ad} className="rounded-2xl bg-muted/60 px-3.5 py-3">
            <dd className="rakam text-[22px] leading-tight font-extrabold">{k.deger}</dd>
            <dt className="text-[13px] font-bold text-muted-foreground">{k.ad}</dt>
          </div>
        ))}
      </dl>
      {t.enYogunGun && (
        <p className="px-2 pt-3 text-[13.5px] font-bold text-muted-foreground">
          En yoğun gün: <span className="rakam text-foreground">{gunAyYaz(t.enYogunGun.iso)}</span>, {tamYaz(t.enYogunGun.soru)} soru
        </p>
      )}
      <h3 className="px-2 pt-4 pb-2 text-[15px] font-extrabold">Aylık soru</h3>
      <ul className="space-y-2 px-2 pb-1">
        {t.aylar.map((a) => (
          <li key={a.kod} className="flex items-center gap-3">
            <span className="w-16 shrink-0 text-[13px] font-bold text-muted-foreground">{a.ad}</span>
            <span aria-hidden className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-primary-parlak" style={{ width: `${(a.soru / enCok) * 100}%` }} />
            </span>
            <span className="rakam w-12 shrink-0 text-right text-[13.5px] font-extrabold">{tamYaz(a.soru)}</span>
          </li>
        ))}
      </ul>
    </AltPencere>
  )
}

function GirisDaveti({ onClick }: { onClick: () => void }) {
  return <HesapKarti baslik="Giriş yap" alt="Arkadaşlarını ekle, verilerin yedeklensin." onClick={onClick} />
}

/** Kendi resmim: Govde verir, hesap kartı okur (kart `hesap` işleviyle dışarıda kuruluyor). */
const ResimBaglami = createContext<{
  resim: string | null
  degistir: (r: string | null) => void
  vitrin: string[]
  vitrinDegistir: (rozetler: string[]) => void
}>({
  resim: null,
  degistir: () => {},
  vitrin: [],
  vitrinDegistir: () => {},
})

/**
 * Hesap kartı. Daire ayrı bir düğme: profil resmi seçiciyi açar (bulut kapalıyken
 * de, resim yerelde). Kartın geri kalanı hesap ekranına gider.
 */
function HesapKarti({ baslik, alt, onClick }: { baslik: string; alt: ReactNode; onClick?: () => void }) {
  const { resim: secili, degistir, vitrin, vitrinDegistir: vitrinKaydet } = useContext(ResimBaglami)
  const [secici, setSecici] = useState(false)
  const [vitrinSecici, setVitrinSecici] = useState(false)
  // Kazanılanlar her açılışta depodan: rozet ekranı da öyle okuyor, ayrı prop yok.
  const [kazanilmis, setKazanilmis] = useState<KazanilanRozet[]>(() => depo.oku<KazanilanRozet[]>(ANAHTARLAR.rozetler, []))
  const sergilenen = vitrinRozetleri(vitrin, kazanilmis)
  const resim = profilResmiGecerli(secili) ? secili : null
  const metin = (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[19px] leading-tight font-extrabold">{baslik}</span>
      <span className="mt-1 block text-[13.5px] leading-snug font-semibold text-muted-foreground">{alt}</span>
    </span>
  )
  return (
    <div className="golge-kart rounded-[22px] bg-card p-4">
    <div className="flex w-full items-center gap-3.5">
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
    </div>
      <RozetVitrini
        rozetler={sergilenen}
        onDuzenle={() => {
          setKazanilmis(depo.oku<KazanilanRozet[]>(ANAHTARLAR.rozetler, []))
          setVitrinSecici(true)
        }}
      />
      {vitrinSecici && (
        <VitrinSecici
          kazanilmis={kazanilmis}
          secili={sergilenen.map((r) => r.id)}
          onDegis={vitrinKaydet}
          onKapat={() => setVitrinSecici(false)}
        />
      )}
      {secici && (
        <ProfilResmiSecici
          secili={resim}
          // Seçici açık kalır: kullanıcı kendisi kapatır (kapat düğmesi, dışarı dokunma, geri tuşu).
          onSec={degistir}
          onKapat={() => setSecici(false)}
        />
      )}
    </div>
  )
}

/**
 * Rozet vitrini (kullanıcı istedi, 2026-12-18): hesap kartının altında seçilen
 * en çok üç rozet; boş yuvalar kesik çizgili "+" — dokununca seçici açılır.
 */
function RozetVitrini({ rozetler, onDuzenle }: { rozetler: Rozet[]; onDuzenle: () => void }) {
  const bos = VITRIN_EN_COK - rozetler.length
  return (
    <button
      type="button"
      onClick={onDuzenle}
      aria-label={rozetler.length ? `Rozet vitrini: ${rozetler.map((r) => r.ad).join(', ')}. Düzenle` : 'Rozet vitrinine rozet ekle'}
      className="mt-3.5 flex w-full items-center gap-2 border-t border-border pt-3.5 text-left transition active:opacity-70"
    >
      <span className="flex flex-1 gap-2">
        {rozetler.map((r) => (
          <span
            key={r.id}
            className={cn('grid size-11 shrink-0 place-items-center rounded-[14px] border', KADEME_SINIFI[r.kademe].kenar, KADEME_SINIFI[r.kademe].zemin)}
            aria-hidden
          >
            <KatalogSimgesi anahtar={r.ikon} boyut={24} />
          </span>
        ))}
        {Array.from({ length: bos }, (_, i) => (
          <span key={i} className="grid size-11 shrink-0 place-items-center rounded-[14px] border-2 border-dashed border-border text-muted-foreground" aria-hidden>
            <Plus size={17} strokeWidth={2.6} />
          </span>
        ))}
      </span>
      <span className="shrink-0 text-[13px] font-extrabold text-primary">{rozetler.length ? 'Vitrini düzenle' : 'Rozet sergile'}</span>
    </button>
  )
}

/** Kazanılan rozetlerden vitrine seçim: dokunuş ekler/çıkarır, en çok `VITRIN_EN_COK`. */
function VitrinSecici({ kazanilmis, secili, onDegis, onKapat }: { kazanilmis: KazanilanRozet[]; secili: string[]; onDegis: (r: string[]) => void; onKapat: () => void }) {
  const kazanildi = new Set(kazanilmis.map((k) => k.rozetId))
  const liste = ROZETLER.filter((r) => kazanildi.has(r.id))
  const dolu = secili.length >= VITRIN_EN_COK
  return (
    <AltPencere etiket="Rozet vitrini" onKapat={onKapat}>
      <h2 className="px-2 pb-1 text-[19px] font-extrabold">Rozet vitrini</h2>
      <p className="px-2 pb-4 text-[13.5px] font-semibold text-muted-foreground">
        {liste.length ? `Profilinde sergilemek için en çok ${VITRIN_EN_COK} rozet seç.` : 'Henüz rozet kazanmadın. Kazandıkların burada seçilebilir.'}
      </p>
      {liste.length > 0 && (
        <ul className="grid max-h-[50vh] grid-cols-4 gap-3 overflow-y-auto px-2 pb-1">
          {liste.map((r) => {
            const sec = secili.includes(r.id)
            const kilit = dolu && !sec
            return (
              <li key={r.id}>
                <button
                  type="button"
                  aria-label={r.ad}
                  aria-pressed={sec}
                  aria-disabled={kilit || undefined}
                  onClick={() => !kilit && onDegis(vitrinDegistir(secili, r.id))}
                  className={cn('flex w-full flex-col items-center gap-1 transition active:scale-95', kilit && 'opacity-45')}
                >
                  <span
                    className={cn(
                      'relative grid size-14 place-items-center rounded-[16px] border',
                      KADEME_SINIFI[r.kademe].kenar,
                      KADEME_SINIFI[r.kademe].zemin,
                      sec && 'ring-[3px] ring-primary ring-offset-2 ring-offset-card',
                    )}
                  >
                    <KatalogSimgesi anahtar={r.ikon} boyut={28} />
                    {sec && (
                      <span className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full border-2 border-card bg-primary-dolu text-white" aria-hidden>
                        <Check size={13} strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span className="line-clamp-2 text-center text-[11px] leading-tight font-bold text-muted-foreground">{r.ad}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={onKapat}
        className="mt-4 h-12 w-full rounded-2xl bg-primary-soft text-[15px] font-extrabold text-primary transition active:scale-[0.98]"
      >
        Kapat
      </button>
    </AltPencere>
  )
}

/** Izgara: dokununca seçilir, seçici açık kalır (Kaydet yok). İlk kutu varsayılana döner. */
function ProfilResmiSecici({ secili, onSec, onKapat }: { secili: ProfilResmi | null; onSec: (r: ProfilResmi | null) => void; onKapat: () => void }) {
  const [davetAcik] = useState(davetResmiYereldeAcikMi)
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
        {PROFIL_RESIMLERI.map((r) => {
          // Davet ödülü resmi (`lib/davet-odulu.ts`): rozet kazanılana kadar kilitli.
          const kilitli = davetResmiMi(r.kimlik) && !davetAcik && secili !== r.kimlik
          return (
            <li key={r.kimlik}>
              <button
                type="button"
                aria-label={kilitli ? `${r.ad}, ${DAVET_ODULU.metinler.kilitliEtiket}` : r.ad}
                aria-pressed={secili === r.kimlik}
                aria-disabled={kilitli || undefined}
                onClick={() => !kilitli && onSec(r.kimlik)}
                className={cn(kutu, secili === r.kimlik && 'ring-[3px] ring-primary ring-offset-2 ring-offset-card', kilitli && 'active:scale-100')}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={profilResmiYolu(r.kimlik)} alt="" draggable={false} loading="lazy" className={cn('size-full object-cover', kilitli && 'opacity-40 grayscale')} />
                {kilitli && (
                  <span className="absolute inset-0 grid place-items-center" aria-hidden>
                    <span className="grid size-8 place-items-center rounded-full bg-card/90 text-muted-foreground shadow-sm">
                      <Lock size={15} strokeWidth={2.6} />
                    </span>
                  </span>
                )}
                {secili === r.kimlik && isaret}
              </button>
            </li>
          )
        })}
      </ul>
      {!davetAcik && (
        <p className="flex items-center gap-1.5 px-2 pt-3 text-[13px] font-semibold text-muted-foreground">
          <Lock size={13} strokeWidth={2.6} aria-hidden />
          {DAVET_ODULU.metinler.kilitli}
        </p>
      )}
      <button
        type="button"
        onClick={onKapat}
        className="mt-4 h-12 w-full rounded-2xl bg-primary-soft text-[15px] font-extrabold text-primary transition active:scale-[0.98]"
      >
        Kapat
      </button>
    </AltPencere>
  )
}

/** Davet linkini paylaşır; kod ilk dokunuşta üretilir. Hesap gerekmez. */
function DavetSatiri({ kod, onKod }: { kod: string; onKod: (kod: string) => void }) {
  const { davet } = useSosyalSayac()
  const [bildiri, setBildiri] = useState<string | null>(null)
  async function paylas() {
    const k = kod || davetKoduUret()
    if (!kod) onKod(k)
    const r = await linkiPaylas('Rabi’ye davet', 'YKS’ye Rabi ile çalışıyorum, sen de dene:', davetLinki(k))
    setBildiri(r === 'kopyalandi' ? 'Link kopyalandı' : r === 'hata' ? 'Paylaşılamadı' : null)
  }
  return (
    <Satir
      Simge={Gift}
      ad="Rabi’ye davet et"
      onClick={() => void paylas()}
      sag={
        (bildiri || davet > 0) && (
          <span role="status" className="rakam shrink-0 text-[13px] font-extrabold text-muted-foreground">
            {bildiri ?? `${davet} kişi açtı`}
          </span>
        )
      }
    />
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
