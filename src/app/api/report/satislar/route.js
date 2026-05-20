import { NextResponse } from 'next/server';
import pool from '../../../db';

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const pm = (key) => {
    const val = searchParams.get(key);
    return val ? val.split(',').filter(Boolean) : null;
  };

  const fMag      = pm('magaza');
  const fMrk      = pm('marka');
  const fSez      = pm('sezon');
  const fCin      = pm('cinsiyet');
  const fAna      = pm('anagrup');
  const fBas      = searchParams.get('baslangic') || null;
  const fBit      = searchParams.get('bitis')     || null;
  const fStokKodu = searchParams.get('stok_kodu') || null;

  try {
    const result = await pool.query(`
      SELECT s.satis_tarihi, m.magaza_adi, u.marka_adi, u.stok_kodu, u.stok_adi,
             u.sezon, u.cinsiyet, u.anagrup, b.beden, b.barkod, s.adet
      FROM satislar s
      JOIN magazalar m ON m.id = s.magaza_id
      JOIN barkodlar b ON b.id = s.barkod_id
      JOIN urunler u   ON u.id = b.urun_id
      WHERE ($1::text[] IS NULL OR m.magaza_adi  = ANY($1::text[]))
        AND ($2::text[] IS NULL OR u.marka_adi   = ANY($2::text[]))
        AND ($3::date   IS NULL OR s.satis_tarihi >= $3::date)
        AND ($4::date   IS NULL OR s.satis_tarihi <= $4::date)
        AND ($5::text[] IS NULL OR u.sezon        = ANY($5::text[]))
        AND ($6::text[] IS NULL OR u.cinsiyet     = ANY($6::text[]))
        AND ($7::text[] IS NULL OR u.anagrup      = ANY($7::text[]))
        AND ($8::text   IS NULL OR u.stok_kodu    ILIKE '%' || $8 || '%')
      ORDER BY s.id DESC
    `, [fMag, fMrk, fBas, fBit, fSez, fCin, fAna, fStokKodu]);

    return NextResponse.json({ rows: result.rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
