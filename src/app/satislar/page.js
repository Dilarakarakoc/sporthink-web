import pool from '../db';
import SatislarClient from './SatislarClient';

export const dynamic = 'force-dynamic';
const SAYFA_BOYUTU = 100;

export default async function SatislarPage({ searchParams }) {
  const p = await searchParams;
  const page   = parseInt(p.page) || 1;
  const offset = (page - 1) * SAYFA_BOYUTU;

  const pm = (v) => v ? v.split(',').filter(Boolean) : null;
  const fMag = pm(p.magaza);
  const fMrk = pm(p.marka);
  const fSez = pm(p.sezon);
  const fCin = pm(p.cinsiyet);
  const fAna = pm(p.anagrup);
  const fBas       = p.baslangic  || null;
  const fBit       = p.bitis      || null;
  const fStokKodu  = p.stok_kodu  || null;

  let ozet = { toplam: 0, son_tarih: null, magaza_sayisi: 0 };
  let satislar = [];
  let toplamKayit = 0;
  let filtreSec = { magazalar: [], markalar: [], sezonlar: [], cinsiyetler: [], anagruplar: [] };
  let hata = null;

  const baseJoin = `
    FROM satislar s
    JOIN magazalar m ON m.id = s.magaza_id
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u   ON u.id = b.urun_id
  `;

  // Ana WHERE — 8 parametre
  const mainWhere = `
    WHERE ($1::text[] IS NULL OR m.magaza_adi = ANY($1::text[]))
      AND ($2::text[] IS NULL OR u.marka_adi  = ANY($2::text[]))
      AND ($3::date   IS NULL OR s.satis_tarihi >= $3::date)
      AND ($4::date   IS NULL OR s.satis_tarihi <= $4::date)
      AND ($5::text[] IS NULL OR u.sezon       = ANY($5::text[]))
      AND ($6::text[] IS NULL OR u.cinsiyet    = ANY($6::text[]))
      AND ($7::text[] IS NULL OR u.anagrup     = ANY($7::text[]))
      AND ($8::text   IS NULL OR u.stok_kodu   ILIKE '%' || $8 || '%')
  `;
  const mainArgs = [fMag, fMrk, fBas, fBit, fSez, fCin, fAna, fStokKodu];

  try {
    const ozetRes = await pool.query(`
      SELECT COUNT(*) AS toplam, MAX(satis_tarihi) AS son_tarih, COUNT(DISTINCT magaza_id) AS magaza_sayisi
      FROM satislar
    `);
    ozet = ozetRes.rows[0];

    const [countRes, satisRes, magOpt, mrkOpt, sezOpt, cinOpt, anaOpt] = await Promise.all([

      // Toplam kayıt sayısı (aktif filtreye göre)
      pool.query(`SELECT COUNT(*) AS toplam ${baseJoin} ${mainWhere}`, mainArgs),

      // Sayfa verisi
      pool.query(`
        SELECT s.satis_tarihi, m.magaza_adi, m.magaza_tipi, u.marka_adi, u.stok_kodu, u.stok_adi, b.beden, b.barkod, s.adet
        ${baseJoin} ${mainWhere} ORDER BY s.id DESC LIMIT $9 OFFSET $10
      `, [...mainArgs, SAYFA_BOYUTU, offset]),  // $9, $10

      // Mağaza seçenekleri (mağaza filtresi hariç diğerleri uygulanır)
      pool.query(`
        SELECT DISTINCT m.magaza_adi, m.magaza_tipi ${baseJoin}
        WHERE m.magaza_adi IS NOT NULL
          AND ($1::text[] IS NULL OR u.marka_adi  = ANY($1::text[]))
          AND ($2::date   IS NULL OR s.satis_tarihi >= $2::date)
          AND ($3::date   IS NULL OR s.satis_tarihi <= $3::date)
          AND ($4::text[] IS NULL OR u.sezon       = ANY($4::text[]))
          AND ($5::text[] IS NULL OR u.cinsiyet    = ANY($5::text[]))
          AND ($6::text[] IS NULL OR u.anagrup     = ANY($6::text[]))
          AND ($7::text   IS NULL OR u.stok_kodu   ILIKE '%' || $7 || '%')
        ORDER BY m.magaza_adi
      `, [fMrk, fBas, fBit, fSez, fCin, fAna, fStokKodu]),

      // Marka seçenekleri (marka filtresi hariç)
      pool.query(`
        SELECT DISTINCT u.marka_adi ${baseJoin}
        WHERE u.marka_adi IS NOT NULL
          AND ($1::text[] IS NULL OR m.magaza_adi = ANY($1::text[]))
          AND ($2::date   IS NULL OR s.satis_tarihi >= $2::date)
          AND ($3::date   IS NULL OR s.satis_tarihi <= $3::date)
          AND ($4::text[] IS NULL OR u.sezon       = ANY($4::text[]))
          AND ($5::text[] IS NULL OR u.cinsiyet    = ANY($5::text[]))
          AND ($6::text[] IS NULL OR u.anagrup     = ANY($6::text[]))
          AND ($7::text   IS NULL OR u.stok_kodu   ILIKE '%' || $7 || '%')
        ORDER BY u.marka_adi
      `, [fMag, fBas, fBit, fSez, fCin, fAna, fStokKodu]),

      // Sezon seçenekleri (sezon filtresi hariç)
      pool.query(`
        SELECT DISTINCT u.sezon ${baseJoin}
        WHERE u.sezon IS NOT NULL
          AND ($1::text[] IS NULL OR m.magaza_adi = ANY($1::text[]))
          AND ($2::text[] IS NULL OR u.marka_adi  = ANY($2::text[]))
          AND ($3::date   IS NULL OR s.satis_tarihi >= $3::date)
          AND ($4::date   IS NULL OR s.satis_tarihi <= $4::date)
          AND ($5::text[] IS NULL OR u.cinsiyet    = ANY($5::text[]))
          AND ($6::text[] IS NULL OR u.anagrup     = ANY($6::text[]))
          AND ($7::text   IS NULL OR u.stok_kodu   ILIKE '%' || $7 || '%')
        ORDER BY u.sezon
      `, [fMag, fMrk, fBas, fBit, fCin, fAna, fStokKodu]),

      // Cinsiyet seçenekleri (cinsiyet filtresi hariç)
      pool.query(`
        SELECT DISTINCT u.cinsiyet ${baseJoin}
        WHERE u.cinsiyet IS NOT NULL
          AND ($1::text[] IS NULL OR m.magaza_adi = ANY($1::text[]))
          AND ($2::text[] IS NULL OR u.marka_adi  = ANY($2::text[]))
          AND ($3::date   IS NULL OR s.satis_tarihi >= $3::date)
          AND ($4::date   IS NULL OR s.satis_tarihi <= $4::date)
          AND ($5::text[] IS NULL OR u.sezon       = ANY($5::text[]))
          AND ($6::text[] IS NULL OR u.anagrup     = ANY($6::text[]))
          AND ($7::text   IS NULL OR u.stok_kodu   ILIKE '%' || $7 || '%')
        ORDER BY u.cinsiyet
      `, [fMag, fMrk, fBas, fBit, fSez, fAna, fStokKodu]),

      // Anagrup seçenekleri (anagrup filtresi hariç)
      pool.query(`
        SELECT DISTINCT u.anagrup ${baseJoin}
        WHERE u.anagrup IS NOT NULL
          AND ($1::text[] IS NULL OR m.magaza_adi = ANY($1::text[]))
          AND ($2::text[] IS NULL OR u.marka_adi  = ANY($2::text[]))
          AND ($3::date   IS NULL OR s.satis_tarihi >= $3::date)
          AND ($4::date   IS NULL OR s.satis_tarihi <= $4::date)
          AND ($5::text[] IS NULL OR u.sezon       = ANY($5::text[]))
          AND ($6::text[] IS NULL OR u.cinsiyet    = ANY($6::text[]))
          AND ($7::text   IS NULL OR u.stok_kodu   ILIKE '%' || $7 || '%')
        ORDER BY u.anagrup
      `, [fMag, fMrk, fBas, fBit, fSez, fCin, fStokKodu]),
    ]);

    toplamKayit           = parseInt(countRes.rows[0].toplam || 0);
    satislar              = satisRes.rows;
    filtreSec.magazalar   = magOpt.rows.map(r => r.magaza_adi);
    filtreSec.magazaTipleri = Object.fromEntries(magOpt.rows.map(r => [r.magaza_adi, r.magaza_tipi || '']));
    filtreSec.markalar    = mrkOpt.rows.map(r => r.marka_adi);
    filtreSec.sezonlar    = sezOpt.rows.map(r => r.sezon);
    filtreSec.cinsiyetler = cinOpt.rows.map(r => r.cinsiyet);
    filtreSec.anagruplar  = anaOpt.rows.map(r => r.anagrup);

  } catch (err) {
    hata = err.message;
  }

  const toplamSayfa = Math.max(1, Math.ceil(toplamKayit / SAYFA_BOYUTU));

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans text-slate-900">
      <div className="max-w-[1400px] mx-auto space-y-8">

        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-black tracking-tighter text-slate-800 uppercase">Satış Verisi</h1>
        </div>

        {hata && (
          <div className="bg-rose-50 p-6 rounded-xl border-2 border-rose-200 text-rose-600 font-bold">{hata}</div>
        )}

        {!hata && (
          <SatislarClient
            satislar={satislar}
            page={page}
            toplamSayfa={toplamSayfa}
            toplamKayit={toplamKayit}
            sayfaBoyutu={SAYFA_BOYUTU}
            filtreSec={filtreSec}
            seciliFiltreler={{ fMag, fMrk, fSez, fCin, fAna, fBas, fBit, fStokKodu }}
            ozet={ozet}
            toplamKayitTum={parseInt(ozet.toplam || 0)}
          />
        )}

      </div>
    </main>
  );
}
