'use client'

/**
 * Çevrimiçi / Giriş — Ayarlar'dan açılan ekran (yalnız derleme bayrağı açıkken).
 *
 * Faz 0'da yalnız hesap var: Google, Apple (yalnız iOS), e-posta/şifre ile
 * giriş ve kayıt, şifremi unuttum, e-posta doğrulama durumu, çıkış. Giriş
 * yapmak kullanıcının verisini buluta göndermez; yedek, arkadaş ve senkron
 * sonraki fazlarda, açık rıza ekranıyla gelecek.
 */

import { useState, type ReactNode } from 'react'
import { LogIn, LogOut, MailCheck, RefreshCw, Trash2 } from 'lucide-react'
import { Alan, BaslikSatiri, Buton, Cip, Etiket, Kart, Not, Onay, SecimSatiri } from '@/components/ui'
import { useKimlik, type KimlikKolu } from '@/lib/bulut/kimlik-kolu'
import { RIZA_METINLERI, YAS_SECENEKLERI, type YasSecimi } from '@/lib/bulut/riza'

/** Kayıtta kısa parola yazılmasın diye istemci kontrolü (Firebase ilkesi ayrıca konsolda). */
const PAROLA_EN_AZ = 8

const SAGLAYICI_ADI = { google: 'Google', apple: 'Apple', eposta: 'E-posta' } as const

export function CevrimiciEkrani() {
  const kimlik = useKimlik()

  return (
    <div>
      <BaslikSatiri baslik="Çevrimiçi" />
      {!kimlik.hazir ? (
        <Not>Yükleniyor…</Not>
      ) : kimlik.kullanilamiyor ? (
        <Not tur="uyari">Çevrimiçi özellikler bu sürümde kapalı.</Not>
      ) : kimlik.kullanici && !kimlik.rizaVar ? (
        <RizaKarti kimlik={kimlik} />
      ) : kimlik.kullanici ? (
        <HesapKarti kimlik={kimlik} />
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
      {kimlik.yasReddi && <Not tur="uyari">{RIZA_METINLERI.yasRet}</Not>}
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
export function RizaKarti({ kimlik }: { kimlik: KimlikKolu }) {
  const [yas, setYas] = useState<YasSecimi | null>(null)
  const [veliOnayi, setVeliOnayi] = useState(false)
  const [kvkkOnayi, setKvkkOnayi] = useState(false)

  const tamam = yas !== null && yas !== '13-alti' && kvkkOnayi && (yas !== '13-17' || veliOnayi)

  return (
    <Kart className="space-y-3">
      <div className="text-[15px] font-bold">Başlamadan önce</div>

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

function HesapKarti({ kimlik }: { kimlik: KimlikKolu }) {
  const k = kimlik.kullanici
  if (!k) return null
  const epostaHesabi = k.saglayici === 'eposta'

  return (
    <Kart className="space-y-3">
      <div>
        <div className="text-[15px] font-bold">{SAGLAYICI_ADI[k.saglayici]} ile giriş yapıldı</div>
        {k.eposta && <div className="text-sm text-muted-foreground">{k.eposta}</div>}
      </div>

      {epostaHesabi &&
        (kimlik.epostaDogrulandi ? (
          <Not>
            <MailCheck size={14} className="mr-1 inline" aria-hidden />
            E-postan doğrulandı.
          </Not>
        ) : (
          <>
            <Not tur="uyari">
              E-postan henüz doğrulanmadı. Doğrulanmamış hesap arkadaşlık özelliklerine giremez.
            </Not>
            <div className="flex gap-2">
              <Buton bicim="ikincil" className="flex-1" disabled={kimlik.mesgul} onClick={() => void kimlik.dogrulamaGonder()}>
                Tekrar gönder
              </Buton>
              <Buton bicim="ikincil" className="flex-1" disabled={kimlik.mesgul} onClick={() => void kimlik.dogrulamayiYenile()}>
                <RefreshCw size={16} aria-hidden />
                Doğruladım
              </Buton>
            </div>
          </>
        ))}

      <Bilgi kimlik={kimlik} />

      <Buton bicim="ikincil" className="w-full" disabled={kimlik.mesgul} onClick={() => void kimlik.cikisYap()}>
        <LogOut size={16} aria-hidden />
        Çıkış yap
      </Buton>

      <HesapSilme kimlik={kimlik} saglayici={k.saglayici} />
    </Kart>
  )
}

/** Hesabı sil: önce uyarı kartı, sonra ikinci adım olarak onay penceresi. */
function HesapSilme({ kimlik, saglayici }: { kimlik: KimlikKolu; saglayici: 'google' | 'apple' | 'eposta' }) {
  const [acik, setAcik] = useState(false)
  const [onay, setOnay] = useState(false)

  return (
    <div className="space-y-2 border-t border-border pt-3">
      {!acik ? (
        <Buton bicim="hayalet" className="w-full text-danger" disabled={kimlik.mesgul} onClick={() => setAcik(true)}>
          <Trash2 size={16} aria-hidden />
          Hesabı sil
        </Buton>
      ) : (
        <>
          <Not tur="tehlike">
            Çevrimiçi hesabın kalıcı olarak silinir ve geri alınamaz. Bu telefondaki Rabi verilerin (denemeler,
            görevler, notlar…) silinmez; onlar yerinde kalır.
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
