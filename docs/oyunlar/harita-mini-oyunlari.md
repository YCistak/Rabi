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
kart ve ardından hedef konum dokunarak ya da klavyeyle seçilebilir. Her tur geniş soru havuzundan en fazla 10 görev seçer. Yeniden oynayınca önce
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
açıklamalı 90 soru) değişmedi. Oyunlar mevcut kabuğu kullanır.
Kelime verisi, kelime oyununda **Başla** denince yüklenir. [Veri kaynağı ve yeniden
üretim](../../lib/oyunlar/harita/veri/ingilizce/README.md).

Kelime oyunu tekrar planını cihazda tutar. Normal bir turda en çok 3 tekrar,
kalan yerlerde yeni kelimeler vardır. En az 12 bekleyen tekrar varsa en çok 5
tekrar gelir; vadesi gelen tekrar yoksa 10 yeni kelime gelebilir. Yanlışlar bir sonraki turda önceliğe girer (aynı turda tekrar etmez).
Doğru yanıtlar için aralık sırasıyla 2, 5, 12, 25 ve 50 turdur; yanlış yanıt
aralığı sıfırlar. Tüm kelimeler görüldüğünde yalnız vadesi gelen tekrarlar seçilir.
