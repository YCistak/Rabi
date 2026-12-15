'use client'

import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Google ve Apple ile giriş düğmeleri; marka kurallarına göre.
 *
 * Google (Sign in with Google marka kılavuzu): renkli "G", açık temada beyaz
 * zemin + #747775 ince kenar + #1F1F1F yazı; koyu temada #131314 zemin +
 * #8E918F kenar + #E3E3E3 yazı. G'nin renkleri ve oranı değiştirilmez.
 * Apple (HIG, Sign in with Apple): siyah zemin + beyaz logo ve yazı; koyu temada
 * ters çevrilmiş (beyaz zemin + siyah logo ve yazı). Logo `currentColor` ile
 * yazıyla aynı renkte.
 *
 * Logo kaynakları: Google "G" = Google'ın yayımladığı FirebaseUI varlığı
 * (www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg, yalnız G
 * grubu); Apple logosu = Apple'ın Sign in with Apple JS'indeki düğme logosu
 * (appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js).
 * Tema `<html data-tema>` ile ayrılır (`dark:` sınıfı yok, bkz. app/globals.css).
 */
const TABAN =
  'inline-flex h-12 w-full items-center justify-center gap-3 rounded-2xl px-4 text-[15.5px] font-semibold transition active:opacity-80 ' +
  'disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function GoogleDugmesi({ className, children = 'Google ile devam et', ...p }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        TABAN,
        'border border-[#747775] bg-white text-[#1F1F1F]',
        'in-data-[tema=koyu]:border-[#8E918F] in-data-[tema=koyu]:bg-[#131314] in-data-[tema=koyu]:text-[#E3E3E3]',
        className,
      )}
      {...p}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/giris/google.svg" width={20} height={20} alt="" draggable={false} />
      {children}
    </button>
  )
}

export function AppleDugmesi({ className, children = 'Apple ile devam et', ...p }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        TABAN,
        'border border-black bg-black text-white',
        'in-data-[tema=koyu]:border-white in-data-[tema=koyu]:bg-white in-data-[tema=koyu]:text-black',
        className,
      )}
      {...p}
    >
      <svg aria-hidden width="17" height="21" viewBox="20 15.5 16 20" fill="currentColor" className="-mt-0.5">
        <path fillRule="nonzero" d="M28.2226562,20.3846154 C29.0546875,20.3846154 30.0976562,19.8048315 30.71875,19.0317864 C31.28125,18.3312142 31.6914062,17.352829 31.6914062,16.3744437 C31.6914062,16.2415766 31.6796875,16.1087095 31.65625,16 C30.7304687,16.0362365 29.6171875,16.640178 28.9492187,17.4494596 C28.421875,18.06548 27.9414062,19.0317864 27.9414062,20.0222505 C27.9414062,20.1671964 27.9648438,20.3121424 27.9765625,20.3604577 C28.0351562,20.3725366 28.1289062,20.3846154 28.2226562,20.3846154 Z M25.2929688,35 C26.4296875,35 26.9335938,34.214876 28.3515625,34.214876 C29.7929688,34.214876 30.109375,34.9758423 31.375,34.9758423 C32.6171875,34.9758423 33.4492188,33.792117 34.234375,32.6325493 C35.1132812,31.3038779 35.4765625,29.9993643 35.5,29.9389701 C35.4179688,29.9148125 33.0390625,28.9122695 33.0390625,26.0979021 C33.0390625,23.6579784 34.9140625,22.5588048 35.0195312,22.474253 C33.7773438,20.6382708 31.890625,20.5899555 31.375,20.5899555 C29.9804688,20.5899555 28.84375,21.4596313 28.1289062,21.4596313 C27.3554688,21.4596313 26.3359375,20.6382708 25.1289062,20.6382708 C22.8320312,20.6382708 20.5,22.5950413 20.5,26.2911634 C20.5,28.5861411 21.3671875,31.013986 22.4335938,32.5842339 C23.3476562,33.9129053 24.1445312,35 25.2929688,35 Z" />
      </svg>
      {children}
    </button>
  )
}
