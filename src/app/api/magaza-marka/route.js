import { NextResponse } from 'next/server';
import pool from '../../db';

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS magaza_marka_izin (
      id SERIAL PRIMARY KEY,
      magaza_id INTEGER NOT NULL REFERENCES magazalar(id) ON DELETE CASCADE,
      marka_adi TEXT NOT NULL,
      UNIQUE(magaza_id, marka_adi)
    )
  `);
}

export async function GET() {
  try {
    await ensureTable();
    const result = await pool.query(
      'SELECT magaza_id, marka_adi FROM magaza_marka_izin ORDER BY magaza_id, marka_adi'
    );
    return NextResponse.json({ rows: result.rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await ensureTable();
    const { magaza_id, markalar } = await request.json();
    if (!magaza_id) return NextResponse.json({ error: 'magaza_id gerekli' }, { status: 400 });

    await pool.query('BEGIN');
    await pool.query('DELETE FROM magaza_marka_izin WHERE magaza_id = $1', [magaza_id]);
    if (markalar && markalar.length > 0) {
      for (const marka of markalar) {
        await pool.query(
          'INSERT INTO magaza_marka_izin (magaza_id, marka_adi) VALUES ($1, $2)',
          [magaza_id, marka]
        );
      }
    }
    await pool.query('COMMIT');
    return NextResponse.json({ ok: true });
  } catch (err) {
    await pool.query('ROLLBACK');
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
