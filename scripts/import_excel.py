"""
Excel verilerini PostgreSQL'e aktarır.
Kullanım:
  python import_excel.py --tanimli "tanimli_beden.xlsx" --magaza "magaza_stok.xlsx"
  python import_excel.py --satis "satis_verisi.xlsx"

Gerekli paketler:
  pip install pandas openpyxl psycopg2-binary
"""

import argparse
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values

# --- Bağlantı ayarları (db.js ile aynı) ---
DB = dict(host="localhost", port=5432, dbname="sporthink_db", user="postgres", password="1234")

def baglanti():
    return psycopg2.connect(**DB)

def temizle(deger):
    """NaN ve boş değerleri None'a çevirir."""
    if pd.isna(deger):
        return None
    val = str(deger).strip()
    return val if val else None

def indirim_oran_duzenle(deger):
    """'50%' → 50.0, '0%' → 0.0, None → None"""
    if pd.isna(deger):
        return None
    val = str(deger).replace('%', '').strip()
    try:
        return float(val)
    except ValueError:
        return None

# ──────────────────────────────────────────────────────────────
# 1. Excel: Tanımlı Beden (urunler + barkodlar)
# ──────────────────────────────────────────────────────────────
def import_tanimli(dosya_yolu, cur):
    print(f"[1/4] Tanımlı beden dosyası okunuyor: {dosya_yolu}")
    df = pd.read_excel(dosya_yolu, sheet_name=0, dtype=str)
    df.columns = [str(c).strip() for c in df.columns]

    # Boş Stok Sistem No satırlarını temizle
    df = df[df["Stok Sistem No"].notna() & (df["Stok Sistem No"].astype(str).str.strip() != '')]
    df["Stok Sistem No"] = df["Stok Sistem No"].astype(float).astype(int)

    # Benzersiz ürünleri al (Stok Sistem No bazında ilk satır)
    urunler_df = df.drop_duplicates(subset=["Stok Sistem No"])

    urun_rows = []
    for _, row in urunler_df.iterrows():
        urun_rows.append((
            int(row["Stok Sistem No"]),
            temizle(row.get("Stok Kodu")),
            temizle(row.get("Stok Adı")),
            temizle(row.get("Marka")),
            temizle(row.get("Marka Açıklama")),
            temizle(row.get("Carry Over")),
            temizle(row.get("Mevcut Sezon")),
            temizle(row.get("Nitelik1 Açıklama")),   # anagrup
            temizle(row.get("Nitelik2 Açıklama")),   # spor_kategorisi
            temizle(row.get("Nitelik3 Açıklama")),   # urun_tipi
            temizle(row.get("Nitelik4 Açıklama")),   # urun_grubu
            temizle(row.get("Nitelik13 Açıklama")),  # cinsiyet
            temizle(row.get("Nitelik14 Açıklama")),  # renk
            temizle(row.get("Nitelik21 Açıklama")),  # mevsim
            temizle(row.get("İndirim Oranı")),
        ))

    execute_values(cur, """
        INSERT INTO urunler
          (stok_sistem_no, stok_kodu, stok_adi, marka_kodu, marka_adi,
           carry_over, sezon, anagrup, spor_kategorisi, urun_tipi,
           urun_grubu, cinsiyet, renk, mevsim, indirim_orani)
        VALUES %s
        ON CONFLICT (stok_sistem_no) DO UPDATE SET
          stok_kodu      = EXCLUDED.stok_kodu,
          stok_adi       = EXCLUDED.stok_adi,
          sezon          = EXCLUDED.sezon,
          indirim_orani  = EXCLUDED.indirim_orani
    """, urun_rows)
    print(f"  >> {len(urun_rows)} urun eklendi/guncellendi")

    # stok_sistem_no → id eşlemesi
    cur.execute("SELECT stok_sistem_no, id FROM urunler")
    urun_id_map = {row[0]: row[1] for row in cur.fetchall()}

    # Barkodlar
    barkod_rows = []
    for _, row in df.iterrows():
        barkod = temizle(row.get("Barkod"))
        if not barkod:
            continue
        sistem_no = int(row["Stok Sistem No"])
        urun_id = urun_id_map.get(sistem_no)
        if not urun_id:
            continue
        try:
            toplam = float(str(row.get("Toplam Miktar", 0)).replace(',', '.'))
        except (ValueError, TypeError):
            toplam = 0.0

        barkod_rows.append((
            urun_id,
            barkod,
            temizle(row.get("Alt Stok Kodu 1")),  # beden
            toplam,
        ))

    execute_values(cur, """
        INSERT INTO barkodlar (urun_id, barkod, beden, toplam_miktar)
        VALUES %s
        ON CONFLICT (barkod) DO UPDATE SET
          beden         = EXCLUDED.beden,
          toplam_miktar = EXCLUDED.toplam_miktar
    """, barkod_rows)
    print(f"  >> {len(barkod_rows)} barkod eklendi/guncellendi")


# ──────────────────────────────────────────────────────────────
# 2. Excel: Mağaza Stok (magazalar + stoklar)
# ──────────────────────────────────────────────────────────────
def import_magaza(dosya_yolu, cur):
    print(f"[3/4] Mağaza stok dosyası okunuyor: {dosya_yolu}")
    df = pd.read_excel(dosya_yolu, sheet_name=0, dtype=str)
    df.columns = [str(c).strip() for c in df.columns]

    # Benzersiz mağazalar
    mag_df = df[["Alt Yeri", "Stok Alt Yeri Açıklama"]].drop_duplicates()
    mag_rows = []
    for _, row in mag_df.iterrows():
        kod = temizle(row["Alt Yeri"])
        if not kod:
            continue
        mag_rows.append((kod, temizle(row["Stok Alt Yeri Açıklama"]), None))

    execute_values(cur, """
        INSERT INTO magazalar (magaza_kodu, magaza_adi, magaza_tipi)
        VALUES %s
        ON CONFLICT (magaza_kodu) DO UPDATE SET
          magaza_adi = EXCLUDED.magaza_adi
    """, mag_rows)
    print(f"  >> {len(mag_rows)} magaza eklendi/guncellendi")

    # id eşlemeleri
    cur.execute("SELECT magaza_kodu, id FROM magazalar")
    mag_id_map = {row[0]: row[1] for row in cur.fetchall()}

    cur.execute("SELECT barkod, id FROM barkodlar")
    barkod_id_map = {row[0]: row[1] for row in cur.fetchall()}

    # Stoklar
    stok_rows = []
    atlanmis = 0
    for _, row in df.iterrows():
        barkod = temizle(row.get("Barkod"))
        mag_kodu = temizle(row.get("Alt Yeri"))
        if not barkod or not mag_kodu:
            continue

        barkod_id = barkod_id_map.get(barkod)
        magaza_id = mag_id_map.get(mag_kodu)

        if not barkod_id or not magaza_id:
            atlanmis += 1
            continue

        try:
            miktar = float(str(row.get("Miktar", 0)).replace(',', '.'))
        except (ValueError, TypeError):
            miktar = 0.0

        indirim = indirim_oran_duzenle(row.get("%"))

        stok_rows.append((barkod_id, magaza_id, miktar, indirim))

    execute_values(cur, """
        INSERT INTO stoklar (barkod_id, magaza_id, miktar, indirim_orani)
        VALUES %s
        ON CONFLICT (barkod_id, magaza_id) DO UPDATE SET
          miktar        = EXCLUDED.miktar,
          indirim_orani = EXCLUDED.indirim_orani
    """, stok_rows)
    print(f"  >> {len(stok_rows)} stok satiri eklendi/guncellendi")
    if atlanmis:
        print(f"  !! {atlanmis} satir atlandi (barkod veya magaza eslesmedi)")


# ──────────────────────────────────────────────────────────────
# 3. Excel: Satış Verisi (satislar) — birikimli, eski veriler silinmez
# ──────────────────────────────────────────────────────────────
def import_satis(dosya_yolu, cur):
    print(f"[1/2] Satış verisi dosyası okunuyor: {dosya_yolu}")
    df = pd.read_excel(dosya_yolu, sheet_name=0, dtype=str)
    df.columns = [str(c).strip() for c in df.columns]

    # id eşlemeleri
    cur.execute("SELECT magaza_kodu, id FROM magazalar WHERE magaza_kodu IS NOT NULL")
    mag_id_map = {row[0]: row[1] for row in cur.fetchall()}

    cur.execute("SELECT barkod, id FROM barkodlar")
    barkod_id_map = {row[0]: row[1] for row in cur.fetchall()}

    satis_rows = []
    atlanan_sifir    = 0
    atlanan_magaza   = set()
    atlanan_barkod   = set()
    atlanan_bos      = 0

    for _, row in df.iterrows():
        mag_kodu = temizle(row.get("Alt Yeri"))
        barkod   = temizle(row.get("Barkod"))
        if not mag_kodu or not barkod:
            atlanan_bos += 1
            continue

        magaza_id = mag_id_map.get(mag_kodu)
        barkod_id = barkod_id_map.get(barkod)

        if not magaza_id:
            atlanan_magaza.add(mag_kodu)
            continue
        if not barkod_id:
            atlanan_barkod.add(barkod)
            continue

        try:
            adet = float(str(row.get("Miktar", 0)).replace(',', '.'))
        except (ValueError, TypeError):
            adet = 0.0

        if adet < 0:
            atlanan_sifir += 1
            continue

        satis_rows.append((magaza_id, barkod_id, adet))

    if not satis_rows:
        print(f"  !! Eklenecek satır bulunamadı.")
    else:
        # Mevcut verileri SİLMEDEN üstüne ekle
        execute_values(cur, """
            INSERT INTO satislar (magaza_id, barkod_id, adet, satis_tarihi)
            VALUES %s
        """, [(r[0], r[1], r[2]) for r in satis_rows],
        template="(%s, %s, %s, CURRENT_DATE)")
        print(f"  >> {len(satis_rows)} satış kaydı eklendi")

    toplam_atlanan = atlanan_sifir + len(atlanan_magaza) + len(atlanan_barkod) + atlanan_bos
    if toplam_atlanan:
        print(f"  !! Toplam {toplam_atlanan} satır atlandı:")
        if atlanan_sifir:
            print(f"       - Miktar = 0 olan satırlar       : {atlanan_sifir}")
        if atlanan_bos:
            print(f"       - Boş Alt Yeri veya Barkod        : {atlanan_bos}")
        if atlanan_magaza:
            print(f"       - Mağaza tablosunda bulunmayan    : {len(atlanan_magaza)} benzersiz kod")
            for k in sorted(atlanan_magaza):
                print(f"           {k}")
        if atlanan_barkod:
            print(f"       - Barkod tablosunda bulunmayan    : {len(atlanan_barkod)} benzersiz barkod")
            if len(atlanan_barkod) <= 20:
                for b in sorted(atlanan_barkod):
                    print(f"           {b}")
            else:
                print(f"           (ilk 20 örnek)")
                for b in sorted(atlanan_barkod)[:20]:
                    print(f"           {b}")


# ──────────────────────────────────────────────────────────────
# Ana akış
# ──────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tanimli", help="Tanımlı beden Excel dosyası")
    parser.add_argument("--magaza",  help="Mağaza stok Excel dosyası")
    parser.add_argument("--satis",   help="Satış verisi Excel dosyası")
    args = parser.parse_args()

    conn = baglanti()
    conn.autocommit = False
    cur = conn.cursor()

    try:
        if args.satis:
            import_satis(args.satis, cur)
            conn.commit()
            print("[2/2] Satış verileri başarıyla aktarıldı!")
        elif args.tanimli and args.magaza:
            import_tanimli(args.tanimli, cur)
            print("[2/4] urunler ve barkodlar kaydedildi")
            import_magaza(args.magaza, cur)
            conn.commit()
            print("[4/4] Tüm veriler başarıyla aktarıldı!")
        else:
            print("Kullanım:")
            print("  python import_excel.py --tanimli 'dosya.xlsx' --magaza 'dosya.xlsx'")
            print("  python import_excel.py --satis 'dosya.xlsx'")
    except Exception as e:
        conn.rollback()
        print(f"HATA: {e}")
        raise
    finally:
        cur.close()
        conn.close()

if __name__ == "__main__":
    main()
