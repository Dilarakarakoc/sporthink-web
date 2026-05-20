import pool from '../../../db';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { id } = await params;
  const res = await pool.query(`
    SELECT
      fs.id, fs.onerilen_miktar, fs.durum,
      b.barkod, b.beden,
      u.stok_kodu, u.stok_adi, u.marka_adi,
      mk.magaza_adi AS kaynak_magaza,
      mh.magaza_adi AS hedef_magaza
    FROM transfer_fis_satirlari fs
    JOIN barkodlar b  ON b.id  = fs.barkod_id
    JOIN urunler u    ON u.id  = b.urun_id
    JOIN magazalar mk ON mk.id = fs.kaynak_magaza_id
    JOIN magazalar mh ON mh.id = fs.hedef_magaza_id
    WHERE fs.fis_id = $1
    ORDER BY u.stok_adi, b.beden
  `, [id]);
  return Response.json({ rows: res.rows });
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  const { durum } = await request.json();
  const gecerli = ['beklemede', 'tamamlandi', 'iptal'];
  if (!gecerli.includes(durum)) {
    return Response.json({ error: 'Geçersiz durum' }, { status: 400 });
  }
  await pool.query('UPDATE transfer_fisleri SET durum = $1 WHERE id = $2', [durum, id]);
  return Response.json({ ok: true });
}
