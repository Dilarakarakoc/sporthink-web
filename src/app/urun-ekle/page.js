import pool from '../db';
import MarkaIzinClient from './MarkaIzinClient';

export const dynamic = 'force-dynamic';

export default async function MarkaIzinPage() {
  let magazalar = [];
  let tumMarkalar = [];
  let mevcutIzinler = [];
  let kayitliMagazaIdler = [];
  let hata = null;

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS magaza_marka_izin (
        id SERIAL PRIMARY KEY,
        magaza_id INTEGER NOT NULL REFERENCES magazalar(id) ON DELETE CASCADE,
        marka_adi TEXT NOT NULL,
        UNIQUE(magaza_id, marka_adi)
      )
    `);

    const [magRes, markRes, izinRes, stokRes] = await Promise.all([
      pool.query('SELECT id, magaza_adi, magaza_tipi FROM magazalar ORDER BY magaza_adi ASC'),
      pool.query('SELECT DISTINCT marka_adi FROM urunler WHERE marka_adi IS NOT NULL ORDER BY marka_adi ASC'),
      pool.query('SELECT magaza_id, marka_adi FROM magaza_marka_izin'),
      pool.query(`
        SELECT DISTINCT s.magaza_id, u.marka_adi
        FROM stoklar s
        JOIN barkodlar b ON b.id = s.barkod_id
        JOIN urunler u ON u.id = b.urun_id
        WHERE s.miktar > 0 AND u.marka_adi IS NOT NULL
      `),
    ]);

    magazalar     = magRes.rows;
    tumMarkalar   = markRes.rows.map(r => r.marka_adi);
    // izin kaydı olan mağazalar için izin kaydı, olmayanlar için stok verisi
    const izinliSet = new Set(izinRes.rows.map(r => r.magaza_id));
    const stokSatirlar = stokRes.rows.filter(r => !izinliSet.has(r.magaza_id));
    mevcutIzinler = [...izinRes.rows, ...stokSatirlar];
    kayitliMagazaIdler = [...izinliSet];
  } catch (err) {
    hata = err.message;
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans text-slate-900 text-left">
      <div className="max-w-[1400px] mx-auto space-y-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tighter">Mağaza Marka İzinleri</h1>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-2">
            Her mağaza için hangi markaların transfer alacağını belirle
          </p>
        </div>
        {hata ? (
          <div className="bg-rose-50 p-6 rounded-xl border-2 border-rose-200 text-rose-600 font-bold">{hata}</div>
        ) : (
          <MarkaIzinClient
            magazalar={magazalar}
            tumMarkalar={tumMarkalar}
            mevcutIzinler={mevcutIzinler}
            kayitliMagazaIdler={kayitliMagazaIdler}
          />
        )}
      </div>
    </main>
  );
}
