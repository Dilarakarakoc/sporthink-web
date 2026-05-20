import pool from '../../db';

export const dynamic = 'force-dynamic';

const LIMIT = 100;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const parseMulti = v => v ? v.split(',').filter(Boolean) : null;

  // $1–$8: ürün filtreleri (kırıklık analizi ile paylaşılan)
  const sqlMarka     = parseMulti(searchParams.get('marka'));
  const sqlSezon     = parseMulti(searchParams.get('sezon'));
  const sqlAnagrup   = parseMulti(searchParams.get('anagrup'));
  const sqlUrunGrubu = parseMulti(searchParams.get('urun_grubu'));
  const sqlUrunTipi  = parseMulti(searchParams.get('urun_tipi'));
  const sqlCinsiyet  = parseMulti(searchParams.get('cinsiyet'));
  const sqlMevsim    = parseMulti(searchParams.get('mevsim'));
  const sqlKategori  = parseMulti(searchParams.get('kategori'));

  // $9: mağaza filtresi (sekmede seçilen)
  const sqlMagaza  = parseMulti(searchParams.get('magaza'));
  // $10: öneri türü filtresi
  const oneriTuru  = searchParams.get('oneri_turu') || null;

  const format     = searchParams.get('format') || null;
  const page       = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const offset     = (page - 1) * LIMIT;

  const baseParams = [
    sqlMarka, sqlSezon, sqlAnagrup, sqlUrunGrubu, sqlUrunTipi,
    sqlCinsiyet, sqlMevsim, sqlKategori,
  ];

  const cteSql = `
    WITH
    Son14GunSatis AS (
      SELECT magaza_id, barkod_id, SUM(adet) AS toplam_satis
      FROM satislar
      WHERE satis_tarihi >= CURRENT_DATE - INTERVAL '14 days'
      GROUP BY magaza_id, barkod_id
    ),
    IndirimOneriler AS (
      SELECT
        m.magaza_adi,
        m.magaza_tipi,
        b.barkod,
        b.beden,
        u.stok_kodu,
        u.stok_adi,
        u.marka_adi,
        u.sezon,
        u.renk,
        u.cinsiyet,
        u.anagrup,
        u.spor_kategorisi,
        u.urun_grubu,
        u.mevsim,
        u.urun_tipi,
        u.indirim_orani,
        COALESCE(s14.toplam_satis, 0) AS satis_14_gun,
        CASE
          WHEN NULLIF(trim(COALESCE(u.indirim_orani::text, '')), '') IS NULL THEN 'uygulanabilir'
          WHEN NULLIF(trim(COALESCE(u.indirim_orani::text, '')), '')::numeric = 0 THEN 'uygulanabilir'
          ELSE 'arttirabilir'
        END AS oneri_turu
      FROM stoklar st
      JOIN barkodlar b ON b.id = st.barkod_id
      JOIN urunler u ON u.id = b.urun_id
      JOIN magazalar m ON m.id = st.magaza_id
      LEFT JOIN Son14GunSatis s14 ON s14.barkod_id = st.barkod_id AND s14.magaza_id = st.magaza_id
      WHERE st.miktar > 0
        AND m.magaza_tipi IN ('Inlet Mağaza', 'Hibrit Mağaza', 'Hummel Mağaza', 'Outlet Mağaza')
        AND COALESCE(s14.toplam_satis, 0) <= 2
        AND ($1::text[] IS NULL OR u.marka_adi      ILIKE ANY($1::text[]))
        AND ($2::text[] IS NULL OR u.sezon           ILIKE ANY($2::text[]))
        AND ($3::text[] IS NULL OR u.anagrup         ILIKE ANY($3::text[]))
        AND ($4::text[] IS NULL OR u.urun_grubu      ILIKE ANY($4::text[]))
        AND ($5::text[] IS NULL OR u.urun_tipi       ILIKE ANY($5::text[]))
        AND ($6::text[] IS NULL OR u.cinsiyet        ILIKE ANY($6::text[]))
        AND ($7::text[] IS NULL OR u.mevsim          ILIKE ANY($7::text[]))
        AND ($8::text[] IS NULL OR u.spor_kategorisi ILIKE ANY($8::text[]))
    )
  `;

  if (format === 'csv') {
    const csvSql = `
      ${cteSql}
      SELECT *
      FROM IndirimOneriler
      WHERE ($9::text[] IS NULL OR magaza_adi = ANY($9::text[]))
        AND ($10::text IS NULL OR oneri_turu = $10)
      ORDER BY magaza_adi, stok_kodu, beden
    `;
    try {
      const result = await pool.query(csvSql, [...baseParams, sqlMagaza, oneriTuru]);
      const headers = ['magaza_adi','magaza_tipi','stok_kodu','stok_adi','marka_adi','sezon','renk','cinsiyet','anagrup','spor_kategorisi','urun_grubu','mevsim','urun_tipi','beden','barkod','indirim_orani','satis_14_gun','oneri_turu'];
      const csv = '﻿' + headers.join(';') + '\n' + result.rows.map(r => headers.map(h => String(r[h] ?? '')).join(';')).join('\n');
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="indirim-onerileri.csv"',
        },
      });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  const mainSql = `
    ${cteSql}
    SELECT *, COUNT(*) OVER() AS toplam_kayit
    FROM IndirimOneriler
    WHERE ($9::text[] IS NULL OR magaza_adi = ANY($9::text[]))
      AND ($10::text IS NULL OR oneri_turu = $10)
    ORDER BY magaza_adi, stok_kodu, beden
    LIMIT $11 OFFSET $12
  `;

  const optsSql = `
    ${cteSql}
    SELECT DISTINCT magaza_adi
    FROM IndirimOneriler
    ORDER BY magaza_adi
  `;

  const all = searchParams.get('all') === '1';
  const isFirstLoad = page === 1 && !sqlMagaza && !oneriTuru;

  const allSql = `
    ${cteSql}
    SELECT *
    FROM IndirimOneriler
    WHERE ($9::text[] IS NULL OR magaza_adi = ANY($9::text[]))
      AND ($10::text IS NULL OR oneri_turu = $10)
    ORDER BY magaza_adi, stok_kodu, beden
  `;

  try {
    if (all) {
      const result = await pool.query(allSql, [...baseParams, sqlMagaza, oneriTuru]);
      return Response.json({ rows: result.rows });
    }

    let mainResult, optsResult;
    if (isFirstLoad) {
      [mainResult, optsResult] = await Promise.all([
        pool.query(mainSql, [...baseParams, sqlMagaza, oneriTuru, LIMIT, offset]),
        pool.query(optsSql, baseParams),
      ]);
    } else {
      mainResult = await pool.query(mainSql, [...baseParams, sqlMagaza, oneriTuru, LIMIT, offset]);
    }

    return Response.json({
      rows: mainResult.rows,
      magazalar: optsResult ? optsResult.rows.map(r => r.magaza_adi) : undefined,
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
