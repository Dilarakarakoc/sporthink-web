import pool from '../../db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const res = await pool.query(`
    SELECT
      f.id, f.olusturma, f.durum,
      COUNT(fs.id)                         AS toplam_kalem,
      COALESCE(SUM(fs.onerilen_miktar), 0) AS toplam_adet,
      STRING_AGG(DISTINCT mk.magaza_adi, ' / ' ORDER BY mk.magaza_adi) AS kaynaklar,
      STRING_AGG(DISTINCT mh.magaza_adi, ' / ' ORDER BY mh.magaza_adi) AS hedefler
    FROM transfer_fisleri f
    LEFT JOIN transfer_fis_satirlari fs ON fs.fis_id = f.id
    LEFT JOIN magazalar mk ON mk.id = fs.kaynak_magaza_id
    LEFT JOIN magazalar mh ON mh.id = fs.hedef_magaza_id
    GROUP BY f.id, f.olusturma, f.durum
    ORDER BY f.olusturma DESC
    LIMIT 200
  `);
  return Response.json({ rows: res.rows });
}

export async function POST(request) {
  const { satirlar } = await request.json();
  if (!satirlar || satirlar.length === 0) {
    return Response.json({ error: 'Satir bulunamadi' }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const fisRes = await client.query(
      'INSERT INTO transfer_fisleri DEFAULT VALUES RETURNING id'
    );
    const fisId = fisRes.rows[0].id;

    const barkodKodlar = [...new Set(satirlar.map(s => s.barkod))];
    const barkodRes = await client.query(
      'SELECT id, barkod FROM barkodlar WHERE barkod = ANY($1)',
      [barkodKodlar]
    );
    const barkodMap = Object.fromEntries(barkodRes.rows.map(r => [r.barkod, r.id]));

    const magazaAdlari = [...new Set([
      ...satirlar.map(s => s.kaynak_magaza),
      ...satirlar.filter(s => s.hedef_magaza).map(s => s.hedef_magaza),
    ])].filter(Boolean);
    const magazaRes = await client.query(
      'SELECT id, magaza_adi FROM magazalar WHERE magaza_adi = ANY($1)',
      [magazaAdlari]
    );
    const magazaMap = Object.fromEntries(magazaRes.rows.map(r => [r.magaza_adi, r.id]));

    for (const s of satirlar) {
      const barkodId = barkodMap[s.barkod];
      const kaynakId = magazaMap[s.kaynak_magaza];
      const hedefId  = s.hedef_magaza_id || magazaMap[s.hedef_magaza];
      if (!barkodId || !kaynakId || !hedefId) continue;
      await client.query(
        'INSERT INTO transfer_fis_satirlari (fis_id, barkod_id, kaynak_magaza_id, hedef_magaza_id, onerilen_miktar) VALUES ($1,$2,$3,$4,$5)',
        [fisId, barkodId, kaynakId, hedefId, s.miktar]
      );
    }

    await client.query('COMMIT');
    return Response.json({ fisId });
  } catch (err) {
    await client.query('ROLLBACK');
    return Response.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
