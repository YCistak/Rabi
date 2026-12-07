'use client'

/**
 * Çevrimiçi → Çalışma Odası (Faz 3): kabul edilmiş arkadaşlarla ortak pomodoro.
 *
 * Yeni mekanik yok: avatar, sohbet, serbest metin ve tepki yok; üyeler yalnız
 * kullanıcı adı + durumla (çalışıyor / molada) görünür. Bağlantı yalnız kullanıcı
 * bölümü AÇINCA kurulur; kapatınca ya da ekrandan çıkınca kesilir (Spark'ta 100
 * eşzamanlı bağlantı sınırı). Odada biten çalışma turu yerel pomodoro geçmişine
 * normal bir seans olarak düşer. Mantık `lib/bulut/oda*` altında; burası çizer.
 */

import { useState } from 'react'
import { DoorOpen, Pause, Play, Timer, UserPlus, Users, X } from 'lucide-react'
import { Buton, Cip, Kart, Not } from '@/components/ui'
import type { ArkadasKolu } from '@/lib/bulut/arkadas-kolu'
import { useOda } from '@/lib/bulut/oda-kolu'
import { CALISMA_SECENEKLERI, MOLA_SECENEKLERI, ODA_KAPASITESI } from '@/lib/bulut/sozlesme/oda-yollar'
import { sureYaz } from '@/lib/pomodoro'
import type { PomodoroSeans } from '@/lib/types'

const DURUM_ADI = { calisiyor: 'Çalışıyor', mola: 'Molada' } as const

export function CalismaOdasiKarti({
  uid,
  ark,
  onSeansBitti,
}: {
  uid: string | null
  ark: ArkadasKolu
  onSeansBitti: (seans: PomodoroSeans) => void
}) {
  const oda = useOda({
    uid,
    kullaniciAdi: ark.profil?.kullaniciAdi ?? null,
    aktif: Boolean(uid && ark.kullanilabilir && ark.profil),
    arkadaslar: ark.arkadaslar,
    onSeansBitti,
  })
  const [calismaDk, setCalismaDk] = useState<number>(CALISMA_SECENEKLERI[0])
  const [molaDk, setMolaDk] = useState<number>(MOLA_SECENEKLERI[0])

  return (
    <Kart className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-center gap-2 text-[15px] font-bold">
          <Users size={18} aria-hidden />
          Çalışma Odası
        </div>
        {oda.faz !== 'kapali' && (
          <Buton bicim="hayalet" boy="kucuk" onClick={() => void oda.kapat()}>
            <X size={16} aria-hidden />
            Kapat
          </Buton>
        )}
      </div>

      {oda.bilgi && <Not tur={oda.bilgi.tur === 'hata' ? 'tehlike' : 'bilgi'}>{oda.bilgi.metin}</Not>}

      {oda.faz === 'kapali' && (
        <>
          <Not>
            Arkadaşlarınla aynı sayaçla birlikte çalış. Oda en çok {ODA_KAPASITESI} kişilik, yalnız davet ettiğin
            arkadaşlar girebilir; sohbet yok. Bağlantı yalnız bu bölüm açıkken kurulur.
          </Not>
          <Buton className="w-full" disabled={!ark.profil} onClick={() => void oda.ac()}>
            <DoorOpen size={16} aria-hidden />
            Çalışma Odası’nı aç
          </Buton>
        </>
      )}

      {oda.faz === 'baglaniyor' && <Not>Bağlanıyor…</Not>}

      {oda.faz === 'hazir' && (
        <>
          <Buton className="w-full" disabled={oda.mesgul} onClick={() => void oda.odaKur()}>
            <DoorOpen size={16} aria-hidden />
            {oda.mesgul ? 'Bekle…' : 'Odamı aç'}
          </Buton>
          <div className="space-y-1.5">
            <div className="text-sm font-semibold text-muted-foreground">Gelen davetler</div>
            {oda.davetler.length === 0 ? (
              <Not>Bekleyen davet yok.</Not>
            ) : (
              oda.davetler.map((d) => (
                <div key={d.odaKodu} className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-[15px] font-bold">@{d.gonderenAd}</span>
                  <Buton boy="kucuk" disabled={oda.mesgul} onClick={() => void oda.davetiKabulEt(d.odaKodu)}>
                    Katıl
                  </Buton>
                  <Buton bicim="ikincil" boy="kucuk" disabled={oda.mesgul} onClick={() => void oda.davetiReddet(d.odaKodu)}>
                    Reddet
                  </Buton>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {oda.faz === 'odada' && oda.oda && (
        <>
          <div className="rounded-2xl bg-muted/60 px-4 py-5 text-center" role="timer" aria-label="Ortak sayaç">
            {oda.sayac.durum === 'bekliyor' ? (
              <div className="text-sm text-muted-foreground">
                {oda.sahipMi ? 'Aşağıdan bir tur başlat.' : 'Oda sahibi bir tur başlatınca sayaç burada görünür.'}
              </div>
            ) : (
              <>
                <div className="rakam text-5xl font-extrabold tracking-tight">{sureYaz(oda.sayac.kalanSn)}</div>
                <div className="mt-1 text-sm font-semibold text-muted-foreground">
                  {oda.sayac.durum === 'bitti'
                    ? oda.sayac.asama === 'calisma'
                      ? 'Çalışma turu bitti'
                      : 'Mola bitti'
                    : `${oda.sayac.asama === 'calisma' ? 'Çalışma' : 'Mola'}${oda.sayac.durum === 'duraklatildi' ? ' (duraklatıldı)' : ''}`}
                </div>
              </>
            )}
          </div>

          {oda.sahipMi ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Çalışma süresi (dakika)">
                <span className="text-sm font-semibold text-muted-foreground">Çalışma</span>
                {CALISMA_SECENEKLERI.map((d) => (
                  <Cip key={d} secili={calismaDk === d} onClick={() => setCalismaDk(d)}>
                    {d} dk
                  </Cip>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Mola süresi (dakika)">
                <span className="text-sm font-semibold text-muted-foreground">Mola</span>
                {MOLA_SECENEKLERI.map((d) => (
                  <Cip key={d} secili={molaDk === d} onClick={() => setMolaDk(d)}>
                    {d} dk
                  </Cip>
                ))}
              </div>
              <div className="flex gap-2">
                <Buton className="flex-1" disabled={oda.mesgul} onClick={() => void oda.sayacBaslat('calisma', calismaDk)}>
                  <Timer size={16} aria-hidden />
                  Çalışma başlat
                </Buton>
                <Buton bicim="ikincil" className="flex-1" disabled={oda.mesgul} onClick={() => void oda.sayacBaslat('mola', molaDk)}>
                  Mola başlat
                </Buton>
              </div>
              {oda.sayac.durum === 'calisiyor' && (
                <Buton bicim="ikincil" className="w-full" disabled={oda.mesgul} onClick={() => void oda.sayacDuraklat()}>
                  <Pause size={16} aria-hidden />
                  Duraklat
                </Buton>
              )}
              {oda.sayac.durum === 'duraklatildi' && (
                <Buton bicim="ikincil" className="w-full" disabled={oda.mesgul} onClick={() => void oda.sayacDevam()}>
                  <Play size={16} aria-hidden />
                  Devam
                </Buton>
              )}
            </div>
          ) : (
            <Not>Sayacı oda sahibi yönetir. Çalışma turu bitince pomodoro geçmişine kendiliğinden yazılır.</Not>
          )}

          <div className="space-y-1.5">
            <div className="text-sm font-semibold text-muted-foreground">
              Odadakiler ({oda.oda.uyeler.length}/{ODA_KAPASITESI})
            </div>
            <ul className="space-y-1.5">
              {oda.oda.uyeler.map((u) => (
                <li key={u.uid} className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-[15px] font-bold">
                    @{u.kullaniciAdi}
                    {u.uid === oda.oda?.sahip && <span className="ml-1.5 text-xs font-semibold text-muted-foreground">sahip</span>}
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">{DURUM_ADI[u.durum]}</span>
                </li>
              ))}
            </ul>
            {oda.bekleyenler.map((b) => (
              <div key={b.uid} className="flex items-center gap-2 rounded-xl border border-border px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">@{b.kullaniciAdi} · davet bekliyor</span>
                {oda.sahipMi && (
                  <Buton bicim="hayalet" boy="kucuk" disabled={oda.mesgul} onClick={() => void oda.davetiGeriAl(b.uid)}>
                    Geri al
                  </Buton>
                )}
              </div>
            ))}
          </div>

          {oda.sahipMi && (
            <div className="space-y-1.5">
              <div className="text-sm font-semibold text-muted-foreground">Arkadaşını davet et</div>
              {oda.davetEdilebilir.length === 0 ? (
                <Not>Davet edilebilecek arkadaş yok ya da oda dolu.</Not>
              ) : (
                oda.davetEdilebilir.map((a) => (
                  <div key={a.uid} className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-[15px] font-bold">@{a.kullaniciAdi}</span>
                    <Buton boy="kucuk" disabled={oda.mesgul} onClick={() => void oda.davetEt(a.uid)}>
                      <UserPlus size={16} aria-hidden />
                      Davet et
                    </Buton>
                  </div>
                ))
              )}
            </div>
          )}

          <Buton bicim="tehlike" className="w-full" disabled={oda.mesgul} onClick={() => void oda.ayril()}>
            Odadan ayrıl
          </Buton>
        </>
      )}
    </Kart>
  )
}
