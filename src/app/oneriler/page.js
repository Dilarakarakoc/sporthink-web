import pool from '../db';
import { cookies } from 'next/headers';
import TransferClient from './TransferClient';

export const dynamic = 'force-dynamic';
const SAYFA_BOYUTU = 100;

export default async function TransferPage({ searchParams }) {
  const params = await searchParams;
  const seciliKaynaklar = params.kaynak ? params.kaynak.split(',').filter(Boolean) : [];
  const seciliHedefler  = params.hedef  ? params.hedef.split(',').filter(Boolean)  : [];
  const cookieStore     = await cookies();
  const kritikOran      = params.oran !== undefined ? parseInt(params.oran) : parseInt(cookieStore.get('kritik_oran')?.value || '60');
  const sqlMod          = params.mod  || null;
  const katsayi         = params.katsayi !== undefined ? parseFloat(params.katsayi) : 2;
  const maks            = params.maks   !== undefined ? parseInt(params.maks)       : 3;
  const parseMulti = (val) => val ? val.split(',').filter(Boolean) : null;
  const sqlMarka     = parseMulti(params.marka);
  const sqlSezon     = parseMulti(params.sezon);
  const sqlAnagrup   = parseMulti(params.anagrup);
  const sqlUrunGrubu = parseMulti(params.urun_grubu);
  const sqlUrunTipi  = parseMulti(params.urun_tipi);
  const sqlCinsiyet  = parseMulti(params.cinsiyet);
  const sqlMevsim    = parseMulti(params.mevsim);
  const sqlKategori  = parseMulti(params.kategori);
  const page            = parseInt(params.page) || 1;
  const offset          = (page - 1) * SAYFA_BOYUTU;

  const kaynakParam = seciliKaynaklar.length > 0 ? seciliKaynaklar : [];
  const hedefParam  = seciliHedefler.length  > 0 ? seciliHedefler  : [];

  let veriler        = [];
  let validPairs     = [];
  let magazaTipleri  = {};
  let toplamKayit    = 0;
  let sonrakiSayfaVar = false;
  let hata         = null;

  // ─── CTE: kırıklık bazlı transfer mantığı ──────────────────────────────────
  // $1 = sqlKaynak, $2 = kritikOran, $3 = sqlMod, $4 = sqlHedef
  const cteBolumu = `
    WITH
    MevcutSezon AS (
      SELECT sezon FROM urunler ORDER BY sezon DESC LIMIT 1
    ),
    FiltrelijBedenler AS (
      SELECT b.id AS barkod_id, b.urun_id, b.beden, b.barkod,
             u.stok_kodu, u.stok_adi, u.marka_adi, u.sezon, u.cinsiyet,
             u.anagrup, u.renk, u.indirim_orani, u.urun_tipi, u.urun_grubu,
             u.spor_kategorisi, u.mevsim
      FROM barkodlar b
      JOIN urunler u ON u.id = b.urun_id
      WHERE ($7::text[]  IS NULL OR u.marka_adi      ILIKE ANY($7::text[]))
        AND ($8::text[]  IS NULL OR u.sezon           ILIKE ANY($8::text[]))
        AND ($9::text[]  IS NULL OR u.anagrup         ILIKE ANY($9::text[]))
        AND ($10::text[] IS NULL OR u.urun_grubu      ILIKE ANY($10::text[]))
        AND ($11::text[] IS NULL OR u.urun_tipi       ILIKE ANY($11::text[]))
        AND ($12::text[] IS NULL OR u.cinsiyet        ILIKE ANY($12::text[]))
        AND ($13::text[] IS NULL OR u.mevsim          ILIKE ANY($13::text[]))
        AND ($14::text[] IS NULL OR u.spor_kategorisi ILIKE ANY($14::text[]))
    ),
    -- Hedef mağazalar (depo/merkez/outlet değil)
    HedefMagazalar AS (
      SELECT id AS magaza_id, magaza_adi
      FROM magazalar
      WHERE COALESCE(magaza_tipi, '') NOT ILIKE '%DEPO%'
        AND magaza_adi NOT ILIKE '%MERKEZ%'
        AND COALESCE(magaza_tipi, '') NOT ILIKE '%OUTLET%'
    ),
    -- Sadece gerçekten stoğu olan (mağaza, ürün) çiftleri — CROSS JOIN yerine
    StokluCiftler AS (
      SELECT DISTINCT s.magaza_id, fb.urun_id
      FROM stoklar s
      JOIN FiltrelijBedenler fb ON fb.barkod_id = s.barkod_id
      JOIN HedefMagazalar hm ON hm.magaza_id = s.magaza_id
      WHERE s.miktar > 0
    ),
    -- Her (mağaza, ürün) çifti için bulunurluk oranı
    MagazaUrunBulunurluk AS (
      SELECT
        sc.magaza_id, hm.magaza_adi,
        sc.urun_id,
        COUNT(fb.barkod_id) AS tanimli_beden,
        COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0) AS mevcut_beden,
        ROUND(
          COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0)::numeric
          / NULLIF(COUNT(fb.barkod_id), 0) * 100, 2
        ) AS bulunurluk_orani
      FROM StokluCiftler sc
      JOIN HedefMagazalar hm ON hm.magaza_id = sc.magaza_id
      JOIN FiltrelijBedenler fb ON fb.urun_id = sc.urun_id
      LEFT JOIN stoklar s ON s.barkod_id = fb.barkod_id AND s.magaza_id = sc.magaza_id
      GROUP BY sc.magaza_id, hm.magaza_adi, sc.urun_id
      HAVING COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0) > 0
        AND (
          ($3 = 'beden' AND COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0) <= 2)
          OR
          ($3 IS DISTINCT FROM 'beden' AND ROUND(
            COUNT(s.barkod_id) FILTER (WHERE COALESCE(s.miktar, 0) > 0)::numeric
            / NULLIF(COUNT(fb.barkod_id), 0) * 100, 2
          ) < $2)
        )
    ),
    -- Eksik bedenler: kırıklığı olan (mağaza, ürün) için hangi bedenler 0
    EksikBedenler AS (
      SELECT
        mub.magaza_id AS hedef_magaza_id,
        mub.magaza_adi AS hedef_magaza,
        mub.urun_id,
        mub.bulunurluk_orani,
        fb.barkod_id, fb.beden, fb.barkod,
        fb.stok_kodu, fb.stok_adi, fb.marka_adi, fb.sezon, fb.cinsiyet,
        fb.anagrup, fb.renk, fb.indirim_orani, fb.urun_tipi, fb.urun_grubu,
        fb.spor_kategorisi, fb.mevsim
      FROM MagazaUrunBulunurluk mub
      JOIN FiltrelijBedenler fb ON fb.urun_id = mub.urun_id
      LEFT JOIN stoklar s ON s.barkod_id = fb.barkod_id AND s.magaza_id = mub.magaza_id
      WHERE COALESCE(s.miktar, 0) = 0
    ),
    -- Depo/merkez stokları (sadece ilgili barkodlar)
    DepoStoklari AS (
      SELECT s.barkod_id, m.magaza_adi AS kaynak_magaza,
             m.magaza_tipi AS kaynak_tipi, s.miktar AS kaynak_stok
      FROM stoklar s
      JOIN magazalar m ON m.id = s.magaza_id
      WHERE s.miktar > 0
        AND (COALESCE(m.magaza_tipi, '') ILIKE '%DEPO%' OR m.magaza_adi ILIKE '%MERKEZ%')
        AND s.barkod_id IN (SELECT barkod_id FROM FiltrelijBedenler)
    ),
    -- Satış performansı (ürün bazında — sadece ilgili ürünler)
    SatisPerformans AS (
      SELECT b.urun_id, sat.magaza_id, SUM(sat.adet) AS toplam_satis
      FROM satislar sat
      JOIN barkodlar b ON b.id = sat.barkod_id
      WHERE b.urun_id IN (SELECT urun_id FROM FiltrelijBedenler)
      GROUP BY b.urun_id, sat.magaza_id
    ),
    -- Satış performansı (barkod/beden bazında — sadece ilgili barkodlar)
    BarkodSatis AS (
      SELECT sat.barkod_id, sat.magaza_id, SUM(sat.adet) AS toplam_satis
      FROM satislar sat
      WHERE sat.barkod_id IN (SELECT barkod_id FROM FiltrelijBedenler)
      GROUP BY sat.barkod_id, sat.magaza_id
    ),
    -- Durum 1: Depoda eksik beden var → depodan gönder
    DepoOneri AS (
      SELECT
        eb.hedef_magaza_id, eb.hedef_magaza,
        eb.urun_id, eb.stok_kodu, eb.stok_adi, eb.marka_adi,
        eb.sezon, eb.cinsiyet, eb.anagrup, eb.renk, eb.indirim_orani,
        eb.urun_tipi, eb.urun_grubu, eb.spor_kategorisi, eb.mevsim,
        eb.bulunurluk_orani,
        eb.barkod_id, eb.beden, eb.barkod,
        ds.kaynak_magaza, ds.kaynak_tipi, ds.kaynak_stok,
        LEAST(
          CASE WHEN COALESCE(bs.toplam_satis, 0) > 0
            THEN FLOOR(bs.toplam_satis * $5::numeric)::integer
            ELSE $6::integer
          END,
          ds.kaynak_stok
        ) AS onerilen_miktar,
        0::numeric AS satis_hizi,
        1 AS oncelik
      FROM EksikBedenler eb
      JOIN DepoStoklari ds ON ds.barkod_id = eb.barkod_id
      LEFT JOIN BarkodSatis bs ON bs.barkod_id = eb.barkod_id AND bs.magaza_id = eb.hedef_magaza_id
    ),
    -- Durum 2: Depoda yok → daha iyi satan mağazaya, daha az satandan al
    MagazaOneri AS (
      SELECT
        eb.hedef_magaza_id, eb.hedef_magaza,
        eb.urun_id, eb.stok_kodu, eb.stok_adi, eb.marka_adi,
        eb.sezon, eb.cinsiyet, eb.anagrup, eb.renk, eb.indirim_orani,
        eb.urun_tipi, eb.urun_grubu, eb.spor_kategorisi, eb.mevsim,
        eb.bulunurluk_orani,
        eb.barkod_id, eb.beden, eb.barkod,
        m_k.magaza_adi AS kaynak_magaza, m_k.magaza_tipi AS kaynak_tipi,
        s_k.miktar AS kaynak_stok,
        LEAST(
          CASE WHEN COALESCE(bs.toplam_satis, 0) > 0
            THEN FLOOR(bs.toplam_satis * $5::numeric)::integer
            ELSE $6::integer
          END,
          s_k.miktar
        ) AS onerilen_miktar,
        COALESCE(hedef_sp.toplam_satis, 0)::numeric AS satis_hizi,
        2 AS oncelik
      FROM EksikBedenler eb
      JOIN stoklar s_k ON s_k.barkod_id = eb.barkod_id AND s_k.miktar > 0
      JOIN magazalar m_k ON m_k.id = s_k.magaza_id
        AND COALESCE(m_k.magaza_tipi, '') NOT ILIKE '%DEPO%'
        AND m_k.magaza_adi NOT ILIKE '%MERKEZ%'
        AND m_k.id != eb.hedef_magaza_id
      LEFT JOIN SatisPerformans hedef_sp  ON hedef_sp.urun_id  = eb.urun_id AND hedef_sp.magaza_id  = eb.hedef_magaza_id
      LEFT JOIN SatisPerformans kaynak_sp ON kaynak_sp.urun_id = eb.urun_id AND kaynak_sp.magaza_id = s_k.magaza_id
      LEFT JOIN BarkodSatis bs ON bs.barkod_id = eb.barkod_id AND bs.magaza_id = eb.hedef_magaza_id
      WHERE NOT EXISTS (
        SELECT 1 FROM DepoStoklari ds WHERE ds.barkod_id = eb.barkod_id
      )
      AND COALESCE(hedef_sp.toplam_satis, 0) > COALESCE(kaynak_sp.toplam_satis, 0)
    ),
    TumOneriler AS (
      SELECT * FROM DepoOneri
      UNION ALL
      SELECT * FROM MagazaOneri
    ),
    -- İzin kaydı olan mağazaları bir kez hesapla
    KisitliMagazalar AS (
      SELECT DISTINCT magaza_id FROM magaza_marka_izin
    ),
    -- Tüm mağazalarda kırık olan ürünler → konsolidasyon sekmesine ayrılır, burada gösterilmez
    KonsolidasyonAdaylari AS (
      SELECT sc.urun_id
      FROM StokluCiftler sc
      GROUP BY sc.urun_id
      HAVING COUNT(DISTINCT sc.magaza_id) >= 2
        AND COUNT(DISTINCT sc.magaza_id) = (
          SELECT COUNT(DISTINCT magaza_id)
          FROM MagazaUrunBulunurluk mub
          WHERE mub.urun_id = sc.urun_id
        )
    ),
    -- Mağaza marka izin filtresi + konsolidasyon adaylarını çıkar
    FiltreliOneriler AS (
      SELECT t.*
      FROM TumOneriler t
      LEFT JOIN KisitliMagazalar km ON km.magaza_id = t.hedef_magaza_id
      WHERE (km.magaza_id IS NULL
        OR EXISTS (
          SELECT 1 FROM magaza_marka_izin mmi
          WHERE mmi.magaza_id = t.hedef_magaza_id
            AND mmi.marka_adi = t.marka_adi
        ))
        AND NOT EXISTS (
          SELECT 1 FROM KonsolidasyonAdaylari ka WHERE ka.urun_id = t.urun_id
        )
    )
  `;

  const filtre = `(COALESCE(array_length($1::text[], 1), 0) = 0 OR kaynak_magaza = ANY($1::text[])) AND (COALESCE(array_length($4::text[], 1), 0) = 0 OR hedef_magaza = ANY($4::text[]))`;
  const siralama = `ORDER BY oncelik ASC, bulunurluk_orani ASC, satis_hizi DESC`;

  try {
    const [dataRes, magazalarRes, pairsRes] = await Promise.all([
      pool.query(
        `${cteBolumu} SELECT *, COUNT(*) OVER() AS toplam_kayit FROM FiltreliOneriler WHERE ${filtre} ${siralama} LIMIT $15 OFFSET $16`,
        [kaynakParam, kritikOran, sqlMod, hedefParam, katsayi, maks, sqlMarka, sqlSezon, sqlAnagrup, sqlUrunGrubu, sqlUrunTipi, sqlCinsiyet, sqlMevsim, sqlKategori, SAYFA_BOYUTU + 1, offset]
      ),
      pool.query(`SELECT magaza_adi, COALESCE(magaza_tipi, '') AS magaza_tipi FROM magazalar ORDER BY magaza_adi`),
      pool.query(
        `${cteBolumu} SELECT DISTINCT kaynak_magaza, hedef_magaza FROM FiltreliOneriler WHERE ${filtre}`,
        [null, kritikOran, sqlMod, null, katsayi, maks, sqlMarka, sqlSezon, sqlAnagrup, sqlUrunGrubu, sqlUrunTipi, sqlCinsiyet, sqlMevsim, sqlKategori]
      ),
    ]);

    const tumSatirlar = dataRes.rows;
    sonrakiSayfaVar = tumSatirlar.length > SAYFA_BOYUTU;
    veriler     = sonrakiSayfaVar ? tumSatirlar.slice(0, SAYFA_BOYUTU) : tumSatirlar;
    toplamKayit = veriler.length > 0 ? parseInt(veriler[0].toplam_kayit || 0) : 0;

    validPairs = pairsRes.rows;
    magazaTipleri = Object.fromEntries(magazalarRes.rows.map(m => [m.magaza_adi, m.magaza_tipi || '']));
  } catch (err) {
    hata = err.message;
  }

  const toplamSayfa = toplamKayit !== null
    ? Math.max(1, Math.ceil(toplamKayit / SAYFA_BOYUTU))
    : (sonrakiSayfaVar ? page + 1 : page);

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans text-slate-900 text-left">
      <div className="max-w-[1600px] mx-auto space-y-8">
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tighter text-left">Akıllı Transfer Önerileri</h1>
          {(kritikOran !== 60 || sqlMod) && (
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">
              Kritik Sınır: %{kritikOran}
              {sqlMod === 'beden' && ' · Mod: 1-2 Beden'}
              {sqlMod === 'oran' && ' · Mod: Bulunurluk %'}
            </p>
          )}
        </div>
        {hata ? (
          <div className="bg-rose-50 p-6 rounded-xl border-2 border-rose-200 text-rose-600 font-bold">{hata}</div>
        ) : (
          <TransferClient
            veriler={veriler}
            validPairs={validPairs}
            magazaTipleri={magazaTipleri}
            seciliKaynaklar={seciliKaynaklar}
            seciliHedefler={seciliHedefler}
            page={page}
            toplamSayfa={toplamSayfa}
            toplamKayit={toplamKayit}
            sonrakiSayfaVar={sonrakiSayfaVar}
            katsayi={katsayi}
            maks={maks}
          />
        )}
      </div>
    </main>
  );
}
