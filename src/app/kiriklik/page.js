import pool from '../db';
import { cookies } from 'next/headers';
import Filter from '../../Filter';
import ClientTable from '../../ClientTable';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }) {
  const params = await searchParams;

  const seciliMagazalar = params.magaza ? params.magaza.split(',').filter(Boolean) : [];
  const cookieStore     = await cookies();
  const kritikOran      = params.oran !== undefined ? parseInt(params.oran) : parseInt(cookieStore.get('kritik_oran')?.value || '60');
  const limitParam      = params.limit ? parseInt(params.limit) : 200;
  const effectiveLimit  = limitParam > 0 ? limitParam : 200;
  const page            = parseInt(params.page) || 1;
  const sqlOffset       = (page - 1) * effectiveLimit;

  const parseMulti = (val) => val ? val.split(',').filter(Boolean) : null;

  const sqlMagazaParam    = seciliMagazalar.length > 0 ? seciliMagazalar : null;
  const sqlAnaGrupParam   = parseMulti(params.anagrup);
  const sqlUrunGrubuParam = parseMulti(params.urun_grubu);
  const sqlUrunTipiParam  = parseMulti(params.urun_tipi);
  const sqlMarkaParam     = parseMulti(params.marka);
  const sqlSezonParam     = parseMulti(params.sezon);
  const sqlRenkParam      = parseMulti(params.renk);
  const sqlCinsiyetParam  = parseMulti(params.cinsiyet);
  const sqlKategoriParam  = parseMulti(params.kategori);
  const sqlMevsimParam    = parseMulti(params.mevsim);
  const sqlStokKoduParam  = params.stok_kodu
    ? params.stok_kodu.split(',').filter(Boolean).map(k => `%${k.trim()}%`)
    : null;

  const isSirketModu = seciliMagazalar.length === 0;

  let veriler = [];
  let toplam  = 0;
  let magazalar = [];
  let filtreSecenekleri = {
    markalar: [], sezonlar: [], renkler: [],
    sporKategorileri: [], urunTipleri: [], urunGruplari: [],
    anagruplar: [], cinsiyetler: [], mevsimler: [],
  };
  let hata = null;

  const allOptArgs = [
    sqlMagazaParam, sqlAnaGrupParam, sqlUrunGrubuParam, sqlUrunTipiParam,
    sqlMarkaParam,  sqlSezonParam,   sqlRenkParam,      sqlCinsiyetParam,
    sqlKategoriParam, sqlMevsimParam,
  ];
  const makeOptArgs = (excludeIdx) => {
    const a = [...allOptArgs];
    a[excludeIdx] = null;
    return a;
  };

  const optJoin = `
    FROM stoklar s
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u   ON u.id = b.urun_id
    JOIN magazalar m ON m.id = s.magaza_id
  `;
  const optWhere = `
    WHERE s.miktar > 0
      AND ($1::text[]  IS NULL OR m.magaza_adi      ILIKE ANY($1::text[]))
      AND ($2::text[]  IS NULL OR u.anagrup          ILIKE ANY($2::text[]))
      AND ($3::text[]  IS NULL OR u.urun_grubu       ILIKE ANY($3::text[]))
      AND ($4::text[]  IS NULL OR u.urun_tipi        ILIKE ANY($4::text[]))
      AND ($5::text[]  IS NULL OR u.marka_adi        ILIKE ANY($5::text[]))
      AND ($6::text[]  IS NULL OR u.sezon            ILIKE ANY($6::text[]))
      AND ($7::text[]  IS NULL OR u.renk             ILIKE ANY($7::text[]))
      AND ($8::text[]  IS NULL OR u.cinsiyet         ILIKE ANY($8::text[]))
      AND ($9::text[]  IS NULL OR u.spor_kategorisi  ILIKE ANY($9::text[]))
      AND ($10::text[] IS NULL OR u.mevsim           ILIKE ANY($10::text[]))
  `;

  const sirketArgs = [
    sqlAnaGrupParam, sqlUrunGrubuParam, sqlUrunTipiParam,
    sqlMarkaParam, sqlSezonParam, sqlRenkParam,
    sqlCinsiyetParam, sqlKategoriParam, sqlMevsimParam,
    sqlStokKoduParam,
  ];
  const magazaArgs = [
    sqlMagazaParam, sqlAnaGrupParam, sqlUrunGrubuParam, sqlUrunTipiParam,
    sqlMarkaParam, sqlSezonParam, sqlRenkParam,
    sqlCinsiyetParam, sqlKategoriParam, sqlMevsimParam,
    sqlStokKoduParam,
  ];

  const sirketDataSQL = `
    WITH GlobalBedenler AS (
      SELECT urun_id, COUNT(*) AS tanimli_beden_sayisi FROM barkodlar GROUP BY urun_id
    ),
    SirketteMevcut AS (
      SELECT b.urun_id, b.beden, SUM(s.miktar) AS toplam_miktar
      FROM stoklar s
      JOIN barkodlar b ON b.id = s.barkod_id
      JOIN urunler u   ON u.id = b.urun_id
      WHERE
        ($1::text[] IS NULL OR u.anagrup          ILIKE ANY($1::text[]))
        AND ($2::text[] IS NULL OR u.urun_grubu   ILIKE ANY($2::text[]))
        AND ($3::text[] IS NULL OR u.urun_tipi    ILIKE ANY($3::text[]))
        AND ($4::text[] IS NULL OR u.marka_adi    ILIKE ANY($4::text[]))
        AND ($5::text[] IS NULL OR u.sezon        ILIKE ANY($5::text[]))
        AND ($6::text[] IS NULL OR u.renk         ILIKE ANY($6::text[]))
        AND ($7::text[] IS NULL OR u.cinsiyet     ILIKE ANY($7::text[]))
        AND ($8::text[] IS NULL OR u.spor_kategorisi ILIKE ANY($8::text[]))
        AND ($9::text[] IS NULL OR u.mevsim       ILIKE ANY($9::text[]))
        AND ($10::text[] IS NULL OR u.stok_kodu  ILIKE ANY($10::text[]))
      GROUP BY b.urun_id, b.beden
      HAVING SUM(s.miktar) > 0
    )
    SELECT
      'Şirket' AS magaza_adi, NULL AS magaza_tipi,
      u.id AS urun_id, u.stok_kodu, u.stok_adi, u.marka_adi, u.indirim_orani,
      u.renk, u.sezon, u.anagrup, u.spor_kategorisi, u.urun_tipi, u.urun_grubu, u.cinsiyet, u.mevsim,
      gb.tanimli_beden_sayisi,
      COUNT(sm.beden) AS magaza_mevcut_sayisi,
      STRING_AGG(sm.beden || ':' || sm.toplam_miktar::text, ' | ' ORDER BY sm.beden) AS mevcut_detay,
      ROUND(COUNT(sm.beden)::numeric / gb.tanimli_beden_sayisi::numeric * 100, 2) AS magaza_bulunurluk_orani
    FROM SirketteMevcut sm
    JOIN urunler u ON u.id = sm.urun_id
    JOIN GlobalBedenler gb ON gb.urun_id = sm.urun_id
    GROUP BY
      u.id, u.stok_kodu, u.stok_adi, u.marka_adi, u.indirim_orani,
      u.renk, u.sezon, u.anagrup, u.spor_kategorisi, u.urun_tipi,
      u.urun_grubu, u.cinsiyet, u.mevsim, gb.tanimli_beden_sayisi
    ORDER BY magaza_bulunurluk_orani ASC
    LIMIT ${effectiveLimit} OFFSET ${sqlOffset}
  `;

  const sirketCountSQL = `
    SELECT COUNT(DISTINCT b.urun_id) AS total
    FROM stoklar s
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u   ON u.id = b.urun_id
    WHERE s.miktar > 0
      AND ($1::text[] IS NULL OR u.anagrup          ILIKE ANY($1::text[]))
      AND ($2::text[] IS NULL OR u.urun_grubu       ILIKE ANY($2::text[]))
      AND ($3::text[] IS NULL OR u.urun_tipi        ILIKE ANY($3::text[]))
      AND ($4::text[] IS NULL OR u.marka_adi        ILIKE ANY($4::text[]))
      AND ($5::text[] IS NULL OR u.sezon            ILIKE ANY($5::text[]))
      AND ($6::text[] IS NULL OR u.renk             ILIKE ANY($6::text[]))
      AND ($7::text[] IS NULL OR u.cinsiyet         ILIKE ANY($7::text[]))
      AND ($8::text[] IS NULL OR u.spor_kategorisi  ILIKE ANY($8::text[]))
      AND ($9::text[] IS NULL OR u.mevsim           ILIKE ANY($9::text[]))
      AND ($10::text[] IS NULL OR u.stok_kodu       ILIKE ANY($10::text[]))
  `;

  const magazaDataSQL = `
    WITH GlobalBedenler AS (
      SELECT urun_id, COUNT(*) AS tanimli_beden_sayisi FROM barkodlar GROUP BY urun_id
    ),
    MevcutStok AS (
      SELECT
        m.magaza_adi, m.magaza_tipi,
        u.id AS urun_id, u.stok_kodu, u.stok_adi, u.marka_adi, u.indirim_orani,
        u.renk, u.sezon, u.anagrup, u.spor_kategorisi, u.urun_tipi, u.urun_grubu, u.cinsiyet, u.mevsim,
        b.beden, s.miktar
      FROM stoklar s
      JOIN barkodlar b ON b.id = s.barkod_id
      JOIN urunler u   ON u.id = b.urun_id
      JOIN magazalar m ON m.id = s.magaza_id
      WHERE s.miktar > 0
        AND ($1::text[]  IS NULL OR m.magaza_adi      ILIKE ANY($1::text[]))
        AND ($2::text[]  IS NULL OR u.anagrup          ILIKE ANY($2::text[]))
        AND ($3::text[]  IS NULL OR u.urun_grubu       ILIKE ANY($3::text[]))
        AND ($4::text[]  IS NULL OR u.urun_tipi        ILIKE ANY($4::text[]))
        AND ($5::text[]  IS NULL OR u.marka_adi        ILIKE ANY($5::text[]))
        AND ($6::text[]  IS NULL OR u.sezon            ILIKE ANY($6::text[]))
        AND ($7::text[]  IS NULL OR u.renk             ILIKE ANY($7::text[]))
        AND ($8::text[]  IS NULL OR u.cinsiyet         ILIKE ANY($8::text[]))
        AND ($9::text[]  IS NULL OR u.spor_kategorisi  ILIKE ANY($9::text[]))
        AND ($10::text[] IS NULL OR u.mevsim           ILIKE ANY($10::text[]))
        AND ($11::text[] IS NULL OR u.stok_kodu        ILIKE ANY($11::text[]))
    )
    SELECT
      ms.magaza_adi, ms.magaza_tipi, ms.urun_id,
      ms.stok_kodu, ms.stok_adi, ms.marka_adi, ms.indirim_orani,
      ms.renk, ms.sezon, ms.anagrup, ms.spor_kategorisi, ms.urun_tipi, ms.urun_grubu, ms.cinsiyet, ms.mevsim,
      gb.tanimli_beden_sayisi,
      COUNT(*) AS magaza_mevcut_sayisi,
      STRING_AGG(ms.beden || ':' || ms.miktar::text, ' | ' ORDER BY ms.beden) AS mevcut_detay,
      ROUND(COUNT(*)::numeric / gb.tanimli_beden_sayisi::numeric * 100, 2) AS magaza_bulunurluk_orani
    FROM MevcutStok ms
    JOIN GlobalBedenler gb ON gb.urun_id = ms.urun_id
    GROUP BY
      ms.magaza_adi, ms.magaza_tipi, ms.urun_id, ms.stok_kodu, ms.stok_adi,
      ms.marka_adi, ms.indirim_orani, ms.renk, ms.sezon, ms.anagrup,
      ms.spor_kategorisi, ms.urun_tipi, ms.urun_grubu, ms.cinsiyet, ms.mevsim,
      gb.tanimli_beden_sayisi
    ORDER BY magaza_bulunurluk_orani ASC
    LIMIT ${effectiveLimit} OFFSET ${sqlOffset}
  `;

  const magazaCountSQL = `
    SELECT COUNT(DISTINCT (s.magaza_id, b.urun_id)) AS total
    FROM stoklar s
    JOIN barkodlar b ON b.id = s.barkod_id
    JOIN urunler u   ON u.id = b.urun_id
    JOIN magazalar m ON m.id = s.magaza_id
    WHERE s.miktar > 0
      AND ($1::text[]  IS NULL OR m.magaza_adi      ILIKE ANY($1::text[]))
      AND ($2::text[]  IS NULL OR u.anagrup          ILIKE ANY($2::text[]))
      AND ($3::text[]  IS NULL OR u.urun_grubu       ILIKE ANY($3::text[]))
      AND ($4::text[]  IS NULL OR u.urun_tipi        ILIKE ANY($4::text[]))
      AND ($5::text[]  IS NULL OR u.marka_adi        ILIKE ANY($5::text[]))
      AND ($6::text[]  IS NULL OR u.sezon            ILIKE ANY($6::text[]))
      AND ($7::text[]  IS NULL OR u.renk             ILIKE ANY($7::text[]))
      AND ($8::text[]  IS NULL OR u.cinsiyet         ILIKE ANY($8::text[]))
      AND ($9::text[]  IS NULL OR u.spor_kategorisi  ILIKE ANY($9::text[]))
      AND ($10::text[] IS NULL OR u.mevsim           ILIKE ANY($10::text[]))
      AND ($11::text[] IS NULL OR u.stok_kodu        ILIKE ANY($11::text[]))
  `;

  try {
    const [
      magOpt, anaOpt, grpOpt, tipOpt, mrkOpt,
      sezOpt, rnkOpt, cinOpt, katOpt, mevOpt,
      dataRes, countRes,
    ] = await Promise.all([
      pool.query(`SELECT DISTINCT m.magaza_adi, m.magaza_tipi ${optJoin} ${optWhere} AND m.magaza_adi IS NOT NULL ORDER BY m.magaza_adi`, makeOptArgs(0)),
      pool.query(`SELECT DISTINCT u.anagrup     ${optJoin} ${optWhere} AND u.anagrup          IS NOT NULL ORDER BY u.anagrup`,          makeOptArgs(1)),
      pool.query(`SELECT DISTINCT u.urun_grubu  ${optJoin} ${optWhere} AND u.urun_grubu       IS NOT NULL ORDER BY u.urun_grubu`,       makeOptArgs(2)),
      pool.query(`SELECT DISTINCT u.urun_tipi   ${optJoin} ${optWhere} AND u.urun_tipi        IS NOT NULL ORDER BY u.urun_tipi`,        makeOptArgs(3)),
      pool.query(`SELECT DISTINCT u.marka_adi   ${optJoin} ${optWhere} AND u.marka_adi        IS NOT NULL ORDER BY u.marka_adi`,        makeOptArgs(4)),
      pool.query(`SELECT DISTINCT u.sezon       ${optJoin} ${optWhere} AND u.sezon            IS NOT NULL ORDER BY u.sezon`,            makeOptArgs(5)),
      pool.query(`SELECT DISTINCT u.renk        ${optJoin} ${optWhere} AND u.renk             IS NOT NULL ORDER BY u.renk`,             makeOptArgs(6)),
      pool.query(`SELECT DISTINCT u.cinsiyet    ${optJoin} ${optWhere} AND u.cinsiyet         IS NOT NULL ORDER BY u.cinsiyet`,         makeOptArgs(7)),
      pool.query(`SELECT DISTINCT u.spor_kategorisi ${optJoin} ${optWhere} AND u.spor_kategorisi IS NOT NULL ORDER BY u.spor_kategorisi`, makeOptArgs(8)),
      pool.query(`SELECT DISTINCT u.mevsim      ${optJoin} ${optWhere} AND u.mevsim           IS NOT NULL ORDER BY u.mevsim`,           makeOptArgs(9)),
      isSirketModu
        ? pool.query(sirketDataSQL,  sirketArgs)
        : pool.query(magazaDataSQL,  magazaArgs),
      isSirketModu
        ? pool.query(sirketCountSQL, sirketArgs)
        : pool.query(magazaCountSQL, magazaArgs),
    ]);

    magazalar                          = magOpt.rows;
    filtreSecenekleri.anagruplar       = anaOpt.rows.map(r => r.anagrup);
    filtreSecenekleri.urunGruplari     = grpOpt.rows.map(r => r.urun_grubu);
    filtreSecenekleri.urunTipleri      = tipOpt.rows.map(r => r.urun_tipi);
    filtreSecenekleri.markalar         = mrkOpt.rows.map(r => r.marka_adi);
    filtreSecenekleri.sezonlar         = sezOpt.rows.map(r => r.sezon);
    filtreSecenekleri.renkler          = rnkOpt.rows.map(r => r.renk);
    filtreSecenekleri.cinsiyetler      = cinOpt.rows.map(r => r.cinsiyet);
    filtreSecenekleri.sporKategorileri = katOpt.rows.map(r => r.spor_kategorisi);
    filtreSecenekleri.mevsimler        = mevOpt.rows.map(r => r.mevsim);
    veriler                            = dataRes.rows;
    toplam                             = parseInt(countRes.rows[0].total);

  } catch (err) {
    hata = err.message;
    console.error('Veritabanı Hatası:', err);
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans text-slate-900">
      <div className="max-w-[1600px] mx-auto">
        <header className="w-full pb-6 mb-6">
          <Filter
            magazalar={magazalar}
            seciliMagazalar={seciliMagazalar}
            kritikOran={kritikOran}
            limitParam={limitParam}
            {...filtreSecenekleri}
          />
        </header>
        {hata ? (
          <div className="bg-rose-50 border-2 border-rose-500 rounded-xl p-10 text-center shadow-lg">
            <h2 className="text-rose-600 font-black text-2xl uppercase tracking-widest mb-4">Veritabanı Hatası Yakalandı</h2>
            <p className="text-slate-800 font-bold text-lg bg-white p-4 rounded-lg inline-block shadow-sm">{hata}</p>
          </div>
        ) : (
          <ClientTable
            veriler={veriler}
            kritikOran={kritikOran}
            page={page}
            totalPages={effectiveLimit > 0 ? Math.ceil(toplam / effectiveLimit) : 1}
            toplamSatir={toplam}
          />
        )}
      </div>
    </main>
  );
}
