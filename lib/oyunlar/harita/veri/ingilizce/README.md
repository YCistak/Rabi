# İngilizce kelime havuzu

10.000 girdilik, **CC BY-SA 4.0** lisanslı oyun verisi. Rabi kodunun ve diğer
oyunların lisansı bundan etkilenmez. Kaynaklar:

- [Hermit Dave, FrequencyWords (English 2018; OpenSubtitles)](https://github.com/hermitdave/FrequencyWords/tree/525f9b560de45753a5ea01069454e72e9aa541c6), veri [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Türkçe Vikisözlük katkıcıları](https://tr.wiktionary.org/), [Kaikki /
  Wiktextract](https://kaikki.org/trwiktionary/rawdata.html) 14 Aralık 2026
  çıkarımı (2 Aralık 2026 dökümü), CC BY-SA 4.0 altında kullanıldı.
  Katkı geçmişi ilgili kelimenin Vikisözlük sayfasındadır.
- Rabi seçim, filtreleme, gündelik karşılık düzenlemeleri ve yanlış seçenekler ekledi.
  Oxford verisi kullanılmadı. Sıra, seçilen sözcüklerin kaynak derlemdeki
  sıklığıdır. Otomatik filtre ve örnek kontrolü, bütün girdilerin editoryal
  incelemesi değildir.

Yeniden üretmek için:

    curl -fL https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/en/en_full.txt -o /tmp/en_full.txt
    curl -fL https://kaikki.org/trwiktionary/raw-wiktextract-data.jsonl.gz -o /tmp/rabi-trwiktionary.jsonl.gz
    python3 scripts/ingilizce-kelime-havuzu.py /tmp/en_full.txt /tmp/rabi-trwiktionary.jsonl.gz lib/oyunlar/harita/veri/ingilizce

Kaikki indirme adresi zamanla güncellenir; aynı çıktıyı üretmek için betikteki SHA-256 ile eşleşen sürüm gerekir.
