# Başarımlar

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

- Arayüzde ad **Başarımlar**; kod, `Ekran` kimliği `rozetler`, depo anahtarı
  `rabi-rozetler`, yedek alanı `rozetler` kalır.
- Ekran: tek sayaç, süzgeç (Tümü · Kazanılan · Kilitli), tam genişlik satırlar; türe
  göre gruplama ve istatistik ızgarası yok. İstatistik eklemeden sor: bu sayı hangi
  rozete ne kadar kaldığını mı söylüyor? `kademeSayimi`, `KADEME_SIRASI` testler ve
  bildirim için duruyor. Tarih kısa ("9 May"), yıl yalnız bu yıl değilse.
- Kutlama pencere değil yukarıdan inen şerit (`components/rozet-bildirimi.tsx`,
  tasarım `tasarim/basarim-bildirim.html`); dokunuşu geçirir. Kilit sarsılıp kalkar,
  renk ayrı katman (`rozet-yuz`; renkler `rozet-renk.ts`ten, keyframe'e yazılmaz). `BILDIRIM_SURESI` (4820 ms) `globals.css`teki
  gecikmelerle **eşleşmeli**.
- `bildirilecekler` her türden yalnız en değerlisini bildirir; kayda hepsi girer
  (`yeniRozetler`). Kuyruk `AppShell`de, ekranda tek bildirim, `key` = rozet kimliği.

- Konu rozetleri, haritada sonuna kadar okunan deste (`KonuIlerlemesi.bitti`; yoklama
  oranı içerik ister, rozet bakmaz) ve haritadaki okuma süresidir (`okumaGecmisi`,
  dakika). Okul notu rozetinde "Okul Notları ekranından…"
  yönlendirme notu kaldırıldı (kullanıcı istedi, 2026-10), geri getirme.

- 2026-12-16 eklenen on başarım (öneri: `Ai_Output/rabi/planlar/2026-12-16/basarim-onerisi.md`):
  davet, birlikte odak, arkadaş, hafta sonu, geri dönüş, gün doğmadan, kaynak
  bitirici, dönemin çalışkanı, odak koruması, yanlışla yüzleşen. Yeni veri yalnız
  pomodoro seansında: `kisi` (oda turu biterken odadaki kişi) ve `kilitli` (odak
  koruması açıkken biten tur); geriye dönük sayılmaz. Arkadaş sayısı
  buluttaki listeden, davet sayısı link sitesinden `rabi-sosyal-sayac`a yazılır (`lib/sosyal-sayac.ts`).
- **Davet ödülü tek dosyada:** `lib/davet-odulu.ts` (kademeler, eşikler, açılan
  profil resmi `rabi-13`, metinler). Ödül değişecekse yalnız orası değişir.
- **Davet linkle sayılır, arkadaşlıkla ilgisi yok** (kullanıcı kararı, 2026-12-18): davet
  linkini açan her tarayıcı bir kez sayılır, kurulum ya da hesap aranmaz. Kademeler 5 / 10 / 15,
  profil resmi 15'te. Kolay şişirilebildiği bilinerek seçildi. Metinler "linkini N kişi açtı"
  der, "katıldı" demez: kimin kurduğu bilinmiyor.
- Arkadaş koduyla sayılan ilk düzenin rozetleri (`davetci-1/3/5`) `gizli`: yeniden verilmez,
  kazananda durur ve `davetci-1` profil resmini açık tutar. `firestore.rules`taki davet
  alanları eski sürümler için duruyor, istemci artık yazmıyor.

## Seviye, havuç, mağaza yok

Üçü silindi; eski anahtarlar `ESKI_ANAHTARLAR`ta. Geri getirme: veriler elle
giriliyor ve harcanabilir ödül, veriyi şişirmeye sebep olur. Yeni ödül sistemi
düşünüyorsan sor: kullanıcı ödülü veriyi uydurarak alabiliyor mu?
