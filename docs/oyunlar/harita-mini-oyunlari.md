# Ders haritası mini oyunları

Sekiz derse beşer oyun eklendi. **Oyunlar → Ders → Ders haritası oyunları**
bölümünde her dersin beş oyunu; **Harita → konu kartı** açıldığında ise yalnızca
o konuyla ilişkili oyunlar listelenir. Aynı oyun iki girişten de açılabilir.
Ders ekranında mevcut oyunlar üstte, harita oyunları alttadır. Kart, tur
çerçevesi, geri bildirim ve sonuç ekranı mevcut oyunlarla aynı bileşenleri
kullanır; yalnız görevdeki etkileşim değişir.
Harita açılışı konu kilidini, kartları ve yıldızları değiştirmez.

| Ders | Başlangıç örneği | Etkileşim |
|---|---|---|
| Türk Dili ve Edebiyatı | Şiir Laboratuvarı | Dizelerin ilgili parçalarına dokun |
| Matematik | Kök Aralığı | Yeri gelen kökü sınırlayan iki tam sayıyı sayı doğrusuna yerleştir |
| Fizik | Devreyi Tamamla | Şemadaki bağlantı noktalarına dokun, devre değerlerini ayarla |
| Kimya | Atom Terazisi | Formüle dokunmadan sayı kontrolleriyle katsayıları denkleştir |
| Biyoloji | Sindirim Rotası | Şemada doğru organları bul |
| Coğrafya | Akarsuyun Rotası | Şematik haritada oluşumun yerini işaretle |
| Tarih | İsyan Dosyası | İpuçlarını neden ve sonuç kutularına yerleştir |
| İngilizce | Diyaloğu Tamamla | İngilizce replikleri doğal konuşma sırasına taşı |

Bu yeni oyunlar süresiz **Rahat pratik** olarak çalışır. Tamamlanan tur için
doğru, yanlış, isabet ve en iyi seri gösterilir. Var olan oyun modları, rekorlar, rozetler, Oyun
Bankası ve harita geçiş kuralları korunur. Yeni etkileşimli görevler klasik
şıklı Oyun Bankası'na dönüştürülmez; sonuçları eşit olmayan ölçülerle aynı
rekor listesine de yazılmaz. Uygulama içi görevler ve şemalar çevrimdışı çalışır.

Yeni bir oyunda özgün görevler, konu kimliği ve her görevin gerekçeli cevabı
birlikte eklenir. `lib/oyunlar/harita/harita.test.ts` ders başına sayıyı, gerçek
konu kimliklerini ve her görevin cevap sözleşmesini denetler.
