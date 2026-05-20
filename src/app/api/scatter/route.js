import { NextResponse } from 'next/server';
import pool from '../../db';

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const bazinda  = ['urun_grubu', 'urun', 'magaza'].includes(searchParams.get('bazinda'))
    ? searchParams.get('bazinda') : 'urun_grubu';
  const stokTipi = searchParams.get('stok_tipi') === 'depo' ? 'depo' : 'sirket';
  const magazaAdi = searchParams.get('magaza')     || null; // urun_grubu modunda mağaza filtresi
  const grupAdi   = searchParams.get('urun_grubu') || null; // magaza modunda grup filtresi

  const params = [];

  // ------------------------------------------------------------------
  // ÜRÜN GRUBU BAZLI
  // ------------------------------------------------------------------
  if (bazinda === 'urun_grubu') {
    if (magazaAdi) params.push(magazaAdi);
    const mp = magazaAdi ? '$1' : null;

    // Satış CTE: belirli mağaza seçiliyse sadece o mağazanın satışları
    const satisMagazaJoin = magazaAdi
      ? `JOIN magazalar m_sat ON m_sat.id = sat.magaza_id AND m_sat.magaza_adi = ${mp}`
      : '';

    // Stok CTE: depo modunda sadece depo/merkez; şirket modunda seçili mağaza (veya hepsi)
    const stokJoin = stokTipi === 'depo'
      ? `JOIN magazalar sm ON sm.id = s.magaza_id
           AND (COALESCE(sm.magaza_tipi,'') ILIKE '%DEPO%' OR sm.magaza_adi ILIKE '%MERKEZ%')`
      : magazaAdi
        ? `JOIN magazalar m_st ON m_st.id = s.magaza_id AND m_st.magaza_adi = ${mp}`
        : '';

    const sql = `
      WITH satis30 AS (
        SELECT b.urun_id, SUM(sat.adet) AS toplam_satis
        FROM satislar sat
        JOIN barkodlar b ON b.id = sat.barkod_id
        ${satisMagazaJoin}
        WHERE sat.satis_tarihi >= (SELECT MAX(satis_tarihi) FROM satislar) - INTERVAL '13 days'
        GROUP BY b.urun_id
      ),
      stok AS (
        SELECT b.urun_id, SUM(s.miktar) AS toplam_stok
        FROM stoklar s
        JOIN barkodlar b ON b.id = s.barkod_id
        ${stokJoin}
        WHERE s.miktar > 0
        GROUP BY b.urun_id
      )
      SELECT u.urun_grubu AS isim,
        COALESCE(SUM(s30.toplam_satis), 0) AS toplam_satis,
        COALESCE(SUM(st.toplam_stok), 0)   AS toplam_stok
      FROM urunler u
      LEFT JOIN satis30 s30 ON s30.urun_id = u.id
      LEFT JOIN stok    st  ON st.urun_id  = u.id
      WHERE u.urun_grubu IS NOT NULL
      GROUP BY u.urun_grubu
      HAVING COALESCE(SUM(s30.toplam_satis), 0) > 0
         AND COALESCE(SUM(st.toplam_stok), 0)   > 0
      ORDER BY u.urun_grubu
    `;
    try {
      const { rows } = await pool.query(sql, params);
      return NextResponse.json(rows);
    } catch (err) {
      console.error('Scatter (urun_grubu) hatası:', err);
      return NextResponse.json({ hata: err.message }, { status: 500 });
    }
  }

  // ------------------------------------------------------------------
  // ÜRÜN BAZLI (urun_adi bazında gruplama, isteğe bağlı mağaza filtresi)
  // ------------------------------------------------------------------
  if (bazinda === 'urun') {
    if (magazaAdi) params.push(magazaAdi);
    const mp = magazaAdi ? '$1' : null;

    const satisMagazaJoin = magazaAdi
      ? `JOIN magazalar m_sat ON m_sat.id = sat.magaza_id AND m_sat.magaza_adi = ${mp}`
      : '';

    const stokJoin = stokTipi === 'depo'
      ? `JOIN magazalar sm ON sm.id = s.magaza_id
           AND (COALESCE(sm.magaza_tipi,'') ILIKE '%DEPO%' OR sm.magaza_adi ILIKE '%MERKEZ%')`
      : magazaAdi
        ? `JOIN magazalar m_st ON m_st.id = s.magaza_id AND m_st.magaza_adi = ${mp}`
        : '';

    const sql = `
      WITH satis30 AS (
        SELECT b.urun_id, SUM(sat.adet) AS toplam_satis
        FROM satislar sat
        JOIN barkodlar b ON b.id = sat.barkod_id
        ${satisMagazaJoin}
        WHERE sat.satis_tarihi >= (SELECT MAX(satis_tarihi) FROM satislar) - INTERVAL '13 days'
        GROUP BY b.urun_id
      ),
      stok AS (
        SELECT b.urun_id, SUM(s.miktar) AS toplam_stok
        FROM stoklar s
        JOIN barkodlar b ON b.id = s.barkod_id
        ${stokJoin}
        WHERE s.miktar > 0
        GROUP BY b.urun_id
      )
      SELECT u.stok_adi AS isim,
        u.urun_grubu,
        COALESCE(s30.toplam_satis, 0) AS toplam_satis,
        COALESCE(st.toplam_stok, 0)   AS toplam_stok
      FROM urunler u
      LEFT JOIN satis30 s30 ON s30.urun_id = u.id
      LEFT JOIN stok    st  ON st.urun_id  = u.id
      WHERE u.stok_adi IS NOT NULL
        AND COALESCE(st.toplam_stok, 0) > 0
      ORDER BY u.stok_adi
    `;
    try {
      const { rows } = await pool.query(sql, params);
      return NextResponse.json(rows);
    } catch (err) {
      console.error('Scatter (urun) hatası:', err);
      return NextResponse.json({ hata: err.message }, { status: 500 });
    }
  }

  // ------------------------------------------------------------------
  // MAĞAZA BAZLI — ŞİRKET GENELİ STOK
  // ------------------------------------------------------------------
  if (bazinda === 'magaza' && stokTipi === 'sirket') {
    if (grupAdi) params.push(grupAdi);
    const gp = grupAdi ? '$1' : null;

    const satisGrupJoin = grupAdi
      ? `JOIN barkodlar bg ON bg.id = sat.barkod_id
         JOIN urunler ug ON ug.id = bg.urun_id AND ug.urun_grubu = ${gp}`
      : '';
    const stokGrupJoin = grupAdi
      ? `JOIN barkodlar bg ON bg.id = s.barkod_id
         JOIN urunler ug ON ug.id = bg.urun_id AND ug.urun_grubu = ${gp}`
      : '';

    const sql = `
      WITH satis30 AS (
        SELECT sat.magaza_id, SUM(sat.adet) AS toplam_satis
        FROM satislar sat
        ${satisGrupJoin}
        WHERE sat.satis_tarihi >= (SELECT MAX(satis_tarihi) FROM satislar) - INTERVAL '13 days'
        GROUP BY sat.magaza_id
      ),
      stok AS (
        SELECT s.magaza_id, SUM(s.miktar) AS toplam_stok
        FROM stoklar s
        ${stokGrupJoin}
        WHERE s.miktar > 0
        GROUP BY s.magaza_id
      )
      SELECT m.magaza_adi AS isim,
        COALESCE(s30.toplam_satis, 0) AS toplam_satis,
        COALESCE(st.toplam_stok, 0)   AS toplam_stok
      FROM magazalar m
      LEFT JOIN satis30 s30 ON s30.magaza_id = m.id
      LEFT JOIN stok    st  ON st.magaza_id  = m.id
      WHERE COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
        AND m.magaza_adi NOT ILIKE '%MERKEZ%'
        AND COALESCE(s30.toplam_satis, 0) > 0
        AND COALESCE(st.toplam_stok, 0)   > 0
      ORDER BY m.magaza_adi
    `;
    try {
      const { rows } = await pool.query(sql, params);
      return NextResponse.json(rows);
    } catch (err) {
      console.error('Scatter (magaza/sirket) hatası:', err);
      return NextResponse.json({ hata: err.message }, { status: 500 });
    }
  }

  // ------------------------------------------------------------------
  // MAĞAZA BAZLI — SADECE DEPO/MERKEZ STOĞU
  // Her mağazanın satışı vs o mağazanın sattığı ürünlerin depodaki stoku
  // ------------------------------------------------------------------
  if (grupAdi) params.push(grupAdi);
  const gp = grupAdi ? '$1' : null;

  const depoGrupJoin = grupAdi
    ? `JOIN urunler ug ON ug.id = b.urun_id AND ug.urun_grubu = ${gp}`
    : '';

  const sql = `
    WITH satis30 AS (
      SELECT sat.magaza_id, b.urun_id, SUM(sat.adet) AS satis_adet
      FROM satislar sat
      JOIN barkodlar b ON b.id = sat.barkod_id
      ${depoGrupJoin}
      JOIN magazalar m ON m.id = sat.magaza_id
      WHERE sat.satis_tarihi >= (SELECT MAX(satis_tarihi) FROM satislar) - INTERVAL '13 days'
        AND COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
        AND m.magaza_adi NOT ILIKE '%MERKEZ%'
      GROUP BY sat.magaza_id, b.urun_id
    ),
    magaza_satis AS (
      SELECT magaza_id, SUM(satis_adet) AS toplam_satis
      FROM satis30 GROUP BY magaza_id
    ),
    depo_stok AS (
      SELECT s30.magaza_id, SUM(st.miktar) AS toplam_stok
      FROM satis30 s30
      JOIN barkodlar b ON b.urun_id = s30.urun_id
      JOIN stoklar st ON st.barkod_id = b.id
      JOIN magazalar dm ON dm.id = st.magaza_id
        AND (COALESCE(dm.magaza_tipi,'') ILIKE '%DEPO%' OR dm.magaza_adi ILIKE '%MERKEZ%')
      WHERE st.miktar > 0
      GROUP BY s30.magaza_id
    )
    SELECT m.magaza_adi AS isim,
      ms.toplam_satis,
      COALESCE(ds.toplam_stok, 0) AS toplam_stok
    FROM magaza_satis ms
    JOIN magazalar m ON m.id = ms.magaza_id
    LEFT JOIN depo_stok ds ON ds.magaza_id = ms.magaza_id
    WHERE ms.toplam_satis > 0
      AND COALESCE(ds.toplam_stok, 0) > 0
    ORDER BY m.magaza_adi
  `;

  try {
    const { rows } = await pool.query(sql, params);
    return NextResponse.json(rows);
  } catch (err) {
    console.error('Scatter (magaza/depo) hatası:', err);
    return NextResponse.json({ hata: err.message }, { status: 500 });
  }
}
