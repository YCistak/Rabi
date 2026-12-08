'use client'

/**
 * Çevrimiçi → Arkadaşlar (Faz 2; Çalışma Odası Faz 3'te alt kart olarak eklendi): kullanıcı adı seçimi, kodum, kodla ekle,
 * istekler, liste, arkadaş kartı ve arkadaşlar arası haftalık sıralama.
 *
 * Yeni mekanik yok: avatar yok (kullanıcı adı + rozet sayısı + istatistikler),
 * genel sıralama yok (yalnız arkadaşlar), sohbet ve serbest metin yok
 * (şikâyet sebebi sabit seçenek). Soru Takibi elle girildiği için kartta
 * "elle girildi" notu durur. Mantık `lib/bulut/arkadas*` altında; burası çizer.
 */

import { useEffect, useState } from 'react'
import { Ban, Check, Copy, Flag, RefreshCw, UserMinus, UserPlus, X } from 'lucide-react'
import { Alan, Buton, Cip, Etiket, Kart, Not, Onay } from '@/components/ui'
import { CalismaOdasiKarti } from '@/components/ekranlar/calisma-odasi'
import { useArkadas, type ArkadasKolu } from '@/lib/bulut/arkadas-kolu'
import { adDegisimiKalanMs, kullaniciAdiniDogrula } from '@/lib/bulut/arkadas/kullanici-adi'
import { kodGoster, kodNormallestir } from '@/lib/bulut/arkadas/kod'
import { METRIK_ADLARI, haftalikToplamlar, type Metrik } from '@/lib/bulut/arkadas/ozet-hesap'
import type { HaftalikOzet } from '@/lib/bulut/arayuzler/arkadas'
import type { KimlikKolu } from '@/lib/bulut/kimlik-kolu'
import { ARKADAS_EN_COK, type SikayetSebebi } from '@/lib/bulut/sozlesme/arkadas-yollar'
import { OYUNLAR } from '@/lib/oyunlar/tanim'
import type { PomodoroSeans } from '@/lib/types'
import { dakikaYaz, tamYaz } from '@/lib/ozet'

type Sekme = 'siralama' | 'arkadaslar' | 'istekler' | 'ekle'

const METRIKLER: Metrik[] = ['soru', 'pomodoro', 'oyun', 'seri', 'rozet']

const SEBEP_ADLARI: Record<SikayetSebebi, string> = {
  rahatsiz: 'Rahatsız edici',
  sahte: 'Sahte hesap',
  uygunsuz_ad: 'Uygunsuz kullanıcı adı',
  diger: 'Diğer',
}

const oyunAdi = (id: string) => OYUNLAR.find((o) => o.id === id)?.ad ?? id

/** Çevrimiçi ekranının Arkadaşlar bölümü; yalnız giriş + rıza varken çizilir. */
export function ArkadaslarBolumu({
  kimlik,
  onSeansBitti,
}: {
  kimlik: KimlikKolu
  /** Çalışma Odası'nda biten çalışma turu (yerel pomodoro geçmişine eklenir). */
  onSeansBitti: (seans: PomodoroSeans) => void
}) {
  const ark = useArkadas(kimlik)
  const [sekme, setSekme] = useState<Sekme>('siralama')

  if (!ark.kullanilabilir) {
    return (
      <Kart className="space-y-2">
        <div className="text-[15px] font-bold">Arkadaşlar</div>
        {ark.bilgi ? (
          <Not tur="uyari">{ark.bilgi.metin}</Not>
        ) : (
          <Not tur="uyari">
            Arkadaş özellikleri için e-postanı doğrulaman gerekiyor. Doğruladıktan sonra yukarıdaki “Doğruladım”a dokun.
          </Not>
        )}
      </Kart>
    )
  }
  if (ark.profil === undefined) {
    return (
      <Kart>
        <Not>Yükleniyor…</Not>
      </Kart>
    )
  }
  // Rıza sonrası, arkadaş özelliklerinden önce zorunlu adım.
  if (ark.profil === null) return <AdKarti ark={ark} ilk />

  return (
    <div className="space-y-3">
      <Kart className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-[15px] font-bold">Arkadaşlar</div>
          <div className="text-sm font-semibold text-muted-foreground">@{ark.profil.kullaniciAdi}</div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Arkadaş bölümleri">
          <Cip secili={sekme === 'siralama'} onClick={() => setSekme('siralama')}>
            Sıralama
          </Cip>
          <Cip secili={sekme === 'arkadaslar'} onClick={() => setSekme('arkadaslar')}>
            Arkadaşlar ({ark.arkadaslar.length})
          </Cip>
          <Cip secili={sekme === 'istekler'} onClick={() => setSekme('istekler')}>
            İstekler{ark.istekler.length > 0 ? ` (${ark.istekler.length})` : ''}
          </Cip>
          <Cip secili={sekme === 'ekle'} onClick={() => setSekme('ekle')}>
            Ekle
          </Cip>
        </div>

        {ark.bilgi && <Not tur={ark.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{ark.bilgi.metin}</Not>}

        {sekme === 'siralama' && <SiralamaSekmesi ark={ark} />}
        {sekme === 'arkadaslar' && <ListeSekmesi ark={ark} />}
        {sekme === 'istekler' && <IsteklerSekmesi ark={ark} />}
        {sekme === 'ekle' && <EkleSekmesi ark={ark} />}

        <Buton bicim="hayalet" className="w-full" disabled={ark.yukleniyor || ark.mesgul} onClick={() => void ark.yenile()}>
          <RefreshCw size={16} aria-hidden />
          {ark.yukleniyor ? 'Yükleniyor…' : 'Yenile'}
        </Buton>
      </Kart>

      <CalismaOdasiKarti uid={kimlik.kullanici?.uid ?? null} ark={ark} onSeansBitti={onSeansBitti} />

      <AdKarti ark={ark} />
    </div>
  )
}

/** Kullanıcı adı seçimi (ilk kurulumda zorunlu) ve değiştirme. */
function AdKarti({ ark, ilk = false }: { ark: ArkadasKolu; ilk?: boolean }) {
  const [acik, setAcik] = useState(ilk)
  const [ad, setAd] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const profil = ark.profil

  const sonuc = ad.trim() === '' ? null : kullaniciAdiniDogrula(ad)
  const kalan = profil ? adDegisimiKalanMs(profil.adDegisim, Date.now()) : 0
  const kalanGun = Math.ceil(kalan / 86_400_000)
  const ayni = sonuc?.tamam && profil?.kullaniciAdi === sonuc.ad

  async function kaydet() {
    if (!sonuc?.tamam || ark.mesgul) return
    setHata(null)
    const h = await ark.adKoy(ad)
    if (h) setHata(h)
    else {
      setAd('')
      setAcik(false)
    }
  }

  if (!ilk && !acik) {
    return (
      <Kart className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-sm text-muted-foreground">Kullanıcı adın</div>
          <div className="text-[15px] font-bold">@{profil?.kullaniciAdi}</div>
        </div>
        {kalan > 0 ? (
          <Not>Adını {kalanGun} gün sonra değiştirebilirsin.</Not>
        ) : (
          <Buton bicim="ikincil" className="w-full" onClick={() => setAcik(true)}>
            Kullanıcı adını değiştir
          </Buton>
        )}
      </Kart>
    )
  }

  return (
    <Kart className="space-y-3">
      <div className="text-[15px] font-bold">{ilk ? 'Bir kullanıcı adı seç' : 'Kullanıcı adını değiştir'}</div>
      {ilk && (
        <Not>
          Arkadaşların seni bu adla görür. Gerçek adını, telefon numaranı ya da başka kişisel bilgini yazma.
          Yalnız arkadaşların görür; sohbet ve serbest mesaj yok.
        </Not>
      )}
      <div>
        <Etiket htmlFor="arkadas-ad">Kullanıcı adı</Etiket>
        <Alan
          id="arkadas-ad"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={40}
          placeholder="ör. matematik_kurdu"
          value={ad}
          onChange={(o) => {
            setAd(o.target.value)
            setHata(null)
          }}
        />
        <div className="mt-1 text-[11.5px] font-medium text-muted-foreground">
          3–20 karakter: harf, rakam, alt çizgi (_) ve nokta (.). Türkçe harfler sadeleşir (ç→c, ğ→g…).
        </div>
        {sonuc?.tamam && sonuc.ad !== ad.trim() && (
          <div className="mt-1 text-[12px] font-semibold">
            Adın şöyle kaydedilir: <span className="rakam">{sonuc.ad}</span>
          </div>
        )}
        {sonuc && !sonuc.tamam && <div className="mt-1 text-[12px] font-semibold text-danger">{sonuc.mesaj}</div>}
      </div>
      {hata && <Not tur="tehlike">{hata}</Not>}
      {!ilk && <Not>Adını sık değiştiremezsin: değiştirdikten sonra 7 gün beklemen gerekir. Eski adın başkasına açılır.</Not>}
      <div className="flex gap-2">
        {!ilk && (
          <Buton bicim="ikincil" className="flex-1" disabled={ark.mesgul} onClick={() => setAcik(false)}>
            Vazgeç
          </Buton>
        )}
        <Buton className="flex-1" disabled={!sonuc?.tamam || ayni || ark.mesgul} onClick={() => void kaydet()}>
          {ark.mesgul ? 'Bekle…' : 'Kaydet'}
        </Buton>
      </div>
    </Kart>
  )
}

function SiralamaSekmesi({ ark }: { ark: ArkadasKolu }) {
  const [acik, setAcik] = useState<string | null>(null)
  const yalnizBen = ark.arkadaslar.length === 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Hafta">
        <Cip secili={ark.hafta === 'bu'} onClick={() => ark.haftayiSec('bu')}>
          Bu hafta
        </Cip>
        <Cip secili={ark.hafta === 'gecen'} onClick={() => ark.haftayiSec('gecen')}>
          Geçen hafta
        </Cip>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Sıralama ölçüsü">
        {METRIKLER.map((m) => (
          <Cip key={m} secili={ark.metrik === m} onClick={() => ark.metrigiSec(m)}>
            {METRIK_ADLARI[m]}
          </Cip>
        ))}
      </div>

      {yalnizBen ? (
        <Not>Sıralama arkadaşlar arasındadır. “Ekle” bölümünden arkadaşının koduyla onu ekle.</Not>
      ) : ark.siralama.length === 0 ? (
        <Not>{ark.yukleniyor ? 'Yükleniyor…' : 'Bu hafta için henüz veri yok.'}</Not>
      ) : (
        <ol className="space-y-1.5">
          {ark.siralama.map((s) => (
            <li key={s.ozet.uid}>
              <button
                type="button"
                aria-expanded={acik === s.ozet.uid}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition active:brightness-95 ${
                  s.ben ? 'bg-primary-dolu/12' : 'bg-muted/60'
                }`}
                onClick={() => setAcik(acik === s.ozet.uid ? null : s.ozet.uid)}
              >
                <span className="rakam w-6 text-center text-[15px] font-bold text-muted-foreground">{s.sira}</span>
                <span className="min-w-0 flex-1 truncate text-[15px] font-bold">
                  {s.ozet.kullaniciAdi}
                  {s.ben && <span className="ml-1.5 text-xs font-semibold text-muted-foreground">sen</span>}
                </span>
                <span className="rakam text-[15px] font-bold">{tamYaz(s.deger)}</span>
              </button>
              {acik === s.ozet.uid && <KartGovdesi ozet={s.ozet} ben={s.ben} ark={ark} />}
            </li>
          ))}
        </ol>
      )}
      {ark.ozetsiz.length > 0 && !yalnizBen && (
        <Not>
          Bu hafta veri paylaşmayanlar: {ark.ozetsiz.map((a) => a.kullaniciAdi).join(', ')}.
        </Not>
      )}
      <Not>Soru Takibi sayıları elle girildiği için olduğu gibi katılır. Sıralama yalnız arkadaşlar arasındadır.</Not>
    </div>
  )
}

/** Arkadaş kartı: kullanıcı adı + rozet sayısı + istatistikler (avatar yok). */
function KartGovdesi({ ozet, ben, ark }: { ozet: HaftalikOzet; ben: boolean; ark: ArkadasKolu }) {
  const t = haftalikToplamlar(ozet)
  const [sikayet, setSikayet] = useState(false)
  const [engelOnayi, setEngelOnayi] = useState(false)

  return (
    <div className="mt-1.5 space-y-2 rounded-xl border border-border bg-card p-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[15px] font-bold">@{ozet.kullaniciAdi}</div>
        <div className="text-sm font-semibold text-muted-foreground">
          <span className="rakam">{ozet.rozetSayisi}</span> rozet
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <Satir ad="Soru Takibi (elle)" deger={tamYaz(t.soruTakip)} />
        <Satir ad="Soru Bankası" deger={tamYaz(t.soruBanka)} />
        <Satir ad="Oyunda cevap" deger={tamYaz(t.oyunSoru)} />
        <Satir ad="Oyun turu" deger={tamYaz(t.oyunTur)} />
        <Satir ad="Pomodoro" deger={`${dakikaYaz(t.pomodoroDk)} · ${t.pomodoroAdet} seans`} />
        <Satir ad="Seri" deger={`${ozet.seri} gün`} />
      </dl>
      {ozet.rekorlar.length > 0 && (
        <div className="text-sm">
          <div className="mb-0.5 font-medium text-muted-foreground">Mini oyun rekorları</div>
          <ul className="space-y-0.5">
            {ozet.rekorlar.map((r) => (
              <li key={r.oyun} className="flex justify-between gap-2">
                <span className="truncate">{oyunAdi(r.oyun)}</span>
                <span className="rakam font-bold">{r.dogru}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!ben && (
        <ArkadasIslemleri
          ark={ark}
          uid={ozet.uid}
          ad={ozet.kullaniciAdi}
          sikayet={sikayet}
          setSikayet={setSikayet}
          engelOnayi={engelOnayi}
          setEngelOnayi={setEngelOnayi}
        />
      )}
    </div>
  )
}

function Satir({ ad, deger }: { ad: string; deger: string }) {
  return (
    <div className="contents">
      <dt className="text-muted-foreground">{ad}</dt>
      <dd className="rakam text-right font-semibold">{deger}</dd>
    </div>
  )
}

/** Çıkar / engelle / şikâyet: sebep sabit seçenek, serbest metin yok. */
function ArkadasIslemleri({
  ark,
  uid,
  ad,
  sikayet,
  setSikayet,
  engelOnayi,
  setEngelOnayi,
}: {
  ark: ArkadasKolu
  uid: string
  ad: string
  sikayet: boolean
  setSikayet: (b: boolean) => void
  engelOnayi: boolean
  setEngelOnayi: (b: boolean) => void
}) {
  const [cikarOnayi, setCikarOnayi] = useState(false)
  return (
    <div className="space-y-2 border-t border-border pt-2">
      <div className="flex flex-wrap gap-2">
        <Buton bicim="ikincil" boy="kucuk" disabled={ark.mesgul} onClick={() => setCikarOnayi(true)}>
          <UserMinus size={14} aria-hidden />
          Çıkar
        </Buton>
        <Buton bicim="ikincil" boy="kucuk" disabled={ark.mesgul} onClick={() => setEngelOnayi(true)}>
          <Ban size={14} aria-hidden />
          Engelle
        </Buton>
        <Buton bicim="ikincil" boy="kucuk" disabled={ark.mesgul} onClick={() => setSikayet(!sikayet)}>
          <Flag size={14} aria-hidden />
          Şikâyet et
        </Buton>
      </div>
      {sikayet && (
        <div className="space-y-1.5">
          <div className="text-sm text-muted-foreground">Şikâyet nedeni:</div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SEBEP_ADLARI) as SikayetSebebi[]).map((s) => (
              <Cip
                key={s}
                disabled={ark.mesgul}
                onClick={() => {
                  setSikayet(false)
                  void ark.sikayetEt(uid, s)
                }}
              >
                {SEBEP_ADLARI[s]}
              </Cip>
            ))}
          </div>
        </div>
      )}
      <Onay
        acik={cikarOnayi}
        baslik={`${ad} arkadaşlıktan çıkarılsın mı?`}
        aciklama="Karşılıklı arkadaşlık biter; ikiniz de birbirinizin istatistiğini göremezsiniz. İstersen sonra tekrar ekleyebilirsin."
        onayMetni="Çıkar"
        onOnayla={() => {
          setCikarOnayi(false)
          void ark.cikar(uid)
        }}
        onIptal={() => setCikarOnayi(false)}
      />
      <Onay
        acik={engelOnayi}
        baslik={`${ad} engellensin mi?`}
        aciklama="Arkadaşlık biter, bekleyen istekler silinir. Bu kişi sana yeniden istek gönderemez ve istatistiğini göremez. Engeli Ekle bölümünden kaldırabilirsin."
        onayMetni="Engelle"
        onOnayla={() => {
          setEngelOnayi(false)
          void ark.engelle(uid, ad)
        }}
        onIptal={() => setEngelOnayi(false)}
      />
    </div>
  )
}

function ListeSekmesi({ ark }: { ark: ArkadasKolu }) {
  const [acik, setAcik] = useState<string | null>(null)
  if (ark.arkadaslar.length === 0) return <Not>Henüz arkadaşın yok. “Ekle” bölümünden kodla arkadaş ekleyebilirsin.</Not>
  return (
    <ul className="space-y-1.5">
      {ark.arkadaslar.map((a) => {
        const ozet = ark.ozetler.get(a.uid)
        return (
          <li key={a.uid}>
            <button
              type="button"
              aria-expanded={acik === a.uid}
              className="flex w-full items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2.5 text-left transition active:brightness-95"
              onClick={() => setAcik(acik === a.uid ? null : a.uid)}
            >
              <span className="min-w-0 truncate text-[15px] font-bold">{ozet?.kullaniciAdi ?? a.kullaniciAdi}</span>
              <span className="text-sm text-muted-foreground">
                {ozet ? (
                  <>
                    <span className="rakam">{ozet.rozetSayisi}</span> rozet
                  </>
                ) : (
                  'bu hafta veri yok'
                )}
              </span>
            </button>
            {acik === a.uid &&
              (ozet ? (
                <KartGovdesi ozet={ozet} ben={false} ark={ark} />
              ) : (
                <KartOzetsiz ark={ark} uid={a.uid} ad={a.kullaniciAdi} />
              ))}
          </li>
        )
      })}
    </ul>
  )
}

/** Seçili haftada özeti olmayan arkadaş: yalnız işlemler. */
function KartOzetsiz({ ark, uid, ad }: { ark: ArkadasKolu; uid: string; ad: string }) {
  const [sikayet, setSikayet] = useState(false)
  const [engelOnayi, setEngelOnayi] = useState(false)
  return (
    <div className="mt-1.5 space-y-2 rounded-xl border border-border bg-card p-3">
      <div className="text-[15px] font-bold">@{ad}</div>
      <div className="text-sm text-muted-foreground">Bu hafta için paylaşılmış istatistik yok.</div>
      <ArkadasIslemleri ark={ark} uid={uid} ad={ad} sikayet={sikayet} setSikayet={setSikayet} engelOnayi={engelOnayi} setEngelOnayi={setEngelOnayi} />
    </div>
  )
}

function IsteklerSekmesi({ ark }: { ark: ArkadasKolu }) {
  if (ark.istekler.length === 0) return <Not>Bekleyen arkadaşlık isteği yok.</Not>
  return (
    <ul className="space-y-2">
      {ark.istekler.map((i) => (
        <li key={i.uid} className="space-y-2 rounded-xl bg-muted/60 p-3">
          <div className="text-[15px] font-bold">@{i.kullaniciAdi}</div>
          <div className="text-sm text-muted-foreground">Seni arkadaş olarak eklemek istiyor.</div>
          <div className="flex flex-wrap gap-2">
            <Buton boy="kucuk" disabled={ark.mesgul} onClick={() => void ark.yanitla(i.uid, true)}>
              <Check size={14} aria-hidden />
              Kabul et
            </Buton>
            <Buton bicim="ikincil" boy="kucuk" disabled={ark.mesgul} onClick={() => void ark.yanitla(i.uid, false)}>
              <X size={14} aria-hidden />
              Reddet
            </Buton>
            <Buton bicim="ikincil" boy="kucuk" disabled={ark.mesgul} onClick={() => void ark.engelle(i.uid, i.kullaniciAdi)}>
              <Ban size={14} aria-hidden />
              Engelle
            </Buton>
          </div>
        </li>
      ))}
    </ul>
  )
}

function EkleSekmesi({ ark }: { ark: ArkadasKolu }) {
  const [kod, setKod] = useState('')
  const [sonuc, setSonuc] = useState<{ tur: 'bilgi' | 'hata'; metin: string } | null>(null)
  const [kopyalandi, setKopyalandi] = useState(false)
  const [engelAcik, setEngelAcik] = useState(false)
  const gecerli = kodNormallestir(kod) !== null
  const dolu = ark.arkadaslar.length >= ARKADAS_EN_COK

  async function gonder() {
    if (!gecerli || ark.mesgul) return
    setSonuc(null)
    const h = await ark.kodlaEkle(kod)
    if (h) setSonuc({ tur: 'hata', metin: h })
    else {
      setKod('')
      setSonuc({ tur: 'bilgi', metin: 'İstek gönderildi. Kabul edince arkadaş olursunuz.' })
    }
  }

  async function kopyala() {
    if (!ark.profil) return
    try {
      await navigator.clipboard.writeText(kodGoster(ark.profil.kod))
      setKopyalandi(true)
      setTimeout(() => setKopyalandi(false), 2000)
    } catch {
      // Pano kapalıysa kod ekranda zaten görünüyor.
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-sm font-medium text-muted-foreground">Arkadaş kodum</div>
        <div className="flex items-center gap-2">
          <div className="rakam flex-1 rounded-xl bg-muted px-3 py-2.5 text-center text-[22px] font-extrabold tracking-[0.15em]">
            {ark.profil ? kodGoster(ark.profil.kod) : '—'}
          </div>
          <Buton bicim="ikincil" aria-label="Kodu kopyala" onClick={() => void kopyala()}>
            <Copy size={16} aria-hidden />
            {kopyalandi ? 'Kopyalandı' : 'Kopyala'}
          </Buton>
        </div>
        <Not>Arkadaşın bu kodu girerek sana istek gönderir. Kodu yalnız tanıdığın kişilerle paylaş.</Not>
      </div>

      <div className="space-y-2">
        <Etiket htmlFor="arkadas-kod">Arkadaşının kodu</Etiket>
        <Alan
          id="arkadas-kod"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={12}
          placeholder="ABCD-2345"
          value={kod}
          onChange={(o) => {
            setKod(o.target.value)
            setSonuc(null)
          }}
        />
        <Buton className="w-full" disabled={!gecerli || ark.mesgul || dolu} onClick={() => void gonder()}>
          <UserPlus size={16} aria-hidden />
          {ark.mesgul ? 'Bekle…' : 'İstek gönder'}
        </Buton>
        {dolu && <Not tur="uyari">En çok {ARKADAS_EN_COK} arkadaşın olabilir.</Not>}
        {sonuc && <Not tur={sonuc.tur === 'hata' ? 'tehlike' : 'bilgi'}>{sonuc.metin}</Not>}
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        <Buton
          bicim="hayalet"
          className="w-full"
          onClick={() => {
            setEngelAcik((a) => !a)
          }}
        >
          Engellediklerim
        </Buton>
        {engelAcik && <EngellenenlerListesi ark={ark} />}
      </div>
    </div>
  )
}

function EngellenenlerListesi({ ark }: { ark: ArkadasKolu }) {
  // Liste yalnız açılınca okunur (Spark okuma bütçesi).
  const { engelleriYukle } = ark
  useEffect(() => {
    void engelleriYukle()
  }, [engelleriYukle])
  if (ark.engellenenler.length === 0) return <Not>Engellediğin kimse yok.</Not>
  return (
    <ul className="space-y-1.5">
      {ark.engellenenler.map((e) => (
        <li key={e.uid} className="flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2">
          <span className="min-w-0 truncate text-[15px] font-bold">@{e.kullaniciAdi}</span>
          <Buton bicim="ikincil" boy="kucuk" disabled={ark.mesgul} onClick={() => void ark.engeliKaldir(e.uid)}>
            Engeli kaldır
          </Buton>
        </li>
      ))}
    </ul>
  )
}
