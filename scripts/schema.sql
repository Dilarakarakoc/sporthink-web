-- Mevcut tabloları temizle
DROP TABLE IF EXISTS stoklar CASCADE;
DROP TABLE IF EXISTS barkodlar CASCADE;
DROP TABLE IF EXISTS urunler CASCADE;
DROP TABLE IF EXISTS magazalar CASCADE;
DROP TABLE IF EXISTS satislar CASCADE;
DROP TABLE IF EXISTS transfer_onerileri CASCADE;
DROP TABLE IF EXISTS rpt_onerileri CASCADE;
DROP TABLE IF EXISTS transfer_fis_satirlari CASCADE;
DROP TABLE IF EXISTS transfer_fisleri CASCADE;

-- Ürünler (1. Excel - her benzersiz Stok Sistem No için 1 satır)
CREATE TABLE urunler (
  id               SERIAL PRIMARY KEY,
  stok_sistem_no   INTEGER UNIQUE NOT NULL,
  stok_kodu        VARCHAR(50),
  stok_adi         TEXT,
  marka_kodu       VARCHAR(50),
  marka_adi        VARCHAR(100),
  carry_over       VARCHAR(20),
  sezon            VARCHAR(50),
  anagrup          VARCHAR(100),
  spor_kategorisi  VARCHAR(100),
  urun_tipi        VARCHAR(200),
  urun_grubu       VARCHAR(200),
  cinsiyet         VARCHAR(100),
  renk             VARCHAR(100),
  mevsim           VARCHAR(100),
  indirim_orani    VARCHAR(50)
);

-- Barkodlar / Bedenler (1. Excel - her satır = 1 barkod + 1 beden)
CREATE TABLE barkodlar (
  id             SERIAL PRIMARY KEY,
  urun_id        INTEGER NOT NULL REFERENCES urunler(id) ON DELETE CASCADE,
  barkod         VARCHAR(50) UNIQUE NOT NULL,
  beden          VARCHAR(20),
  toplam_miktar  NUMERIC(10, 2) DEFAULT 0
);

-- Mağazalar (2. Excel - Alt Yeri kodu + açıklaması)
CREATE TABLE magazalar (
  id           SERIAL PRIMARY KEY,
  magaza_kodu  VARCHAR(20) UNIQUE NOT NULL,
  magaza_adi   VARCHAR(200),
  magaza_tipi  VARCHAR(50)   -- 'MAGAZA', 'DEPO' vb. sonradan doldurulabilir
);

-- Stoklar (2. Excel - hangi barkod hangi mağazada kaç adet)
CREATE TABLE stoklar (
  id            SERIAL PRIMARY KEY,
  barkod_id     INTEGER NOT NULL REFERENCES barkodlar(id) ON DELETE CASCADE,
  magaza_id     INTEGER NOT NULL REFERENCES magazalar(id) ON DELETE CASCADE,
  miktar        NUMERIC(10, 2) DEFAULT 0,
  indirim_orani NUMERIC(5, 2),             -- % sütunu, yanlışsa sonra düzeltilir
  UNIQUE(barkod_id, magaza_id)
);

-- Transfer Fişleri (onaylanan transfer grupları)
CREATE TABLE transfer_fisleri (
  id           SERIAL PRIMARY KEY,
  olusturma    TIMESTAMP DEFAULT NOW(),
  durum        VARCHAR(20) DEFAULT 'beklemede'  -- 'beklemede', 'tamamlandi', 'iptal'
);

-- Transfer Fiş Satırları (her fişin detay kalemleri)
CREATE TABLE transfer_fis_satirlari (
  id                SERIAL PRIMARY KEY,
  fis_id            INTEGER NOT NULL REFERENCES transfer_fisleri(id) ON DELETE CASCADE,
  barkod_id         INTEGER NOT NULL REFERENCES barkodlar(id),
  kaynak_magaza_id  INTEGER NOT NULL REFERENCES magazalar(id),
  hedef_magaza_id   INTEGER NOT NULL REFERENCES magazalar(id),
  onerilen_miktar   NUMERIC(10, 2),
  gonderilen_miktar NUMERIC(10, 2)   -- onay sırasında kullanıcı değiştirebilir
);

-- Satış Verileri (Excel'den periyodik yükleme)
CREATE TABLE satislar (
  id            SERIAL PRIMARY KEY,
  magaza_id     INTEGER NOT NULL REFERENCES magazalar(id) ON DELETE CASCADE,
  barkod_id     INTEGER NOT NULL REFERENCES barkodlar(id) ON DELETE CASCADE,
  adet          NUMERIC(10, 2) NOT NULL,
  satis_tarihi  DATE NOT NULL DEFAULT CURRENT_DATE
);

-- Performans için index'ler
CREATE INDEX idx_barkodlar_urun_id  ON barkodlar(urun_id);
CREATE INDEX idx_barkodlar_barkod   ON barkodlar(barkod);
CREATE INDEX idx_stoklar_barkod_id  ON stoklar(barkod_id);
CREATE INDEX idx_stoklar_magaza_id  ON stoklar(magaza_id);
CREATE INDEX idx_satislar_magaza    ON satislar(magaza_id);
CREATE INDEX idx_satislar_barkod    ON satislar(barkod_id);
CREATE INDEX idx_satislar_tarih     ON satislar(satis_tarihi);
