import type { Yapilandirma } from './yapilandirma'

export type Magaza = 'android' | 'ios'

export const magazaAdresi = (m: Magaza, y: Yapilandirma): string =>
  m === 'android'
    ? `https://play.google.com/store/apps/details?id=${y.paket}`
    : // Uygulama yalnız Türkiye mağazasında; ülkesiz adres web sayfasında bulunamıyor.
      `https://apps.apple.com/tr/app/id${y.appStoreKimligi}`

const METINLER = {
  davet: { baslik: 'Rabi’ye davet edildin', metin: 'Rabi, YKS’ye hazırlanırken soru, deneme ve çalışma takibini yapan uygulama.', ek: '' },
  arkadas: {
    baslik: 'Arkadaşın seni Rabi’de bekliyor',
    metin: 'Arkadaş olmak için Rabi’yi telefonuna kur.',
    ek: 'Kurduktan sonra bu linke bir kez daha dokun; istek gönderme kartı açılır.',
  },
  yok: { baslik: 'Bu link geçerli değil', metin: 'Link eksik kopyalanmış olabilir. Arkadaşından yeniden göndermesini iste.', ek: '' },
} as const

/**
 * Sayfadaki betik. Sayım önce kuyruğa girer (`sendBeacon` sayfa kapansa da
 * gider), mağaza hemen ardından açılır. Sayfa görünür olmadan çalışmaz:
 * tarayıcının önden yüklediği ya da uzun basışta önizlediği sayfa sayılmasın.
 * iPadOS kendini "Macintosh" diye tanıttığı için dokunma desteğine bakılır.
 */
const BETIK = `(function(){
var v=document.body.dataset,bitti=false;
function basla(){
if(bitti||document.prerendering||document.visibilityState!=='visible')return;
bitti=true;
if(v.say){var g=false;try{g=navigator.sendBeacon(location.pathname)}catch(e){}
if(!g){try{fetch(location.pathname,{method:'POST',keepalive:true}).catch(function(){})}catch(e){}}}
var m=v.magaza||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1?'ios':'');
if(m)location.replace(m==='ios'?v.ios:v.android);
}
document.addEventListener('visibilitychange',basla);
document.addEventListener('prerenderingchange',basla);
basla();
})()`

const BICIM = `:root{color-scheme:light dark;--zemin:#f8f8f7;--yazi:#1b1a19;--kart:#fff;--soluk:#6b6764;--cizgi:#eae9e6;--ana:#b3491f;--ana-yumusak:#fbeee7}
@media(prefers-color-scheme:dark){:root{--zemin:#1a1612;--yazi:#f2ebe4;--kart:#25201b;--soluk:#ab9f94;--cizgi:#3a322b;--ana:#bb5019;--ana-yumusak:#3b2519}}
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px 16px;background:var(--zemin);color:var(--yazi);font-family:ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif;-webkit-text-size-adjust:100%}
main{width:100%;max-width:400px;padding:28px 22px 22px;border:1px solid var(--cizgi);border-radius:22px;background:var(--kart);text-align:center}
img{display:block;width:180px;height:180px;margin:0 auto 16px;object-fit:contain}
h1{font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-.01em;text-wrap:balance}
p{margin-top:10px;font-size:16px;line-height:1.45;font-weight:600;color:var(--soluk);text-wrap:pretty}
nav{display:grid;gap:10px;margin-top:22px}
a{display:grid;place-items:center;min-height:52px;border-radius:16px;background:var(--ana);color:#fff;font-size:16px;font-weight:800;text-decoration:none}
a:active{opacity:.85}
a:focus-visible{outline:3px solid var(--yazi);outline-offset:3px}`

/** Bütün değerler sabit metin, yapılandırma ya da sıkı biçimden geçmiş yol; yine de kaçırılır. */
const kacir = (s: string) => s.replace(/[&<>"']/g, (h) => `&#${h.charCodeAt(0)};`)

export function sayfaYaz({ tur, nonce, y, yol, magaza }: { tur: 'davet' | 'arkadas' | 'yok'; nonce: string; y: Yapilandirma; yol: string; magaza: Magaza | null }): string {
  const { baslik, metin, ek } = METINLER[tur]
  const ios = magazaAdresi('ios', y)
  const android = magazaAdresi('android', y)
  const dugme = (m: Magaza) => `<a href="${kacir(m === 'ios' ? ios : android)}">${m === 'ios' ? 'App Store’da aç' : 'Google Play’de aç'}</a>`
  const gecerli = tur !== 'yok'
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${baslik}</title>
<meta name="description" content="${metin}">
<meta property="og:title" content="${baslik}">
<meta property="og:description" content="${metin}">
<meta property="og:image" content="${kacir(y.adres)}/onizleme.png">
${gecerli ? `<meta property="og:url" content="${kacir(y.adres + yol)}">` : ''}
<link rel="icon" href="/simge.png">
<style nonce="${nonce}">${BICIM}</style>
</head>
<body${gecerli ? ` data-ios="${kacir(ios)}" data-android="${kacir(android)}" data-magaza="${magaza ?? ''}"${tur === 'davet' ? ' data-say="1"' : ''}` : ''}>
<main>
<img src="/rabi.webp" alt="" width="180" height="180">
<h1>${baslik}</h1>
<p>${metin}</p>
${ek ? `<p>${ek}</p>` : ''}
${gecerli && !magaza ? '<p>Rabi bir telefon uygulaması; bu linki telefonunda aç ya da mağazadan kur.</p>' : ''}
${gecerli ? `<nav>${magaza ? dugme(magaza) : dugme('ios') + dugme('android')}</nav>` : ''}
</main>
${gecerli ? `<script nonce="${nonce}">${BETIK}</script>` : ''}
</body>
</html>`
}
