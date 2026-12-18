import type { RizaDeposu, RizaKaydi } from '../arayuzler/riza'

/** Bellek içi rıza deposu — testler ve ön izleme için. */
export class BellekRizaDeposu implements RizaDeposu {
  private kayitlar = new Map<string, RizaKaydi>()

  oku(uid: string): RizaKaydi | null {
    return this.kayitlar.get(uid) ?? null
  }

  yaz(uid: string, kayit: RizaKaydi): void {
    this.kayitlar.set(uid, { ...kayit })
  }

  temizle(uid: string): void {
    this.kayitlar.delete(uid)
  }
}
