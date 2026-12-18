-- Davet linki sayacı (Cloudflare D1). Yalnız kod, sayı ve son günün tarihi;
-- IP, cihaz ya da tarayıcı bilgisi bilerek yok.
CREATE TABLE IF NOT EXISTS davetler (
  kod   TEXT PRIMARY KEY CHECK (length(kod) = 10),
  sayi  INTEGER NOT NULL CHECK (sayi BETWEEN 1 AND 100),
  tarih TEXT NOT NULL
) WITHOUT ROWID;
