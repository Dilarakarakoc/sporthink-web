import pool from '../../db';

export const dynamic = 'force-dynamic';

const LIMIT = 100;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const parseMulti = v => v ? v.split(',').filter(Boolean) : null;

  const sqlMarka     = parseMulti(searchParams.get('marka'));
  const sqlSezon     = parseMulti(searchParams.get('sezon'));
  const sqlAnagrup   = parseMulti(searchParams.get('anagrup'));
  const sqlUrunGrubu = parseMulti(searchParams.get('urun_grubu'));
  const sqlUrunTipi  = parseMulti(searchParams.get('urun_tipi'));
  const sqlCinsiyet  = parseMulti(searchParams.get('cinsiyet'));
  const sqlMevsim    = parseMulti(searchParams.get('mevsim'));
  const sqlKategori  = parseMulti(searchParams.get('kategori'));
  const kritikOran   = parseInt(searchParams.get('oran') || '60'); // $9
  const sqlMod       = searchParams.get('mod') || null;            // $10
  const kaynak = parseMulti(searchParams.get('kaynak')); // $11
  const hedef  = parseMulti(searchParams.get('hedef'));  // $12
  const page   = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const offset = (page - 1) * LIMIT;

  // $1–$10
  const baseParams = [sqlMarka, sqlSezon, sqlAnagrup, sqlUrunGrubu, sqlUrunTipi, sqlCinsiyet, sqlMevsim, sqlKategori, kritikOran, sqlMod];

  const cteSql = `
    WITH
    AktifSezon AS (
      SELECT value AS yil FROM settings WHERE key = 'aktif_sezon_yili'
    ),
    TumOutletler AS (
      SELECT m.id AS hedef_magaza_id, m.magaza_adi AS hedef_magaza
      FROM magazalar m
      WHERE m.magaza_tipi = 'Outlet Mağaza'
    ),
    Son14GunSatis AS (
      SELECT magaza_id, barkod_id, SUM(adet) AS toplam_satis
      FROM satislar
      WHERE satis_tarihi >= CURRENT_DATE - INTERVAL '14 days'
      GROUP BY magaza_id, barkod_id
    ),
    FiltrelijBedenler AS (
      SELECT b.id AS barkod_id, b.urun_id, b.beden, b.barkod,
             u.stok_kodu, u.stok_adi, u.marka_adi, u.sezon, u.cinsiyet,
             u.anagrup, u.renk, u.indirim_orani, u.urun_tipi, u.urun_grubu,
             u.spor_kategorisi, u.mevsim
      FROM barkodlar b
      JOIN urunler u ON u.id = b.urun_id
      WHERE ($1::text[]  IS NULL OR u.marka_adi      ILIKE ANY($1::text[]))
        AND ($2::text[]  IS NULL OR u.sezon           ILIKE ANY($2::text[]))
        AND ($3::text[]  IS NULL OR u.anagrup         ILIKE ANY($3::text[]))
        AND ($4::text[]  IS NULL OR u.urun_grubu      ILIKE ANY($4::text[]))
        AND ($5::text[]  IS NULL OR u.urun_tipi       ILIKE ANY($5::text[]))
        AND ($6::text[]  IS NULL OR u.cinsiyet        ILIKE ANY($6::text[]))
        AND ($7::text[]  IS NULL OR u.mevsim          ILIKE ANY($7::text[]))
        AND ($8::text[]  IS NULL OR u.spor_kategorisi ILIKE ANY($8::text[]))
    ),
    EligibleBarcodes AS (
      SELECT DISTINCT st.barkod_id
      FROM stoklar st
      JOIN FiltrelijBedenler fb ON fb.barkod_id = st.barkod_id
      JOIN magazalar m ON m.id = st.magaza_id
      CROSS JOIN AktifSezon ak
      WHERE st.miktar > 0
        AND fb.sezon NOT LIKE (ak.yil || '%')
        AND (
          (m.magaza_tipi IN ('Inlet Mağaza', 'Hibrit Mağaza', 'Hummel Mağaza')
           AND fb.indirim_orani IS NOT NULL
           AND fb.indirim_orani::numeric > 0)
          OR m.magaza_tipi IN ('DEPO-1', 'DEPO-2')
        )
    ),
    MagazaUrunBedenSayisi AS (
      SELECT fb.urun_id, st.magaza_id, COUNT(DISTINCT fb.barkod_id) AS beden_sayisi
      FROM stoklar st
      JOIN FiltrelijBedenler fb ON fb.barkod_id = st.barkod_id
      JOIN magazalar m ON m.id = st.magaza_id
      WHERE st.miktar > 0
        AND m.magaza_tipi IN ('Inlet Mağaza', 'Hibrit Mağaza', 'Hummel Mağaza')
      GROUP BY fb.urun_id, st.magaza_id
    ),
    BestOutletPerBarkod AS (
      SELECT DISTINCT ON (barkod_id)
        barkod_id, hedef_magaza_id, hedef_magaza
      FROM (
        SELECT
          eb.barkod_id,
          o.hedef_magaza_id,
          o.hedef_magaza,
          COALESCE(SUM(s.adet), 0) AS outlet_satis
        FROM EligibleBarcodes eb
        CROSS JOIN TumOutletler o
        LEFT JOIN satislar s ON s.barkod_id = eb.barkod_id AND s.magaza_id = o.hedef_magaza_id
        GROUP BY eb.barkod_id, o.hedef_magaza_id, o.hedef_magaza
      ) ranked
      ORDER BY barkod_id, outlet_satis DESC, hedef_magaza_id
    ),
    MagazadanOutlet AS (
      SELECT
        m.magaza_adi AS kaynak_magaza,
        m.magaza_tipi AS kaynak_tipi,
        eo.hedef_magaza,
        eo.hedef_magaza_id,
        fb.barkod,
        fb.beden,
        fb.stok_kodu,
        fb.stok_adi,
        fb.marka_adi,
        fb.sezon,
        fb.renk,
        fb.cinsiyet,
        fb.anagrup,
        fb.spor_kategorisi,
        fb.urun_grubu,
        fb.mevsim,
        fb.urun_tipi,
        fb.indirim_orani,
        st.miktar AS onerilen_miktar
      FROM stoklar st
      JOIN FiltrelijBedenler fb ON fb.barkod_id = st.barkod_id
      JOIN magazalar m ON m.id = st.magaza_id
      JOIN BestOutletPerBarkod eo ON eo.barkod_id = st.barkod_id
      LEFT JOIN Son14GunSatis s14 ON s14.barkod_id = st.barkod_id AND s14.magaza_id = st.magaza_id
      LEFT JOIN MagazaUrunBedenSayisi mub ON mub.urun_id = fb.urun_id AND mub.magaza_id = st.magaza_id
      CROSS JOIN AktifSezon ak
      WHERE st.miktar > 0
        AND m.magaza_tipi IN ('Inlet Mağaza', 'Hibrit Mağaza', 'Hummel Mağaza')
        AND fb.sezon NOT LIKE (ak.yil || '%')
        AND fb.indirim_orani IS NOT NULL
        AND fb.indirim_orani::numeric > 0
        AND (
          ($10 = 'beden' AND COALESCE(mub.beden_sayisi, 0) <= 2)
          OR ($10 IS DISTINCT FROM 'beden' AND COALESCE(s14.toplam_satis, 0) <= GREATEST(1, FLOOR($9::numeric / 30)))
        )
    ),
    DepdanOutlet AS (
      SELECT
        m.magaza_adi AS kaynak_magaza,
        m.magaza_tipi AS kaynak_tipi,
        eo.hedef_magaza,
        eo.hedef_magaza_id,
        fb.barkod,
        fb.beden,
        fb.stok_kodu,
        fb.stok_adi,
        fb.marka_adi,
        fb.sezon,
        fb.renk,
        fb.cinsiyet,
        fb.anagrup,
        fb.spor_kategorisi,
        fb.urun_grubu,
        fb.mevsim,
        fb.urun_tipi,
        fb.indirim_orani,
        st.miktar AS onerilen_miktar
      FROM stoklar st
      JOIN FiltrelijBedenler fb ON fb.barkod_id = st.barkod_id
      JOIN magazalar m ON m.id = st.magaza_id
      JOIN BestOutletPerBarkod eo ON eo.barkod_id = st.barkod_id
      CROSS JOIN AktifSezon ak
      WHERE st.miktar > 0
        AND m.magaza_tipi IN ('DEPO-1', 'DEPO-2')
        AND fb.sezon NOT LIKE (ak.yil || '%')
    ),
    TumOutlet AS (
      SELECT * FROM MagazadanOutlet
      UNION ALL
      SELECT * FROM DepdanOutlet
    )
  `;

  const mainSql = `
    ${cteSql}
    SELECT *, COUNT(*) OVER() AS toplam_kayit
    FROM TumOutlet
    WHERE (COALESCE(array_length($11::text[], 1), 0) = 0 OR kaynak_magaza = ANY($11::text[]))
      AND (COALESCE(array_length($12::text[], 1), 0) = 0 OR hedef_magaza  = ANY($12::text[]))
    ORDER BY kaynak_magaza, stok_kodu, beden
    LIMIT $13 OFFSET $14
  `;

  const optsSql = `
    ${cteSql}
    SELECT DISTINCT kaynak_magaza, hedef_magaza
    FROM TumOutlet
    ORDER BY kaynak_magaza, hedef_magaza
  `;

  const all = searchParams.get('all') === '1';
  const isFirstLoad = page === 1 && !kaynak && !hedef;

  const allSql = `
    ${cteSql}
    SELECT *
    FROM TumOutlet
    ORDER BY kaynak_magaza, stok_kodu, beden
  `;

  try {
    if (all) {
      const result = await pool.query(allSql, baseParams);
      return Response.json({ rows: result.rows });
    }

    let mainResult, optsResult;
    if (isFirstLoad) {
      [mainResult, optsResult] = await Promise.all([
        pool.query(mainSql, [...baseParams, kaynak, hedef, LIMIT, offset]),
        pool.query(optsSql, baseParams),
      ]);
    } else {
      mainResult = await pool.query(mainSql, [...baseParams, kaynak, hedef, LIMIT, offset]);
    }

    return Response.json({
      rows: mainResult.rows,
      kaynaklar: optsResult ? [...new Set(optsResult.rows.map(r => r.kaynak_magaza))].sort() : undefined,
      hedefler:  optsResult ? [...new Set(optsResult.rows.map(r => r.hedef_magaza))].sort()  : undefined,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
