import pool from '../../../db';

export const dynamic = 'force-dynamic';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const { durum } = await request.json();
  const gecerli = ['beklemede', 'tamamlandi', 'iptal'];
  if (!gecerli.includes(durum)) {
    return Response.json({ error: 'Gecersiz durum' }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      'UPDATE transfer_fis_satirlari SET durum = $1 WHERE id = $2',
      [durum, id]
    );

    const fisRes = await client.query(
      'SELECT fis_id FROM transfer_fis_satirlari WHERE id = $1',
      [id]
    );
    const fisId = fisRes.rows[0]?.fis_id;

    let yeniFisDurum = null;
    if (fisId) {
      const satirlarRes = await client.query(
        'SELECT durum FROM transfer_fis_satirlari WHERE fis_id = $1',
        [fisId]
      );
      const durumlar = satirlarRes.rows.map(r => r.durum);
      if (durumlar.every(d => d === 'tamamlandi')) yeniFisDurum = 'tamamlandi';
      else if (durumlar.every(d => d === 'iptal')) yeniFisDurum = 'iptal';
    }

    if (yeniFisDurum && fisId) {
      await client.query(
        'UPDATE transfer_fisleri SET durum = $1 WHERE id = $2',
        [yeniFisDurum, fisId]
      );
    }

    await client.query('COMMIT');
    return Response.json({ ok: true, yeniFisDurum, fisId: fisId ? Number(fisId) : null });
  } catch (err) {
    await client.query('ROLLBACK');
    return Response.json({ error: err.message }, { status: 500 });
  } finally {
    client.release();
  }
}
