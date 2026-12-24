# Davet ve arkadaş linki sitesi

Cloudflare Pages + Functions + D1, ücretsiz planda. `/d/<kod>` davet linkidir: sayfa
tarayıcıda açılınca sayım gönderir ve mağazayı açar. `/a/<kod>` arkadaş linkidir, sayılmaz.
Uygulama yüklüyse iki link de siteyi değil uygulamayı açar ve hiçbir şey sayılmaz.

Saklanan tek şey D1'deki `davetler` tablosu: kod, sayı, son gün. Tarayıcıya yalnız "bu link
burada sayıldı" çerezi yazılır. IP, cihaz bilgisi ya da parmak izi eklenmez.

Adres, App Store kimliği, paket, Apple ekip kimliği ve Android imzası tek dosyada:
`yapilandirma.json`. Uygulama da oradan okur; adres değişirse `ios/App/App/App.entitlements`
içindeki `applinks:` de değişir (`lib/davet-linki.test.ts` tutmazsa düşer).

## İlk kurulum

Komutlar bu klasörden (`sunucu/davet-sitesi`).

1. `yapilandirma.json`: `appleEkipKimligi` = Apple Developer › Membership details › Team ID.
   `androidImzalari` = Play Console › Uygulama imzalama › "Uygulama imzalama anahtarı
   sertifikası" SHA-256 (`AA:BB:…`). Denetim: `node denetle.mjs`.
2. `npx wrangler@4 login`
3. `npx wrangler@4 d1 create rabi-davet`, yazılan `database_id`yi kopyala.
4. `cp -n wrangler.toml.ornek wrangler.toml`, `database_id`yi yapıştır.
5. `npx wrangler@4 d1 execute rabi-davet --remote --file sema.sql`
6. `npx wrangler@4 pages project create rabiapp --production-branch master`. Ad alınmışsa
   Cloudflare başka bir adres verir; o adres `yapilandirma.json` ve `App.entitlements`a yazılır.
7. `npx wrangler@4 pages deploy --branch master`
8. `curl -i https://rabiapp.pages.dev/.well-known/apple-app-site-association` ve
   `.../assetlinks.json` 200 ve `application/json` dönmeli.
   `curl https://rabiapp.pages.dev/sayi/ABCDEFGH23` `{"sayi":0}` dönmeli. 503 dönerse D1 bağlı
   değildir: Cloudflare paneli › Workers & Pages › rabiapp › Settings › Bindings › D1,
   değişken adı `DAVETLER`, sonra yeniden yayınla.

## Yerelde deneme

    npx wrangler@4 d1 execute rabi-davet --local --file sema.sql
    npx wrangler@4 pages dev --port 8799 --d1 DAVETLER=<database_id>

`--d1` gerekli: `pages dev` (4.176) bağlamayı `wrangler.toml`dan okumuyor, sayım 503 dönüyor.
