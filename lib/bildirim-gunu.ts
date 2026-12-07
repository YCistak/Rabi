'use client'

import { useEffect, useState } from 'react'

const GUN = 86_400_000

/** Bildirim sınırındaki günler UTC'de sayılır; kuralı değiştirmez. */
export function bildirimGunuBaslangici(simdi: Date): number {
  return Math.floor(simdi.getTime() / GUN) * GUN
}

export function bildirimGunuYenilenmeZamani(gunBaslangici: number): Date {
  return new Date(gunBaslangici + GUN)
}

export function bildirimYenilenmeYazisi(gunBaslangici: number): string {
  return bildirimGunuYenilenmeZamani(gunBaslangici).toLocaleString('tr-TR', {
    day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
  })
}

/** Ekran UTC gece yarısını açık geçirirse sınır yeniden değerlendirilir. */
export function useBildirimGunu(gorunur: boolean): number {
  const [gun, setGun] = useState(() => bildirimGunuBaslangici(new Date()))

  useEffect(() => {
    if (!gorunur) return
    let sayac: number | undefined
    const tazele = () => {
      window.clearTimeout(sayac)
      const simdi = new Date()
      const baslangic = bildirimGunuBaslangici(simdi)
      setGun(baslangic)
      sayac = window.setTimeout(tazele, bildirimGunuYenilenmeZamani(baslangic).getTime() - simdi.getTime() + 20)
    }
    tazele()
    window.addEventListener('focus', tazele)
    return () => {
      window.clearTimeout(sayac)
      window.removeEventListener('focus', tazele)
    }
  }, [gorunur])

  return gun
}
