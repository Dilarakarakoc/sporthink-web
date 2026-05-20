import { NextResponse } from 'next/server';
import pool from '../../db';

export async function POST(request) {
  try {
    const body = await request.json();
    const { barkod, magaza_kodu, adet } = body;

    if (!barkod || !magaza_kodu || !adet || Number(adet) <= 0) {
      return NextResponse.json(
        { hata: 'Eksik veya hatalı parametre. Gerekli: barkod, magaza_kodu, adet' },
        { status: 400 }
      );
    }

    const adetSayi = Number(adet);

    const bRes = await pool.query('SELECT id FROM barkodlar WHERE barkod = $1', [String(barkod)]);
    if (bRes.rows.length === 0)
      return NextResponse.json({ hata: 'Barkod bulunamadı.' }, { status: 404 });
    const barkodId = bRes.rows[0].id;

    const mRes = await pool.query('SELECT id FROM magazalar WHERE magaza_kodu = $1', [String(magaza_kodu)]);
    if (mRes.rows.length === 0)
      return NextResponse.json({ hata: 'Mağaza bulunamadı.' }, { status: 404 });
    const magazaId = mRes.rows[0].id;

    const sRes = await pool.query(
      'SELECT miktar FROM stoklar WHERE barkod_id = $1 AND magaza_id = $2',
      [barkodId, magazaId]
    );
    const mevcutStok = sRes.rows.length > 0 ? parseFloat(sRes.rows[0].miktar) : 0;

    if (mevcutStok < adetSayi) {
      return NextResponse.json(
        { hata: `Yetersiz stok. Mevcut: ${mevcutStok}`, mevcut_stok: mevcutStok },
        { status: 400 }
      );
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        'INSERT INTO satislar (magaza_id, barkod_id, adet, satis_tarihi) VALUES ($1, $2, $3, CURRENT_DATE)',
        [magazaId, barkodId, adetSayi]
      );

      await client.query(
        'UPDATE stoklar SET miktar = miktar - $1 WHERE barkod_id = $2 AND magaza_id = $3',
        [adetSayi, barkodId, magazaId]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return NextResponse.json({ basarili: true, yeni_stok: mevcutStok - adetSayi });
  } catch (err) {
    console.error('Satış API hatası:', err);
    return NextResponse.json({ hata: err.message }, { status: 500 });
  }
}
