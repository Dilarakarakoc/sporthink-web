-- Satislar tablosunu mevcut veritabanina ekle (varsa atla)
CREATE TABLE IF NOT EXISTS satislar (
  id            SERIAL PRIMARY KEY,
  magaza_id     INTEGER NOT NULL REFERENCES magazalar(id) ON DELETE CASCADE,
  barkod_id     INTEGER NOT NULL REFERENCES barkodlar(id) ON DELETE CASCADE,
  adet          NUMERIC(10, 2) NOT NULL,
  satis_tarihi  DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX IF NOT EXISTS idx_satislar_magaza ON satislar(magaza_id);
CREATE INDEX IF NOT EXISTS idx_satislar_barkod ON satislar(barkod_id);
CREATE INDEX IF NOT EXISTS idx_satislar_tarih  ON satislar(satis_tarihi);
