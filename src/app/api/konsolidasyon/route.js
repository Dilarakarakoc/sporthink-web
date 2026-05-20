import pool from '../../db';

export const dynamic = 'force-dynamic';

const LIMIT = 100;

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const kritikOran = parseInt(searchParams.get('oran') || '60');
  const sqlMod = searchParams.get('mod') || null;
  const parseMulti = v => v ? v.split(',').filter(Boolean) : null;

  const sqlMarka     = parseMulti(searchParams.get('marka'));
  const sqlSezon     = parseMulti(searchParams.get('sezon'));
  const sqlAnagrup   = parseMulti(searchParams.get('anagrup'));
  const sqlUrunGrubu = parseMulti(searchParams.get('urun_grubu'));
  const sqlUrunTipi  = parseMulti(searchParams.get('urun_tipi'));
  const sqlCinsiyet  = parseMulti(searchParams.get('cinsiyet'));
  const sqlMevsim    = parseMulti(searchParams.get('mevsim'));
  const sqlKategori  = parseMulti(searchParams.get('kategori'));
  const kaynak = parseMulti(searchParams.get('kaynak')); // $11
  const hedef  = parseMulti(searchParams.get('hedef'));  // $12
  const page   = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const offset = (page - 1) * LIMIT;

  // $1–$10
  const baseParams = [
    sqlMarka, sqlSezon, sqlAnagrup, sqlUrunGrubu, sqlUrunTipi,
    sqlCinsiyet, sqlMevsim, sqlKategori, kritikOran, sqlMod,
  ];

  const cteSql = `
    WITH
    MevcutSezon AS (
      SELECT sezon FROM urunler ORDER BY sezon DESC LIMIT 1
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
    HedefMagazalar AS (
      SELECT id AS magaza_id, magaza_adi
      FROM magazalar
      WHERE COALESCE(magaza_tipi, '') NOT ILIKE '%DEPO%'
        AND magaza_adi NOT ILIKE '%MERKEZ%'
        AND COALESCE(magaza_tipi, '') NOT ILIKE '%OUTLET%'
    ),
    StokluCiftler AS (
      SELECT DISTINCT s.magaza_id, fb.urun_id
      FROM stoklar s
      JOIN FiltrelijBedenler fb ON fb.barkod_id = s.barkod_id
      JOIN HedefMagazalar hm ON hm.magaza_id = s.magaza_id
      WHERE s.miktar > 0
    ),
    MagazaUrunBulunurluk AS (
      SELECT
        sc.magaza_id, hm.magaza_adi,
        sc.urun_id,
        COUNT(fb.barkod_id) AS tanimli_beden,
        COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0) AS mevcut_beden,
        ROUND(
          COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0)::numeric
          / NULLIF(COUNT(fb.barkod_id), 0) * 100, 2
        ) AS bulunurluk_orani
      FROM StokluCiftler sc
      JOIN HedefMagazalar hm ON hm.magaza_id = sc.magaza_id
      JOIN FiltrelijBedenler fb ON fb.urun_id = sc.urun_id
      LEFT JOIN stoklar s ON s.barkod_id = fb.barkod_id AND s.magaza_id = sc.magaza_id
      GROUP BY sc.magaza_id, hm.magaza_adi, sc.urun_id
      HAVING COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0) > 0
    ),
    KirikUrunler AS (
      SELECT urun_id
      FROM MagazaUrunBulunurluk
      GROUP BY urun_id
      HAVING (
        ($10 = 'beden' AND MAX(mevcut_beden) <= 2)
        OR
        ($10 IS DISTINCT FROM 'beden' AND MAX(bulunurluk_orani) < $9)
      )
      AND COUNT(DISTINCT magaza_id) >= 2
    ),
    UrunMagazaSatis AS (
      SELECT b.urun_id, sat.magaza_id, SUM(sat.adet) AS toplam_satis
      FROM satislar sat
      JOIN barkodlar b ON b.id = sat.barkod_id
      WHERE b.urun_id IN (SELECT urun_id FROM KirikUrunler)
      GROUP BY b.urun_id, sat.magaza_id
    ),
    UrunMagazaStok AS (
      SELECT fb.urun_id, s.magaza_id, SUM(s.miktar) AS toplam_stok
      FROM stoklar s
      JOIN FiltrelijBedenler fb ON fb.barkod_id = s.barkod_id
      JOIN HedefMagazalar hm ON hm.magaza_id = s.magaza_id
      WHERE s.miktar > 0
        AND fb.urun_id IN (SELECT urun_id FROM KirikUrunler)
      GROUP BY fb.urun_id, s.magaza_id
    ),
    HedefMagaza AS (
      SELECT DISTINCT ON (ums.urun_id)
        ums.urun_id,
        ums.magaza_id AS hedef_magaza_id,
        m.magaza_adi AS hedef_magaza,
        COALESCE(us.toplam_satis, 0) AS hedef_satis
      FROM UrunMagazaStok ums
      JOIN HedefMagazalar m ON m.magaza_id = ums.magaza_id
      LEFT JOIN UrunMagazaSatis us ON us.urun_id = ums.urun_id AND us.magaza_id = ums.magaza_id
      ORDER BY ums.urun_id, COALESCE(us.toplam_satis, 0) DESC, ums.toplam_stok DESC
    ),
    MevzutBedenler AS (
      SELECT DISTINCT fb.urun_id, fb.barkod_id
      FROM FiltrelijBedenler fb
      JOIN stoklar s ON s.barkod_id = fb.barkod_id
      JOIN HedefMagazalar hm ON hm.magaza_id = s.magaza_id
      WHERE s.miktar > 0
        AND fb.urun_id IN (SELECT urun_id FROM KirikUrunler)
    ),
    SonrasiBulunurluk AS (
      SELECT
        fb.urun_id,
        COUNT(DISTINCT mb.barkod_id) AS sonrasi_mevcut_beden,
        COUNT(DISTINCT fb.barkod_id) AS tanimli_beden
      FROM FiltrelijBedenler fb
      LEFT JOIN MevzutBedenler mb ON mb.urun_id = fb.urun_id AND mb.barkod_id = fb.barkod_id
      WHERE fb.urun_id IN (SELECT urun_id FROM KirikUrunler)
      GROUP BY fb.urun_id
    ),
    KisitliMagazalar AS (
      SELECT DISTINCT magaza_id FROM magaza_marka_izin
    ),
    KonsolidasyonOneriler AS (
      SELECT
        fb.urun_id, fb.stok_kodu, fb.stok_adi, fb.marka_adi, fb.sezon,
        fb.cinsiyet, fb.anagrup, fb.renk, fb.urun_tipi, fb.urun_grubu,
        fb.spor_kategorisi, fb.mevsim, fb.beden, fb.barkod, fb.indirim_orani,
        hm_d.hedef_magaza_id, hm_d.hedef_magaza, hm_d.hedef_satis,
        m_k.magaza_adi AS kaynak_magaza,
        s_k.miktar AS transfer_miktar,
        ROUND(sb.sonrasi_mevcut_beden::numeric / NULLIF(sb.tanimli_beden, 0) * 100, 0) AS sonrasi_bulunurluk,
        sb.tanimli_beden
      FROM FiltrelijBedenler fb
      JOIN KirikUrunler ku ON ku.urun_id = fb.urun_id
      JOIN HedefMagaza hm_d ON hm_d.urun_id = fb.urun_id
      JOIN stoklar s_k ON s_k.barkod_id = fb.barkod_id AND s_k.miktar > 0
      JOIN HedefMagazalar m_k ON m_k.magaza_id = s_k.magaza_id
      JOIN SonrasiBulunurluk sb ON sb.urun_id = fb.urun_id
      WHERE s_k.magaza_id != hm_d.hedef_magaza_id
        AND NOT EXISTS (
          SELECT 1 FROM stoklar s_h
          WHERE s_h.barkod_id = fb.barkod_id
            AND s_h.magaza_id = hm_d.hedef_magaza_id
            AND s_h.miktar > 0
        )
    )
  `;

  const izinFiltre = `(km.magaza_id IS NULL OR EXISTS (
    SELECT 1 FROM magaza_marka_izin mmi
    WHERE mmi.magaza_id = ko.hedef_magaza_id AND mmi.marka_adi = ko.marka_adi
  ))`;

  const mainSql = `
    ${cteSql}
    SELECT ko.*, COUNT(*) OVER() AS toplam_kayit
    FROM KonsolidasyonOneriler ko
    LEFT JOIN KisitliMagazalar km ON km.magaza_id = ko.hedef_magaza_id
    WHERE ${izinFiltre}
      AND (COALESCE(array_length($11::text[], 1), 0) = 0 OR ko.kaynak_magaza = ANY($11::text[]))
      AND (COALESCE(array_length($12::text[], 1), 0) = 0 OR ko.hedef_magaza = ANY($12::text[]))
    ORDER BY ko.stok_adi, ko.hedef_magaza, ko.kaynak_magaza, ko.beden
    LIMIT $13 OFFSET $14
  `;

  const optsSql = `
    ${cteSql}
    SELECT DISTINCT ko.kaynak_magaza, ko.hedef_magaza
    FROM KonsolidasyonOneriler ko
    LEFT JOIN KisitliMagazalar km ON km.magaza_id = ko.hedef_magaza_id
    WHERE ${izinFiltre}
    ORDER BY ko.kaynak_magaza, ko.hedef_magaza
  `;

  const all = searchParams.get('all') === '1';
  const isFirstLoad = page === 1 && !kaynak && !hedef;

  const allSql = `
    ${cteSql}
    SELECT ko.*
    FROM KonsolidasyonOneriler ko
    LEFT JOIN KisitliMagazalar km ON km.magaza_id = ko.hedef_magaza_id
    WHERE ${izinFiltre}
    ORDER BY ko.stok_adi, ko.hedef_magaza, ko.kaynak_magaza, ko.beden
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
