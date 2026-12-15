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
import { Pause, Play, Plus, Timer } from 'lucide-react'
import { AltPencere, HarfDairesi } from '@/components/ekranlar/arkadaslar'
import { ProfilliSayfa } from '@/components/ekranlar/cevrimici'
import { Sayac, saatYaz } from '@/components/ekranlar/pomodoro'
import { BaslikSatiri, Buton, Not, Onay, Segment } from '@/components/ui'
import { cn } from '@/lib/utils'
import { odaSurmeliMi } from '@/lib/bulut/oda/davet'
import { ODADAN_CIKARILMA_METNI } from '@/lib/bulut/arayuzler/oda'
import { sureOnerilebilirMi } from '@/lib/bulut/oda/sure-onerisi'
import type { OdaKimligi } from '@/lib/bulut/oda-davet-kolu'
import type { OdaKolu } from '@/lib/bulut/oda-kolu'
import { CALISMA_SECENEKLERI, MOLA_SECENEKLERI, ODA_KAPASITESI } from '@/lib/bulut/sozlesme/oda-yollar'
import { useCevrimici } from '@/lib/cevrimici'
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
  /** Arkadaş kartından gelindiyse odaya davet edilecek kişi. */
  davetEdilecek?: string | null
  onDavetEdildi?: () => void
}

export function BirlikteEkrani({ ad, ...girdi }: Girdi) {
  const oda = useOdaBaglami()
  const { onPomodoro } = girdi

  if (oda.faz === 'odada' && oda.oda) {
    return <OdaIci oda={oda} gorunum={oda.oda} {...girdi} />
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
  const cevrimici = useCevrimici()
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
          {bilgi.metin !== ODADAN_CIKARILMA_METNI && (
            <div role="status">
              <Not tur={bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{bilgi.metin}</Not>
            </div>
          )}
          <Buton className="h-[52px] w-full rounded-2xl text-[17px]" disabled={!cevrimici} onClick={() => void oda.odaKur(kim)}>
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
  davetEdilecek,
  onDavetEdildi,
}: Omit<Girdi, 'ad'> & { oda: OdaKolu; gorunum: NonNullable<OdaKolu['oda']> }) {
  const { sayac, sahipMi } = oda
  const [asama, setAsama] = useState<'calisma' | 'mola'>('calisma')
  const [dk, setDk] = useState<{ calisma: number; mola: number }>({ calisma: CALISMA_SECENEKLERI[0], mola: MOLA_SECENEKLERI[0] })
  const [yeniTur, setYeniTur] = useState(false)
  const [ayrilOnayi, setAyrilOnayi] = useState(false)
  const [secilenUye, setSecilenUye] = useState<{ uid: string; ad: string; kopuk?: boolean } | null>(null)
  const [cikarmaOnayi, setCikarmaOnayi] = useState<{ uid: string; ad: string } | null>(null)
  const [oneriTuru, setOneriTuru] = useState<number | null>(null)

  const isliyor = sayac.durum === 'calisiyor'
  const suruyor = isliyor || sayac.durum === 'duraklatildi'
  const kurulum = sahipMi && (!suruyor || (yeniTur && !isliyor))
  /*
    Yuvarlaklar başlamadan önce saatin çevresine dağınık, başlayınca saatin
    halkasına sarılıyor (kullanıcı istedi). Duraklatınca ve tur bitince halkada
    kalıyorlar: oda hâlâ aynı turun içinde. Yalnız yeni tur kurulurken açılıyor.
    Sahip olmayan için "kurulum" yok; o da başlamamış odayı açık görüyor.
  */
  const yayik = kurulum || (!sahipMi && sayac.durum === 'bekliyor')
  const [davetPenceresi, setDavetPenceresi] = useState(false)
  const cevrimici = useCevrimici()
  const calisanSayisi = gorunum.uyeler.filter((u) => u.durum !== 'mola').length

  // Arkadaş kartındaki "Birlikte çalış": oda kurulunca o arkadaşı davet et.
  useEffect(() => {
    if (!davetEdilecek) return
    if (!sahipMi) return onDavetEdildi?.()
    if (oda.davetEdilebilir.some((a) => a.uid === davetEdilecek)) {
      void oda.davetEt(davetEdilecek)
      onDavetEdildi?.()
    } else if (gorunum.uyeler.some((u) => u.uid === davetEdilecek) || oda.bekleyenler.some((b) => b.uid === davetEdilecek)) {
      onDavetEdildi?.()
    }
    // Arkadaş listesi henüz gelmediyse bir sonraki çizimde yeniden denenir.
  }, [davetEdilecek, sahipMi, oda, gorunum.uyeler, onDavetEdildi])

  const ben = gorunum.uyeler.find((u) => u.uid === oda.uid)
  const digerleri = gorunum.uyeler.filter((u) => u.uid !== oda.uid)
  const yerler: Yer[] = [
    ...(ben ? [{ tur: 'uye' as const, uid: ben.uid, ad: ben.kullaniciAdi, ben: true, sahip: ben.uid === gorunum.sahip }] : []),
    ...digerleri.map((u) => ({
      tur: 'uye' as const,
      uid: u.uid,
      ad: u.kullaniciAdi,
      ben: false,
      sahip: u.uid === gorunum.sahip,
      onSec: sahipMi ? () => setSecilenUye({ uid: u.uid, ad: u.kullaniciAdi }) : undefined,
    })),
    ...oda.kopuklar.map((k) => ({
      tur: 'kopuk' as const, uid: k.uid, ad: k.kullaniciAdi, sahip: k.uid === gorunum.sahip,
      onSec: sahipMi ? () => setSecilenUye({ uid: k.uid, ad: k.kullaniciAdi, kopuk: true }) : undefined,
    })),
    ...oda.bekleyenler.map((b) => ({ tur: 'bekleyen' as const, uid: b.uid, ad: b.kullaniciAdi, onSec: sahipMi && cevrimici ? () => setDavetPenceresi(true) : undefined })),
  ].slice(0, ODA_KAPASITESI)
  while (yerler.length < ODA_KAPASITESI) {
    yerler.push({ tur: 'bos', onSec: sahipMi && cevrimici ? () => setDavetPenceresi(true) : undefined })
  }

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
  const onerilebilenSureler = !sahipMi && suruyor
    ? SURELER[sayac.asama].filter(({ deger }) => sureOnerilebilirMi(sayac, deger * 60))
    : []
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

      <p className={cn('-mt-1 h-8 text-center text-[22px] font-extrabold tracking-tight', yayik && 'invisible')} aria-live="polite">
        {yayik ? '' : isliyor ? (sayac.asama === 'mola' ? 'Mola zamanı' : `${calisanSayisi} kişi çalışıyor`) : sayac.durum === 'duraklatildi' ? 'Duraklatıldı' : altYazi === 'mola bitti' ? 'Mola bitti' : 'Tur bitti'}
      </p>

      <Yorunge
        yayik={yayik}
        sayac={
          yayik ? (
            <Sayac
              kalan={kurulum ? dk[asama] * 60 : sayac.kalanSn}
              oran={0}
              mola={kurulum ? asama === 'mola' : sayac.asama === 'mola'}
              boyut={SAAT}
              kalinlik={10}
              altYazi={kurulum ? (asama === 'mola' ? 'Mola' : 'Çalışma') : 'başlamadı'}
              buyuk
            />
          ) : (
            <div role="timer" aria-label="Ortak sayaç">
              <Sayac
                kalan={sayac.kalanSn}
                oran={sayac.toplamSn > 0 ? 1 - sayac.kalanSn / sayac.toplamSn : 0}
                mola={sayac.asama === 'mola'}
                boyut={SAAT}
                kalinlik={10}
                altYazi={altYazi}
                buyuk
              />
            </div>
          )
        }
        yerler={yerler}
      />

      {kurulum && (
        <div className="space-y-2">
          <Segment etiket="Tur" secenekler={ASAMALAR} secili={asama} onSec={setAsama} />
          <Segment etiket="Süre" secenekler={SURELER[asama]} secili={dk[asama]} onSec={(d) => setDk((o) => ({ ...o, [asama]: d }))} />
        </div>
      )}

      {sahipMi && oda.sureOnerileri.length > 0 && (
        <ul aria-label="Süre önerileri" className="space-y-2">
          {oda.sureOnerileri.map((oneri) => {
            const ad = gorunum.uyeler.find((u) => u.uid === oneri.uid)?.kullaniciAdi
              ?? oda.kopuklar.find((u) => u.uid === oneri.uid)?.kullaniciAdi
            return (
              <li key={oneri.kimlik} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card p-3 golge-kart">
                <p className="min-w-0 break-words text-sm font-bold">
                  {ad ? `@${ad}, ` : ''}{oneri.toplamSn / 60} dk öneriyor
                </p>
                <div className="ml-auto flex gap-2">
                  <KucukDugme disabled={oda.mesgul || !cevrimici} onClick={() => void oda.sureOnerisiniYanitla(oneri, false)}>Reddet</KucukDugme>
                  <Buton className="h-11 rounded-[14px] px-3.5 text-sm" disabled={oda.mesgul || !cevrimici} onClick={() => void oda.sureOnerisiniYanitla(oneri, true)}>Kabul et</Buton>
                </div>
              </li>
            )
          })}
        </ul>
      )}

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
        <div className="space-y-2 text-center">
          {sahipAdi && <p className="text-sm font-bold text-muted-foreground">Sayacı @{sahipAdi} yönetiyor</p>}
          {onerilebilenSureler.length > 0 && (
            <KucukDugme disabled={oda.mesgul || !cevrimici} onClick={() => setOneriTuru(sayac.surum)}>Süre öner</KucukDugme>
          )}
        </div>
      )}

      {oneriTuru === sayac.surum && onerilebilenSureler.length > 0 && (
        <SureOnermePenceresi secenekler={onerilebilenSureler} oda={oda} onKapat={() => setOneriTuru(null)} />
      )}
      {davetPenceresi && sahipMi && (
        <AltPencere etiket="Davet et" onKapat={() => setDavetPenceresi(false)}>
          <h2 className="mb-1 px-1 text-[19px] font-extrabold">Davet et</h2>
          <ul>
            {oda.bekleyenler.map((b) => (
              <Kisi
                key={b.uid}
                ad={b.kullaniciAdi}
                uid={b.uid}
                eylem={<KucukDugme disabled={oda.mesgul || !cevrimici} onClick={() => void oda.davetiGeriAl(b.uid)}>Geri al</KucukDugme>}
              >
                Bekleniyor
              </Kisi>
            ))}
            {oda.davetEdilebilir.map((a) => (
              <Kisi
                key={a.uid}
                ad={a.kullaniciAdi}
                uid={a.uid}
                eylem={<KucukDugme disabled={oda.mesgul || !cevrimici} onClick={() => void oda.davetEt(a.uid)}>Davet et</KucukDugme>}
              />
            ))}
          </ul>
          {oda.davetEdilebilir.length === 0 && oda.bekleyenler.length === 0 && !oda.arkadasYok && (
            <p className="px-1 py-4 text-[15px] font-bold text-muted-foreground">Davet edilecek arkadaş kalmadı.</p>
          )}
          {oda.arkadasYok && (
            <Buton
              bicim="hayalet"
              className="mt-1 h-12 w-full text-primary"
              onClick={() => {
                setDavetPenceresi(false)
                if (!odaSurmeliMi(gorunum, sayac)) void oda.kapat()
                onArkadasEkle()
              }}
            >
              Arkadaş ekle
            </Buton>
          )}
        </AltPencere>
      )}
      <Onay
        acik={ayrilOnayi}
        baslik="Odadan ayrılınsın mı?"
        aciklama="Bu tur kaydedilmez."
        onayMetni="Ayrıl"
        onOnayla={ayril}
        onIptal={() => setAyrilOnayi(false)}
      />
      {secilenUye && sahipMi && (
        <UyePenceresi
          ad={secilenUye.ad}
          uid={secilenUye.uid}
          onDevret={secilenUye.kopuk ? undefined : () => {
            void oda.sahipligiDevret(secilenUye.uid)
            setSecilenUye(null)
          }}
          onCikar={() => {
            setCikarmaOnayi(secilenUye)
            setSecilenUye(null)
          }}
          onKapat={() => setSecilenUye(null)}
        />
      )}
      <Onay
        acik={cikarmaOnayi !== null && sahipMi}
        baslik={`@${cikarmaOnayi?.ad ?? ''} odadan çıkarılsın mı?`}
        aciklama="Oda kapanana kadar yeniden katılamaz."
        onayMetni="Odadan çıkar"
        onOnayla={() => {
          if (cikarmaOnayi) void oda.uyeCikar(cikarmaOnayi.uid)
          setCikarmaOnayi(null)
        }}
        onIptal={() => setCikarmaOnayi(null)}
      />
    </div>
  )
}

function SureOnermePenceresi({ secenekler, oda, onKapat }: { secenekler: { deger: number; ad: string }[]; oda: OdaKolu; onKapat: () => void }) {
  const [dakika, setDakika] = useState(secenekler[0]!.deger)
  const secili = secenekler.some((s) => s.deger === dakika) ? dakika : secenekler[0]!.deger
  const cevrimici = useCevrimici()
  return (
    <AltPencere etiket="Süre öner" onKapat={onKapat}>
      <h2 className="mb-3 text-[19px] font-extrabold">Süre öner</h2>
      <Segment etiket="Turun toplam süresi" secenekler={secenekler} secili={secili} onSec={setDakika} />
      {oda.bilgi && <Not tur="tehlike">{oda.bilgi.metin}</Not>}
      <Buton
        className="mt-3 h-[52px] w-full text-base"
        disabled={oda.mesgul || !cevrimici}
        onClick={() => void oda.sureOner(secili).then((gonderildi) => { if (gonderildi) onKapat() })}
      >
        Öneriyi gönder
      </Buton>
    </AltPencere>
  )
}

function UyePenceresi({ ad, uid, onDevret, onCikar, onKapat }: { ad: string; uid: string; onDevret?: () => void; onCikar: () => void; onKapat: () => void }) {
  const cevrimici = useCevrimici()
  return (
    <AltPencere etiket={`@${ad} için oda işlemleri`} onKapat={onKapat}>
      <div className="mb-5 flex items-center gap-3">
        <HarfDairesi ad={ad} uid={uid} className="size-12 text-[19px]" />
        <span className="min-w-0 truncate text-[19px] font-extrabold">@{ad}</span>
      </div>
      {onDevret && (
        <Buton className="h-[54px] w-full rounded-2xl text-base" disabled={!cevrimici} onClick={onDevret}>
          <span className="truncate">Sayacı @{ad} yönetsin</span>
        </Buton>
      )}
      <Buton bicim="hayalet" className="mt-2 h-12 w-full text-danger" disabled={!cevrimici} onClick={onCikar}>
        Odadan çıkar
      </Buton>
    </AltPencere>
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
  uid,
  ben = false,
  children,
  eylem,
  onSec,
}: {
  ad: string
  uid?: string
  ben?: boolean
  children?: ReactNode
  eylem?: ReactNode
  /** Verilirse satır düğmedir: sayacı bu kişiye bırak. */
  onSec?: () => void
}) {
  const ic = (
    <>
      <HarfDairesi ad={ad} uid={uid} ben={ben} className="size-[38px] text-[15px]" />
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

/*
  Yörünge: saat ortada, altı yer çevresinde (Sen altta, sonra üst, sol üst,
  sağ üst, sol alt, sağ alt). Her yer `rotate(θ) translateY(-r) rotate(-θ)`
  ile konumlanıyor; açık ve halka hâlleri aynı fonksiyon listesini taşıdığı
  için tarayıcı açıyı ve yarıçapı ayrı ayrı ara değerliyor: yuvarlaklar düz
  çizgide değil, yay çizerek saatin çevresine sarılıyor. Yalnız transform.
*/
const SAAT = 240
const YER = 52
/** Halkada yerin merkezi: altındaki ad, saatin ilerleme çizgisine değmesin. */
const HALKA_R = 172
/**
 * Açıkken yerler saatten uzakta ve dikeye yakın (yanlara açılsalar ekrandan
 * taşarlardı), saat küçük. Başlayınca saat büyüyor, yerler içeri ve yana
 * süzülüp halkaya oturuyor.
 */
const ACIK_R = 184
const ACIK_KAYMA = 12
const ACIK_OLCEK = 0.72
const ACILAR = [180, 0, -52, 52, -128, 128] as const
const GECIS = 'transform 1000ms cubic-bezier(.22,.8,.24,1)'
const YUKSEKLIK = 2 * (ACIK_R + YER / 2) + 22
/** Yan yerleri en yakın dikeye (üst ya da alt) doğru kaydırır. */
const acikAci = (a: number) => (a === 0 || a === 180 ? a : a + Math.sign(a) * (Math.abs(a) > 90 ? ACIK_KAYMA : -ACIK_KAYMA))

type Yer =
  | { tur: 'uye'; uid: string; ad: string; ben: boolean; sahip: boolean; onSec?: () => void }
  | { tur: 'bekleyen'; uid: string; ad: string; onSec?: () => void }
  /** Bağlantısı koptu; `KOPUK_BEKLEME_MS` içinde dönmezse odadan çıkarılır. */
  | { tur: 'kopuk'; uid: string; ad: string; sahip: boolean; onSec?: () => void }
  | { tur: 'bos'; onSec?: () => void }

function Yorunge({ yayik, sayac, yerler }: { yayik: boolean; sayac: ReactNode; yerler: readonly Yer[] }) {
  return (
    <div className="relative mx-auto w-full" style={{ height: YUKSEKLIK }}>
      <div
        className="absolute top-1/2 left-1/2 motion-reduce:transition-none!"
        style={{
          marginLeft: -SAAT / 2,
          marginTop: -SAAT / 2 - 11,
          transform: `scale(${yayik ? ACIK_OLCEK : 1})`,
          transition: GECIS,
        }}
      >
        {sayac}
      </div>
      <ul aria-label="Odadakiler">
        {yerler.map((y, i) => {
          const aci = yayik ? acikAci(ACILAR[i]!) : ACILAR[i]!
          return (
            <li
              key={y.tur === 'bos' ? `bos-${i}` : y.uid}
              className="absolute top-1/2 left-1/2 motion-reduce:transition-none!"
              style={{
                marginLeft: -YER / 2,
                marginTop: -YER / 2 - 11,
                transform: `rotate(${aci}deg) translateY(${-(yayik ? ACIK_R : HALKA_R)}px) rotate(${-aci}deg)`,
                transition: GECIS,
              }}
            >
              <YerDairesi yer={y} />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function YerDairesi({ yer }: { yer: Yer }) {
  const etiket =
    yer.tur === 'bos'
      ? 'Davet et'
      : yer.tur === 'bekleyen'
        ? 'Bekleniyor'
        : yer.tur === 'kopuk'
          ? 'Bağlantısı koptu'
          : yer.ben
            ? 'Sen'
            : `@${yer.ad}`
  const daire =
    yer.tur === 'bos' ? (
      <span className="grid size-[52px] place-items-center rounded-full border-2 border-dashed border-border bg-background text-primary">
        {yer.onSec && <Plus size={22} strokeWidth={2.6} aria-hidden />}
      </span>
    ) : yer.tur === 'bekleyen' ? (
      <span className="grid size-[52px] place-items-center rounded-full border-2 border-dashed border-border bg-background text-[20px] font-extrabold text-muted-foreground">
        {yer.ad.charAt(0).toUpperCase()}
      </span>
    ) : yer.tur === 'kopuk' ? (
      // Üyeyle aynı daire; halka kırmızı (kullanıcı istedi, 2026-12-11).
      <span className="relative block">
        <HarfDairesi ad={yer.ad} uid={yer.uid} className="size-[52px] border-[2.5px] border-danger bg-background text-[20px]" />
        {yer.sahip && (
          <span className="absolute -top-1 -right-1 grid size-[22px] place-items-center rounded-full bg-ters text-ters-yazi" title="Sayacı yönetiyor">
            <Timer size={13} strokeWidth={2.6} aria-hidden />
          </span>
        )}
      </span>
    ) : (
      <span className="relative block">
        <HarfDairesi ad={yer.ad} uid={yer.uid} ben={yer.ben} className="size-[52px] border-[2.5px] border-primary bg-background text-[20px]" />
        {yer.sahip && (
          <span className="absolute -top-1 -right-1 grid size-[22px] place-items-center rounded-full bg-ters text-ters-yazi" title="Sayacı yönetiyor">
            <Timer size={13} strokeWidth={2.6} aria-hidden />
          </span>
        )}
      </span>
    )
  const sozu =
    yer.tur === 'bos'
      ? yer.onSec
        ? 'Davet et'
        : 'Boş yer'
      : yer.tur === 'bekleyen'
        ? `@${yer.ad}, davet bekleniyor`
        : yer.tur === 'kopuk'
          ? `@${yer.ad}, bağlantısı koptu`
          : `${yer.ben ? 'Sen' : `@${yer.ad}`}${yer.sahip ? ', sayacı yönetiyor' : ''}`
  const ic = (
    <>
      {daire}
      <span
        className={cn(
          'mt-1 block w-[76px] -mx-3 text-center text-xs font-extrabold',
          yer.tur !== 'kopuk' && 'truncate',
          yer.tur === 'bos' && !yer.onSec ? 'invisible' : 'text-muted-foreground',
          yer.tur === 'uye' && 'text-foreground',
          // İki satır: "Bağlantısı / koptu" tek satıra sığmıyor.
          yer.tur === 'kopuk' && 'leading-tight text-danger',
        )}
      >
        {etiket}
      </span>
    </>
  )
  return yer.onSec ? (
    <button type="button" aria-label={sozu} aria-haspopup="dialog" onClick={yer.onSec} className="flex flex-col items-center transition active:opacity-70">
      {ic}
    </button>
  ) : (
    <div role="group" aria-label={sozu} className={cn('flex flex-col items-center', yer.tur === 'bos' && 'opacity-50')}>
      {ic}
    </div>
  )
}
