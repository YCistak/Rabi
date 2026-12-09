'use client'

/**
 * Çevrimiçi / Giriş — Ayarlar'dan açılan ekran (yalnız derleme bayrağı açıkken).
 *
 * Hesap: Google, Apple (yalnız iOS), e-posta/şifre (Giriş yap / Hesap aç), şifremi unuttum, e-posta doğrulama, çıkış, hesabı sil. Giriş
 * tek başına veri göndermez. Sıra: doğrulama (yalnız e-posta hesabı) → yaş +
 * açık rıza → kullanıcı adı (yoksa ilk sorulan) → hesap kartı (ad, otomatik
 * yedek durumu), Arkadaşlar + Çalışma Odası, en altta sakin çıkış / hesabı sil.
 * Görsel dil (kullanıcı istedi, 2026-12-09): uzun açıklama yok, bilgi bir kez,
 * tek birincil eylem; tehlikeli eylem geri planda.
 */

import { useState, type ReactNode } from 'react'
import { Rabi } from '@/components/maskot/rabi'
import { Cloud, LogIn, LogOut, Trash2 } from 'lucide-react'
import { ArkadaslarBolumu, KullaniciAdiDegistir } from '@/components/ekranlar/arkadaslar'
import { KullaniciAdiAdimi, RabiBalonu } from '@/components/ekranlar/kullanici-adi-adimi'
import { Alan, BaslikSatiri, Buton, Cip, Etiket, Kart, Not, Onay, SecimSatiri } from '@/components/ui'
import { useArkadas } from '@/lib/bulut/arkadas-kolu'
import { useKimlik, type KimlikKolu } from '@/lib/bulut/kimlik-kolu'
import { RIZA_METINLERI, YAS_SECENEKLERI, type YasSecimi } from '@/lib/bulut/riza'
import { useYedekleme } from '@/lib/bulut/yedek-kolu'
import type { PomodoroSeans } from '@/lib/types'

/** Kayıtta kısa parola yazılmasın diye istemci kontrolü (Firebase ilkesi ayrıca konsolda). */
const PAROLA_EN_AZ = 8

const SAGLAYICI_ADI = { google: 'Google', apple: 'Apple', eposta: 'E-posta' } as const

export function CevrimiciEkrani({ ad, onSeansBitti }: {
  /** Ayarlar'daki ad: kullanıcı adı adımında "Ben sana … diyorum" ve öneri için. */
  ad: string
  onSeansBitti: (seans: PomodoroSeans) => void
}) {
  const kimlik = useKimlik()

  return (
    <div>
      <BaslikSatiri baslik="Çevrimiçi" />
      {!kimlik.hazir ? (
        <Not>Yükleniyor…</Not>
      ) : kimlik.kullanilamiyor ? (
        <Not tur="uyari">Çevrimiçi özellikler bu sürümde kapalı.</Not>
      ) : kimlik.kullanici && !kimlik.cevrimiciKullanilabilir ? (
        <DogrulamaKarti kimlik={kimlik} />
      ) : kimlik.kullanici && !kimlik.rizaVar ? (
        <RizaKarti kimlik={kimlik} />
      ) : kimlik.kullanici ? (
        <GirisliGorunum kimlik={kimlik} ad={ad} onSeansBitti={onSeansBitti} />
      ) : (
        <GirisKarti kimlik={kimlik} />
      )}
    </div>
  )
}

function Bilgi({ kimlik }: { kimlik: KimlikKolu }) {
  if (!kimlik.bilgi) return null
  return <Not tur={kimlik.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{kimlik.bilgi.metin}</Not>
}

export function GirisKarti({ kimlik, yalnizEposta = false, ust }: { kimlik: KimlikKolu; yalnizEposta?: boolean; ust?: (kayit: boolean) => ReactNode }) {
  const [kayit, setKayit] = useState(false)
  const [eposta, setEposta] = useState('')
  const [parola, setParola] = useState('')

  const epostaGecerli = eposta.trim().includes('@')
  const parolaGecerli = parola.length >= PAROLA_EN_AZ
  // Kısa parola uyarısı yalnız yazmaya başlandıktan sonra (boş kutuya azar yok).
  const parolaUyarisi = kayit && parola.length > 0 && !parolaGecerli ? `Parola en az ${PAROLA_EN_AZ} karakter olmalı.` : null

  function gonder() {
    if (!epostaGecerli || !parolaGecerli || kimlik.mesgul) return
    void (kayit ? kimlik.epostaIleKayitOl(eposta, parola) : kimlik.epostaIleGir(eposta, parola))
  }

  return (
    <>
      {ust?.(kayit)}
    <Kart className={yalnizEposta ? 'space-y-4 rounded-[22px]' : 'space-y-3'}>
      {kimlik.yasReddi && (
        <Not tur="uyari">
          {kimlik.yasReddi === 'silindi'
            ? RIZA_METINLERI.yasRetSilindi
            : kimlik.yasReddi === 'silinemedi'
              ? RIZA_METINLERI.yasRetSilinemedi
              : RIZA_METINLERI.yasRet}
        </Not>
      )}
      {!yalnizEposta && <div className="space-y-2">
        <Buton bicim="ikincil" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.googleIleGir()}>
          <LogIn size={16} aria-hidden />
          Google ile devam et
        </Buton>
        {kimlik.appleVar && (
          <Buton bicim="ikincil" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.appleIleGir()}>
            <LogIn size={16} aria-hidden />
            Apple ile devam et
          </Buton>
        )}
      </div>}

      {!yalnizEposta && <div className="flex flex-wrap gap-2" role="group" aria-label="E-posta ile">
        <Cip secili={!kayit} onClick={() => setKayit(false)}>
          Giriş yap
        </Cip>
        <Cip secili={kayit} onClick={() => setKayit(true)}>
          Hesap aç
        </Cip>
      </div>}

      <div className="space-y-2">
        <div>
          <Etiket htmlFor="cevrimici-eposta">E-posta</Etiket>
          <Alan
            id="cevrimici-eposta"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            placeholder={yalnizEposta ? 'ornek@eposta.com' : undefined}
            value={eposta}
            onChange={(o) => setEposta(o.target.value)}
          />
        </div>
        <div>
          <Etiket htmlFor="cevrimici-parola">Parola</Etiket>
          <Alan
            id="cevrimici-parola"
            type="password"
            autoComplete={kayit ? 'new-password' : 'current-password'}
            placeholder={yalnizEposta ? 'Şifreni yaz' : undefined}
            value={parola}
            onChange={(o) => setParola(o.target.value)}
          />
          {parolaUyarisi && <div className="mt-1 text-[11.5px] font-medium text-muted-foreground">{parolaUyarisi}</div>}
        </div>
      </div>

      <Buton className="w-full" disabled={!epostaGecerli || !parolaGecerli || kimlik.mesgul} onClick={gonder}>
        {kimlik.mesgul ? 'Bekle…' : kayit ? 'Hesap aç' : 'Giriş yap'}
      </Buton>

      {!kayit && (
        <Buton
          bicim="hayalet"
          className="w-full"
          disabled={!epostaGecerli || kimlik.mesgul}
          onClick={() => void kimlik.sifreSifirla(eposta)}
        >
          Şifremi unuttum
        </Buton>
      )}

      {yalnizEposta && (
        <p className="flex flex-wrap items-center justify-center text-center text-[13px] font-medium text-muted-foreground">
          {kayit ? 'Zaten hesabın var mı?' : 'Hesabın yok mu?'}
          <Buton type="button" bicim="hayalet" className="h-11 px-2 text-[13px] text-primary underline underline-offset-4"
            disabled={kimlik.mesgul} onClick={() => { setKayit((deger) => !deger); setParola('') }}>
            {kayit ? 'Giriş yap' : 'Hesap oluştur'}
          </Buton>
        </p>
      )}

      <Bilgi kimlik={kimlik} />
      {!yalnizEposta && <Not>
        Giriş yapmak verini buluta göndermez; yalnızca hesabını açar. E-posta adresin arkadaşlarına
        görünmez.
      </Not>}
    </Kart>
    </>
  )
}

/** Giriş sonrası tek seferlik yaş + veli bilgilendirme + KVKK açık rıza ekranı. */
export function RizaKarti({ kimlik, baslikGoster = true }: {
  kimlik: KimlikKolu
  /** Kurulumda sayfa başlığı kartın dışında ("Yaş ve gizlilik"); iki başlık olmasın. */
  baslikGoster?: boolean
}) {
  const [yas, setYas] = useState<YasSecimi | null>(null)
  const [veliOnayi, setVeliOnayi] = useState(false)
  const [kvkkOnayi, setKvkkOnayi] = useState(false)

  const tamam = yas !== null && yas !== '13-alti' && kvkkOnayi && (yas !== '13-17' || veliOnayi)

  return (
    <Kart className="space-y-3">
      {baslikGoster && <div className="text-[15px] font-bold">Başlamadan önce</div>}

      <div className="space-y-2" role="group" aria-label="Yaş aralığı">
        {YAS_SECENEKLERI.map((s) => (
          <SecimSatiri key={s.deger} ad={s.ad} secili={yas === s.deger} onClick={() => setYas(s.deger)} />
        ))}
      </div>

      {yas === '13-alti' && <Not tur="uyari">{RIZA_METINLERI.yasRet}</Not>}

      {yas === '13-17' && (
        <>
          <Not>{RIZA_METINLERI.veliBilgi}</Not>
          <SecimSatiri ad={RIZA_METINLERI.veliKutu} secili={veliOnayi} onClick={() => setVeliOnayi((d) => !d)} />
        </>
      )}

      {(yas === '13-17' || yas === '18+') && (
        <>
          <Not>{RIZA_METINLERI.kvkkOzet}</Not>
          <SecimSatiri ad={RIZA_METINLERI.kvkkKutu} secili={kvkkOnayi} onClick={() => setKvkkOnayi((d) => !d)} />
        </>
      )}

      <Bilgi kimlik={kimlik} />

      {yas === '13-alti' ? (
        <Buton className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.rizaVer({ yas, veliOnayi, kvkkOnayi })}>
          Anladım, çıkış yap
        </Buton>
      ) : (
        <>
          <Buton
            className="w-full"
            disabled={!tamam || kimlik.mesgul}
            onClick={() => void kimlik.rizaVer({ yas, veliOnayi, kvkkOnayi })}
          >
            Onayla ve devam et
          </Buton>
          <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.cikisYap()}>
            Vazgeç ve çıkış yap
          </Buton>
        </>
      )}
    </Kart>
  )
}

/**
 * E-postası doğrulanmamış e-posta/şifre hesabı: hiçbir çevrimiçi özellik açılmaz.
 * Rabi balonunda tek cümle + adres; birincil eylem "Doğruladım". Çıkış ve
 * hesabı silme yolları altta sakin (yanlış e-postayla açılan hesap sıkışmasın).
 */
export function DogrulamaKarti({ kimlik, misafirDevam }: {
  kimlik: KimlikKolu
  /** Verilirse "Üye olmadan devam et" yolu eklenir (kurulum akışı). */
  misafirDevam?: () => void
}) {
  const k = kimlik.kullanici
  if (!k) return null
  const bekle = kimlik.tekrarGonderBekleme

  return (
    <div className="space-y-4">
      <RabiBalonu poz="megafonlu">
        <p className="text-[15px] leading-snug font-extrabold text-foreground">
          Sana bir doğrulama bağlantısı gönderdim. Ona dokun, sonra buraya dön.
        </p>
        {k.eposta && <p className="mt-1 truncate text-[13px] font-bold text-primary">{k.eposta}</p>}
      </RabiBalonu>

      <div className="space-y-2">
        <Buton className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.dogrulamayiYenile()}>
          {kimlik.mesgul ? 'Bekle…' : 'Doğruladım'}
        </Buton>
        <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul || bekle > 0} onClick={() => void kimlik.dogrulamaGonder()}>
          {bekle > 0 ? <span className="rakam">Tekrar gönder ({bekle})</span> : 'Tekrar gönder'}
        </Buton>
        <p className="text-center text-[12.5px] font-semibold text-muted-foreground">E-posta gelmediyse spam/gereksiz klasörüne bak.</p>
      </div>

      <div role="status">
        <Bilgi kimlik={kimlik} />
      </div>

      <div className="space-y-1 border-t border-border pt-3">
        {misafirDevam && (
          <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul} onClick={misafirDevam}>
            Üye olmadan devam et
          </Buton>
        )}
        <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.cikisYap()}>
          <LogOut size={16} aria-hidden />
          Çıkış yap
        </Buton>
        <HesapSilme kimlik={kimlik} saglayici={k.saglayici} />
      </div>
    </div>
  )
}

/**
 * Giriş + rıza tamam. Kullanıcı adı yoksa ilk ve tek gösterilen şey ad adımı;
 * varsa hesap kartı, arkadaşlar, en altta hesap işlemleri.
 */
function GirisliGorunum({ kimlik, ad, onSeansBitti }: { kimlik: KimlikKolu; ad: string; onSeansBitti: (seans: PomodoroSeans) => void }) {
  const ark = useArkadas(kimlik)
  const [adDegisiyor, setAdDegisiyor] = useState(false)
  const k = kimlik.kullanici
  if (!k) return null

  if (ark.kullanilabilir && ark.profil === null) {
    return <KullaniciAdiAdimi kayitliAd={ad} mesgul={ark.mesgul} adKoy={ark.adKoy} />
  }

  return (
    <div className="space-y-3">
      <Kart className="space-y-3">
        <div className="flex items-center gap-3">
          <Rabi poz="el-sallayan" boyut={52} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-extrabold">
              {ark.profil ? `@${ark.profil.kullaniciAdi}` : 'Hesabın'}
            </div>
            <div className="truncate text-[13px] font-semibold text-muted-foreground">{k.eposta ?? `${SAGLAYICI_ADI[k.saglayici]} hesabı`}</div>
          </div>
          {ark.profil && !adDegisiyor && (
            <Buton bicim="hayalet" boy="kucuk" className="shrink-0 text-primary" onClick={() => setAdDegisiyor(true)}>
              Değiştir
            </Buton>
          )}
        </div>
        {adDegisiyor && <KullaniciAdiDegistir ark={ark} onKapat={() => setAdDegisiyor(false)} />}
        <div className="border-t border-border pt-3">
          <YedekDurumu kimlik={kimlik} />
        </div>
        {ark.bilgi && ark.profil === undefined && <Not tur="tehlike">{ark.bilgi.metin}</Not>}
      </Kart>

      <ArkadaslarBolumu kimlik={kimlik} ark={ark} onSeansBitti={onSeansBitti} />

      <div className="space-y-1 pt-2">
        <div role="status">
          <Bilgi kimlik={kimlik} />
        </div>
        <Buton bicim="hayalet" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.cikisYap()}>
          <LogOut size={16} aria-hidden />
          Çıkış yap
        </Buton>
        <HesapSilme kimlik={kimlik} saglayici={k.saglayici} />
      </div>
    </div>
  )
}

function zamanMetni(ms: number): string {
  return new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
}

/**
 * Yedek durumu: tek satır. Yedekleme ve buluttakiyle birleştirme tamamen
 * otomatik (elle düğme yok); yalnız sorun varsa kısa bir not çıkar.
 */
function YedekDurumu({ kimlik }: { kimlik: KimlikKolu }) {
  const d = useYedekleme(kimlik)
  const satir =
    d.tur === 'gonderiliyor'
      ? 'Yedekleniyor…'
      : d.tur === 'geriYuklemeBekliyor'
        ? 'Buluttaki yedek birleştiriliyor…'
        : d.sonSenkron
          ? `Son yedek: ${zamanMetni(d.sonSenkron)}`
          : 'Yedek kendiliğinden alınır'
  const sorun =
    d.tur === 'hata' || d.tur === 'kota' || d.tur === 'duraklatildi' || d.tur === 'cevrimdisi'
      ? d.mesaj
      : d.buyukBelgeSayisi > 0
        ? 'Bazı kayıtlar bulut sınırını aştı; telefonunda güvende duruyorlar.'
        : undefined

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
        <Cloud size={16} aria-hidden className="shrink-0" />
        <span className="rakam">{satir}</span>
      </div>
      {sorun && <Not tur={d.tur === 'hata' ? 'tehlike' : 'uyari'}>{sorun}</Not>}
    </div>
  )
}

/** Hesabı sil: önce uyarı kartı, sonra ikinci adım olarak onay penceresi. */
function HesapSilme({ kimlik, saglayici }: { kimlik: KimlikKolu; saglayici: 'google' | 'apple' | 'eposta' }) {
  const [acik, setAcik] = useState(false)
  const [onay, setOnay] = useState(false)

  return (
    <div className="space-y-2">
      {!acik ? (
        <Buton bicim="hayalet" boy="kucuk" className="w-full text-danger/80" disabled={kimlik.mesgul} onClick={() => setAcik(true)}>
          <Trash2 size={14} aria-hidden />
          Hesabı sil
        </Buton>
      ) : (
        <>
          <Not tur="tehlike">
            Çevrimiçi hesabın ve bulut yedeğin kalıcı olarak silinir, geri alınamaz. Bu telefondaki Rabi
            verilerin (denemeler, görevler, notlar…) silinmez; onlar yerinde kalır.
          </Not>
          {kimlik.yenidenGirisGerek && saglayici === 'google' && (
            <Buton bicim="ikincil" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.hesabiSil(true)}>
              Yeniden giriş yap ve sil
            </Buton>
          )}
          {kimlik.yenidenGirisGerek && saglayici === 'eposta' && (
            <Not tur="uyari">Çıkış yap, e-posta ve parolanla tekrar gir, sonra hesabı silmeyi dene.</Not>
          )}
          <div className="flex gap-2">
            <Buton bicim="ikincil" className="flex-1" disabled={kimlik.mesgul} onClick={() => setAcik(false)}>
              Vazgeç
            </Buton>
            <Buton
              className="flex-1 bg-danger-dolu text-white"
              disabled={kimlik.mesgul}
              onClick={() => setOnay(true)}
            >
              {kimlik.mesgul ? 'Siliniyor…' : 'Hesabı sil'}
            </Buton>
          </div>
        </>
      )}
      <Onay
        acik={onay}
        baslik="Hesap kalıcı olarak silinsin mi?"
        aciklama={
          saglayici === 'apple'
            ? 'Son kez Apple ile giriş yapman istenecek. Telefondaki Rabi verilerin silinmez.'
            : 'Telefondaki Rabi verilerin silinmez, yalnızca çevrimiçi hesabın silinir.'
        }
        onayMetni="Evet, sil"
        onOnayla={() => void kimlik.hesabiSil()}
        onIptal={() => setOnay(false)}
      />
    </div>
  )
}
