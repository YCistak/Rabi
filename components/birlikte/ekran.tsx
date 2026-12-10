'use client'

/**
 * Pomodoro → Birlikte çalış: arkadaşlarla ortak sayaç (kullanıcı istedi,
 * 2026-12-10; önce Çevrimiçi ekranındaki "Çalışma Odası" kartıydı).
 *
 * Düğmeye basınca oda doğrudan kurulur, ara ekran yok. Sayacı yalnız oda
 * sahibi yönetir. Avatar, sohbet ve tepki yok. Geri oku odadan çıkarmaz, oda
 * arkada sürer; çıkaran "Ayrıl". Mantık `lib/bulut/oda*` altında; burası çizer.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pause, Play } from 'lucide-react'
import { HarfDairesi } from '@/components/ekranlar/arkadaslar'
import { ProfilliSayfa } from '@/components/ekranlar/cevrimici'
import { Sayac, saatYaz } from '@/components/ekranlar/pomodoro'
import { BaslikSatiri, Buton, Kart, Not, Onay, Segment } from '@/components/ui'
import { odaSurmeliMi } from '@/lib/bulut/oda/davet'
import type { OdaKimligi } from '@/lib/bulut/oda-davet-kolu'
import type { OdaKolu } from '@/lib/bulut/oda-kolu'
import { CALISMA_SECENEKLERI, MOLA_SECENEKLERI, ODA_KAPASITESI } from '@/lib/bulut/sozlesme/oda-yollar'
import { useGeriKatmani } from '@/lib/geri'
import { useOdaBaglami } from './saglayici'

type Girdi = {
  /** Ayarlar'daki ad: kullanıcı adı henüz seçilmemişse öneri için. */
  ad: string
  /** Ekrandan çık, oda arkada sürsün. */
  onCik: () => void
  /** Tek başına Pomodoro'ya dön. */
  onPomodoro: () => void
  onArkadasEkle: () => void
}

export function BirlikteEkrani({ ad, onCik, onPomodoro, onArkadasEkle }: Girdi) {
  const oda = useOdaBaglami()

  if (oda.faz === 'odada' && oda.oda) {
    return <OdaIci oda={oda} gorunum={oda.oda} onCik={onCik} onPomodoro={onPomodoro} onArkadasEkle={onArkadasEkle} />
  }
  if (oda.faz !== 'kapali') return <Baglaniyor oda={oda} onPomodoro={onPomodoro} />
  return (
    <ProfilliSayfa baslik="Birlikte çalış" ad={ad}>
      {(ark, kimlik) =>
        ark.profil && kimlik.kullanici ? (
          <OdaKur oda={oda} kim={{ uid: kimlik.kullanici.uid, kullaniciAdi: ark.profil.kullaniciAdi }} />
        ) : null
      }
    </ProfilliSayfa>
  )
}

function Baglaniyor({ oda, onPomodoro }: { oda: OdaKolu; onPomodoro: () => void }) {
  useGeriKatmani(true, () => {
    void oda.kapat()
    onPomodoro()
  })
  return (
    <div>
      <BaslikSatiri baslik="Pomodoro" />
      <BaglaniyorYazisi />
    </div>
  )
}

function BaglaniyorYazisi() {
  return (
    <p role="status" className="py-16 text-center text-[15px] font-bold text-muted-foreground">
      Bağlanıyor…
    </p>
  )
}

/** Odayı bir kez kendiliğinden kurar; hata ya da kapanan oda sonrası düğmeyle. */
function OdaKur({ oda, kim }: { oda: OdaKolu; kim: OdaKimligi }) {
  const denendi = useRef(false)
  const { bilgi } = oda
  useEffect(() => {
    if (denendi.current || bilgi) return
    denendi.current = true
    void oda.odaKur(kim)
    // Yalnız ekran açılırken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="space-y-3">
      <BaslikSatiri baslik="Pomodoro" />
      {!bilgi ? (
        <BaglaniyorYazisi />
      ) : (
        <>
          <div role="status">
            <Not tur={bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{bilgi.metin}</Not>
          </div>
          <Buton className="h-[52px] w-full rounded-2xl text-[17px]" onClick={() => void oda.odaKur(kim)}>
            Oda kur
          </Buton>
        </>
      )}
    </div>
  )
}

const ASAMALAR = [
  { deger: 'calisma', ad: 'Çalışma' },
  { deger: 'mola', ad: 'Mola' },
] as const
const dakikalar = (liste: readonly number[]) => liste.map((d) => ({ deger: d, ad: `${d} dk` }))
const SURELER = { calisma: dakikalar(CALISMA_SECENEKLERI), mola: dakikalar(MOLA_SECENEKLERI) }

function OdaIci({
  oda,
  gorunum,
  onCik,
  onPomodoro,
  onArkadasEkle,
}: Omit<Girdi, 'ad'> & { oda: OdaKolu; gorunum: NonNullable<OdaKolu['oda']> }) {
  const { sayac, sahipMi } = oda
  const [asama, setAsama] = useState<'calisma' | 'mola'>('calisma')
  const [dk, setDk] = useState<{ calisma: number; mola: number }>({ calisma: CALISMA_SECENEKLERI[0], mola: MOLA_SECENEKLERI[0] })
  const [yeniTur, setYeniTur] = useState(false)
  const [ayrilOnayi, setAyrilOnayi] = useState(false)
  const [devredilen, setDevredilen] = useState<{ uid: string; ad: string } | null>(null)

  const isliyor = sayac.durum === 'calisiyor'
  const suruyor = isliyor || sayac.durum === 'duraklatildi'
  const kurulum = sahipMi && (!suruyor || (yeniTur && !isliyor))

  // Biten aşamanın ardından sıradaki seçili gelsin: çalışmadan sonra mola.
  useEffect(() => {
    if (sayac.durum === 'bitti') setAsama(sayac.asama === 'calisma' ? 'mola' : 'calisma')
  }, [sayac.durum, sayac.asama])
  useEffect(() => {
    if (isliyor) setYeniTur(false)
  }, [isliyor])

  const ayril = () => {
    void oda.kapat()
    onPomodoro()
  }
  useGeriKatmani(true, () => {
    if (odaSurmeliMi(gorunum, sayac)) onCik()
    else ayril()
  })

  const sahipAdi = gorunum.uyeler.find((u) => u.uid === gorunum.sahip)?.kullaniciAdi
  const altYazi = isliyor
    ? oda.bitisZamani !== null
      ? `${sayac.asama === 'mola' ? 'mola, ' : ''}bitiş ${saatYaz(oda.bitisZamani)}`
      : ''
    : sayac.durum === 'duraklatildi'
      ? 'duraklatıldı'
      : sayac.durum === 'bitti'
        ? sayac.asama === 'mola'
          ? 'mola bitti'
          : 'tur bitti'
        : 'başlamadı'

  return (
    <div className="space-y-5">
      <BaslikSatiri
        baslik="Pomodoro"
        sag={
          <Buton
            bicim="hayalet"
            className="h-11 px-2 text-danger"
            // Süren çalışma turundan çıkınca tur kaydedilmiyor: önce sor.
            onClick={() => (suruyor && sayac.asama === 'calisma' ? setAyrilOnayi(true) : ayril())}
          >
            Ayrıl
          </Buton>
        }
      />

      <div role="status" className="empty:hidden">
        {oda.bilgi && <Not tur={oda.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{oda.bilgi.metin}</Not>}
      </div>

      {kurulum ? (
        <Kart className="flex flex-col items-center rounded-[22px]">
          <Sayac kalan={dk[asama] * 60} oran={0} mola={asama === 'mola'} boyut={168} kalinlik={10} altYazi={asama === 'mola' ? 'Mola' : 'Çalışma'} />
          <div className="mt-4 w-full space-y-2">
            <Segment etiket="Tur" secenekler={ASAMALAR} secili={asama} onSec={setAsama} />
            <Segment etiket="Süre" secenekler={SURELER[asama]} secili={dk[asama]} onSec={(d) => setDk((o) => ({ ...o, [asama]: d }))} />
          </div>
        </Kart>
      ) : (
        <div className="flex justify-center pt-2" role="timer" aria-label="Ortak sayaç">
          <Sayac
            kalan={sayac.kalanSn}
            oran={sayac.toplamSn > 0 ? 1 - sayac.kalanSn / sayac.toplamSn : 0}
            mola={sayac.asama === 'mola'}
            boyut={284}
            kalinlik={10}
            altYazi={altYazi}
            buyuk
          />
        </div>
      )}

      <section>
        <div className="mb-2.5 flex items-baseline justify-between px-1">
          <h2 className="text-[17px] font-extrabold">Odadakiler</h2>
          <span className="rakam text-[13px] font-bold text-muted-foreground">
            {gorunum.uyeler.length} / {ODA_KAPASITESI}
          </span>
        </div>
        <Kart className="rounded-[22px] py-0">
          <ul>
            {gorunum.uyeler.map((u) => (
              <Kisi
                key={u.uid}
                ad={u.kullaniciAdi}
                ben={u.uid === oda.uid}
                onSec={sahipMi && u.uid !== oda.uid ? () => setDevredilen({ uid: u.uid, ad: u.kullaniciAdi }) : undefined}
              >
                {u.uid === gorunum.sahip
                  ? 'Oda sahibi'
                  : isliyor
                    ? u.durum === 'mola'
                      ? 'Molada'
                      : 'Çalışıyor'
                    : ''}
              </Kisi>
            ))}
            {/* Sayaç işlerken liste sade: davet işleri kurulumda ve duraklatınca. */}
            {sahipMi && !isliyor && (
              <>
                {oda.bekleyenler.map((b) => (
                  <Kisi
                    key={b.uid}
                    ad={b.kullaniciAdi}
                    eylem={<KucukDugme disabled={oda.mesgul} onClick={() => void oda.davetiGeriAl(b.uid)}>Geri al</KucukDugme>}
                  >
                    Davet edildi
                  </Kisi>
                ))}
                {oda.davetEdilebilir.map((a) => (
                  <Kisi
                    key={a.uid}
                    ad={a.kullaniciAdi}
                    eylem={<KucukDugme disabled={oda.mesgul} onClick={() => void oda.davetEt(a.uid)}>Davet et</KucukDugme>}
                  />
                ))}
              </>
            )}
          </ul>
        </Kart>
        {sahipMi && oda.arkadasYok && !isliyor && (
          <Buton
            bicim="hayalet"
            className="mt-1 h-12 w-full text-primary"
            onClick={() => {
              if (!odaSurmeliMi(gorunum, sayac)) void oda.kapat()
              onArkadasEkle()
            }}
          >
            Arkadaş ekle
          </Buton>
        )}
      </section>

      {sahipMi ? (
        <div className="sticky bottom-[calc(4.5rem+var(--guvenli-alt))] -mx-4 flex gap-2.5 bg-background/95 px-4 pt-2 pb-3 tablet:bottom-[calc(0.5rem+var(--guvenli-alt))]">
          {kurulum ? (
            <AnaDugme disabled={oda.mesgul} onClick={() => void oda.sayacBaslat(asama, dk[asama])}>
              <Play size={20} fill="currentColor" aria-hidden />
              Birlikte başlat
            </AnaDugme>
          ) : isliyor ? (
            <AnaDugme disabled={oda.mesgul} onClick={() => void oda.sayacDuraklat()}>
              <Pause size={20} fill="currentColor" aria-hidden />
              Duraklat
            </AnaDugme>
          ) : (
            <>
              <Buton bicim="ikincil" className="h-[52px] shrink-0 rounded-2xl px-5" onClick={() => setYeniTur(true)}>
                Yeni tur
              </Buton>
              <AnaDugme disabled={oda.mesgul} onClick={() => void oda.sayacDevam()}>
                <Play size={20} fill="currentColor" aria-hidden />
                Devam et
              </AnaDugme>
            </>
          )}
        </div>
      ) : (
        sahipAdi && <p className="text-center text-sm font-bold text-muted-foreground">Sayacı @{sahipAdi} yönetiyor</p>
      )}

      <Onay
        acik={ayrilOnayi}
        baslik="Odadan ayrılınsın mı?"
        aciklama="Bu tur kaydedilmez."
        onayMetni="Ayrıl"
        onOnayla={ayril}
        onIptal={() => setAyrilOnayi(false)}
      />
      {devredilen && sahipMi && (
        <DevirPenceresi
          ad={devredilen.ad}
          onDevret={() => {
            void oda.sahipligiDevret(devredilen.uid)
            setDevredilen(null)
          }}
          onKapat={() => setDevredilen(null)}
        />
      )}
    </div>
  )
}

/** Üyeye dokununca: sayacı ona bırak. Sayaç kesilmez. */
function DevirPenceresi({ ad, onDevret, onKapat }: { ad: string; onDevret: () => void; onKapat: () => void }) {
  useGeriKatmani(true, onKapat)
  return (
    <div className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onKapat}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sayacı devret"
        className="alt-pencere-girisi w-full max-w-md rounded-t-[28px] bg-card px-4 pt-[22px] pb-[calc(1rem+var(--guvenli-alt))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center gap-3">
          <HarfDairesi ad={ad} className="size-12 text-[19px]" />
          <span className="min-w-0 truncate text-[19px] font-extrabold">@{ad}</span>
        </div>
        <Buton className="h-[54px] w-full rounded-2xl text-base" onClick={onDevret}>
          <span className="truncate">Sayacı @{ad} yönetsin</span>
        </Buton>
        <Buton bicim="hayalet" className="mt-2 h-12 w-full text-muted-foreground" onClick={onKapat}>
          Vazgeç
        </Buton>
      </div>
    </div>
  )
}

function AnaDugme(p: { disabled: boolean; onClick: () => void; children: ReactNode }) {
  return <Buton className="h-[52px] min-w-0 flex-1 rounded-2xl text-[17px]" {...p} />
}

function KucukDugme(p: { disabled: boolean; onClick: () => void; children: ReactNode }) {
  return <Buton bicim="ikincil" className="h-11 shrink-0 rounded-[14px] px-3.5 text-sm" {...p} />
}

function Kisi({
  ad,
  ben = false,
  children,
  eylem,
  onSec,
}: {
  ad: string
  ben?: boolean
  children?: ReactNode
  eylem?: ReactNode
  /** Verilirse satır düğmedir: sayacı bu kişiye bırak. */
  onSec?: () => void
}) {
  const ic = (
    <>
      <HarfDairesi ad={ad} ben={ben} className="size-[38px] text-[15px]" />
      <span className="min-w-0 flex-1 truncate text-left text-[15px] font-extrabold">@{ad}</span>
      {children && <span className="shrink-0 text-[13.5px] font-bold text-muted-foreground">{children}</span>}
      {eylem}
    </>
  )
  const satir = 'flex h-[60px] items-center gap-3'
  return (
    <li className="border-t border-border first:border-t-0">
      {onSec ? (
        <button type="button" className={`${satir} w-full`} onClick={onSec} aria-haspopup="dialog">
          {ic}
        </button>
      ) : (
        <div className={satir}>{ic}</div>
      )}
    </li>
  )
}
