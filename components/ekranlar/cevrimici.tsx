'use client'

/**
 * Çevrimiçi / Giriş — Ayarlar'dan açılan ekran (yalnız derleme bayrağı açıkken).
 *
 * Faz 0'da yalnız hesap var: Google, Apple (yalnız iOS), e-posta/şifre ile
 * giriş ve kayıt, şifremi unuttum, e-posta doğrulama durumu, çıkış. Giriş
 * yapmak kullanıcının verisini buluta göndermez; yedek, arkadaş ve senkron
 * sonraki fazlarda, açık rıza ekranıyla gelecek.
 */

import { useState } from 'react'
import { LogIn, LogOut, MailCheck, RefreshCw } from 'lucide-react'
import { Alan, BaslikSatiri, Buton, Cip, Etiket, Kart, Not } from '@/components/ui'
import { useKimlik, type KimlikKolu } from '@/lib/bulut/kimlik-kolu'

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

function GirisKarti({ kimlik }: { kimlik: KimlikKolu }) {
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
    <Kart className="space-y-3">
      <div className="space-y-2">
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
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="E-posta ile">
        <Cip secili={!kayit} onClick={() => setKayit(false)}>
          Giriş yap
        </Cip>
        <Cip secili={kayit} onClick={() => setKayit(true)}>
          Hesap aç
        </Cip>
      </div>

      <div className="space-y-2">
        <div>
          <Etiket htmlFor="cevrimici-eposta">E-posta</Etiket>
          <Alan
            id="cevrimici-eposta"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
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

      <Bilgi kimlik={kimlik} />
      <Not>
        Giriş yapmak verini buluta göndermez; yalnızca hesabını açar. E-posta adresin arkadaşlarına
        görünmez.
      </Not>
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
    </Kart>
  )
}
