import { NextResponse } from 'next/server';
import pool from '../../../db';

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const magaza = searchParams.get('magaza');
  const seciliMagazalar = magaza ? magaza.split(',').filter(Boolean) : [];
  const isSirketModu = seciliMagazalar.length === 0;

  const parseMulti = (key) => {
    const val = searchParams.get(key);
    return val ? val.split(',').filter(Boolean) : null;
  };

  const sqlMagazaParam    = seciliMagazalar.length > 0 ? seciliMagazalar : null;
  const sqlAnaGrupParam   = parseMulti('anagrup');
  const sqlUrunGrubuParam = parseMulti('urun_grubu');
  const sqlUrunTipiParam  = parseMulti('urun_tipi');
  const sqlMarkaParam     = parseMulti('marka');
  const sqlSezonParam     = parseMulti('sezon');
  const sqlRenkParam      = parseMulti('renk');
  const sqlCinsiyetParam  = parseMulti('cinsiyet');
  const sqlKategoriParam  = parseMulti('kategori');
  const sqlMevsimParam    = parseMulti('mevsim');

  try {
    let result;

    if (isSirketModu) {
      result = await pool.query(`
        WITH GlobalBedenler AS (
          SELECT urun_id, COUNT(*) AS tanimli_beden_sayisi FROM barkodlar GROUP BY urun_id
        ),
        SirketteMevcut AS (
          SELECT b.urun_id, b.beden, SUM(s.miktar) AS toplam_miktar
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN urunler u   ON u.id = b.urun_id
          WHERE
            ($1::text[] IS NULL OR u.anagrup          ILIKE ANY($1::text[]))
            AND ($2::text[] IS NULL OR u.urun_grubu   ILIKE ANY($2::text[]))
            AND ($3::text[] IS NULL OR u.urun_tipi    ILIKE ANY($3::text[]))
            AND ($4::text[] IS NULL OR u.marka_adi    ILIKE ANY($4::text[]))
            AND ($5::text[] IS NULL OR u.sezon        ILIKE ANY($5::text[]))
            AND ($6::text[] IS NULL OR u.renk         ILIKE ANY($6::text[]))
            AND ($7::text[] IS NULL OR u.cinsiyet     ILIKE ANY($7::text[]))
            AND ($8::text[] IS NULL OR u.spor_kategorisi ILIKE ANY($8::text[]))
            AND ($9::text[] IS NULL OR u.mevsim       ILIKE ANY($9::text[]))
          GROUP BY b.urun_id, b.beden
          HAVING SUM(s.miktar) > 0
        )
        SELECT
          'Şirket' AS magaza_adi,
          u.stok_kodu, u.stok_adi, u.marka_adi,
          u.renk, u.sezon, u.anagrup, u.spor_kategorisi, u.urun_tipi, u.urun_grubu, u.cinsiyet, u.mevsim,
          gb.tanimli_beden_sayisi,
          COUNT(sm.beden) AS magaza_mevcut_sayisi,
          ROUND(COUNT(sm.beden)::numeric / gb.tanimli_beden_sayisi::numeric * 100, 2) AS magaza_bulunurluk_orani
        FROM SirketteMevcut sm
        JOIN urunler u ON u.id = sm.urun_id
        JOIN GlobalBedenler gb ON gb.urun_id = sm.urun_id
        GROUP BY
          u.id, u.stok_kodu, u.stok_adi, u.marka_adi,
          u.renk, u.sezon, u.anagrup, u.spor_kategorisi, u.urun_tipi, u.urun_grubu, u.cinsiyet, u.mevsim,
          gb.tanimli_beden_sayisi
        ORDER BY magaza_bulunurluk_orani ASC
      `, [
        sqlAnaGrupParam, sqlUrunGrubuParam, sqlUrunTipiParam,
        sqlMarkaParam, sqlSezonParam, sqlRenkParam,
        sqlCinsiyetParam, sqlKategoriParam, sqlMevsimParam,
      ]);
    } else {
      result = await pool.query(`
        WITH GlobalBedenler AS (
          SELECT urun_id, COUNT(*) AS tanimli_beden_sayisi FROM barkodlar GROUP BY urun_id
        ),
        MevcutStok AS (
          SELECT
            m.magaza_adi, u.id AS urun_id, u.stok_kodu, u.stok_adi, u.marka_adi,
            u.renk, u.sezon, u.anagrup, u.spor_kategorisi, u.urun_tipi, u.urun_grubu, u.cinsiyet, u.mevsim,
            b.beden, s.miktar
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN urunler u   ON u.id = b.urun_id
          JOIN magazalar m ON m.id = s.magaza_id
          WHERE s.miktar > 0
            AND ($1::text[]  IS NULL OR m.magaza_adi      ILIKE ANY($1::text[]))
            AND ($2::text[]  IS NULL OR u.anagrup          ILIKE ANY($2::text[]))
            AND ($3::text[]  IS NULL OR u.urun_grubu       ILIKE ANY($3::text[]))
            AND ($4::text[]  IS NULL OR u.urun_tipi        ILIKE ANY($4::text[]))
            AND ($5::text[]  IS NULL OR u.marka_adi        ILIKE ANY($5::text[]))
            AND ($6::text[]  IS NULL OR u.sezon            ILIKE ANY($6::text[]))
            AND ($7::text[]  IS NULL OR u.renk             ILIKE ANY($7::text[]))
            AND ($8::text[]  IS NULL OR u.cinsiyet         ILIKE ANY($8::text[]))
            AND ($9::text[]  IS NULL OR u.spor_kategorisi  ILIKE ANY($9::text[]))
            AND ($10::text[] IS NULL OR u.mevsim           ILIKE ANY($10::text[]))
        )
        SELECT
          ms.magaza_adi, ms.stok_kodu, ms.stok_adi, ms.marka_adi,
          ms.renk, ms.sezon, ms.anagrup, ms.spor_kategorisi, ms.urun_tipi, ms.urun_grubu, ms.cinsiyet, ms.mevsim,
          gb.tanimli_beden_sayisi,
          COUNT(*) AS magaza_mevcut_sayisi,
          ROUND(COUNT(*)::numeric / gb.tanimli_beden_sayisi::numeric * 100, 2) AS magaza_bulunurluk_orani
        FROM MevcutStok ms
        JOIN GlobalBedenler gb ON gb.urun_id = ms.urun_id
        GROUP BY
          ms.magaza_adi, ms.urun_id, ms.stok_kodu, ms.stok_adi, ms.marka_adi,
          ms.renk, ms.sezon, ms.anagrup, ms.spor_kategorisi, ms.urun_tipi, ms.urun_grubu, ms.cinsiyet, ms.mevsim,
          gb.tanimli_beden_sayisi
        ORDER BY ms.magaza_adi ASC, magaza_bulunurluk_orani ASC
      `, [
        sqlMagazaParam, sqlAnaGrupParam, sqlUrunGrubuParam, sqlUrunTipiParam,
        sqlMarkaParam, sqlSezonParam, sqlRenkParam,
        sqlCinsiyetParam, sqlKategoriParam, sqlMevsimParam,
      ]);
    }

    return NextResponse.json({ rows: result.rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
