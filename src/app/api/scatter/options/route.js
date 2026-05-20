import { NextResponse } from 'next/server';
import pool from '../../../db';

export async function GET() {
  try {
    const [magRes, grupRes] = await Promise.all([
      pool.query(`
        SELECT DISTINCT magaza_adi FROM magazalar
        WHERE COALESCE(magaza_tipi,'') NOT ILIKE '%DEPO%'
          AND magaza_adi NOT ILIKE '%MERKEZ%'
        ORDER BY magaza_adi
      `),
      pool.query(`
        SELECT DISTINCT urun_grubu FROM urunler
        WHERE urun_grubu IS NOT NULL
        ORDER BY urun_grubu
      `),
    ]);
    return NextResponse.json({
      magazalar:     magRes.rows.map(r => r.magaza_adi),
      urun_gruplari: grupRes.rows.map(r => r.urun_grubu),
    });
  } catch (err) {
    return NextResponse.json({ hata: err.message }, { status: 500 });
  }
}
