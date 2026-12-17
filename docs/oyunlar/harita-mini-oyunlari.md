# Ders Haritası Oyunları

**Oyunlar → Ders** ekranında mevcut oyunlar üstte, **Ders Haritası Oyunları**
varsa alttadır. **Harita → konu kartı** açıldığında yalnızca konuyla ilişkili
oyunlar listelenir. Köklü sayılar için Harita, yeni bir kopya yerine mevcut
**Köklü Sayılar** oyununu açar. Coğrafya, Biyoloji ve Tarih'in mevcut oyunları
korunur; bu derslere yeni harita oyunu eklenmez.

| Ders | Oyun örneği | Etkileşim |
|---|---|---|
| Türk Dili ve Edebiyatı | Masalı Onar | Olay kartlarını tutup sürükleyerek sırala |
| Matematik | Koordinat Avı | Koordinat düzleminde bir nokta seç |
| Fizik | Devreyi Tamamla | Şemadaki bağlantı noktalarını seç, devre değerlerini ayarla |
| Kimya | Atom Terazisi | Denklemin katsayılarını ayarla |
| İngilizce | İngilizce Kelime Testi, Cümle Kurma, Gramer | Çeviriyi seç; kelimelere dokunarak İngilizce cümle kur; karışık gramer çöz |

Harita oyunları mevcut oyunların kart, tur, geri bildirim ve sonuç
bileşenlerini kullanır. Her sıralama oyununda sürüklemeye alternatif olarak
kart ve ardından hedef konum dokunarak ya da klavyeyle seçilebilir. İngilizce dışındaki her tur geniş soru havuzundan en fazla 10 görev seçer. Yeniden oynayınca önce
henüz görülmemiş sorular; havuz tamamlanınca en eski sorular gelir. Görülen
soruların kısa kimlikleri cihazda tutulur. Güçlük bilgisi olan görevlerde tur
basitten zora ilerler. Bu etkileşimli oyunlarda süre sınırı yoktur; rekor,
Oyun Bankası ve ders ilerlemesi değişmez. Uygulama içi görevler çevrimdışı çalışır.

`lib/oyunlar/harita/harita.test.ts` kataloğu, gerçek konu bağlantılarını,
tek nokta seçimini, kart taşıma işlemini ve tüm görevlerin cevaplarını denetler.

## İngilizce

**İngilizce Kelime Testi** 10.000 kelimeyi dört seçenekle ve iki çeviri yönünde
sorar; seçeneklerin yeri her turda karışır. **Cümle Kurma** oyununda 66 Türkçe
ipucunun İngilizce karşılığı dokunarak kelime kelime kurulur; seçili kelimeye
yeniden dokunmak onu havuza iade eder. **Gramer** (10 alanda karışık,
açıklamalı 90 soru) boşluk doldurmayı çalıştırır. Oyunlar mevcut kabuğu kullanır.
Kelime verisi, kelime oyununda **Başla** denince yüklenir. [Veri kaynağı ve yeniden
üretim](../../lib/oyunlar/harita/veri/ingilizce/README.md).

Üç İngilizce oyunu da tur sınırı olmadan akar ve istediğin an çıkabilirsin.
Gramer ve Cümle Kurma’da açıklamayı okumak için sonraki soru elle açılır.
Kelime Testi’nde şıkka dokunmak yanıtı gönderir.
Doğru yanıtta kısa bir işaretten sonra yeni kelime gelir. Yanlışta doğru şık
yeşil, seçilen şık kırmızı görünür; yalnızca seçilen şıkkın karşılığı yazılır. İstediğin an çıkabilirsin.
Tekrar planı her cevapta cihazda güncellenir; yanlışlar birkaç farklı
sorudan sonra, doğrular başarıya göre daha uzun aralıklarla geri gelir. Her
oyunun tekrar kaydı ayrıdır. Yeni ve vadesi dolan soru kalmayınca akış en
erken tekrarlanması gereken soruyla devam eder.
