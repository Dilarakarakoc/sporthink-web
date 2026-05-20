import pool from '../../../db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const res = await pool.query("SELECT value FROM settings WHERE key = 'aktif_sezon_yili'");
  const aktifSezonYili = res.rows[0]?.value || null;
  return Response.json({ aktifSezonYili });
}
