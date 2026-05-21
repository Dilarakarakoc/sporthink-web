import { Suspense } from 'react';
import pool from './db';
import { cookies } from 'next/headers';
import Link from 'next/link';
import MagazaSecici from './MagazaSecici';
import BulunurlukGrafik from './BulunurlukGrafik';
import MagazaGrafik from './MagazaGrafik';
import MagazaTipiOzet from './MagazaTipiOzet';
import MagazaHaritasi from './MagazaHaritasi';
import SatisStokScatter from './SatisStokScatter';

export const dynamic = 'force-dynamic';

export default async function Dashboard({ searchParams }) {
  const params = await searchParams;
  const seciliMagazalar = params.magaza ? params.magaza.split(',').filter(Boolean) : [];
  const cookieStore = await cookies();
  const kritikOran = parseInt(cookieStore.get('kritik_oran')?.value || '60');

  let ozet           = { magaza_sayisi: 0, ort_bulunurluk: 0, kritik_urun: 0, toplam_satis: 0, toplam_urun: 0 };
  let tumMagazalar   = [];
  let magazaDetayler = [];
  let sezonlar       = [];
  let grafikVerisi   = [];
  let tipiOzet        = [];
  let haritaVerisi    = [];
  let sezonlarPerTip  = {};
  let seciliSezon    = [];
  let hata = null;

  try {
    const sorguListesi = [
      // Özet kartlar
      pool.query(`
        WITH gb AS (
          SELECT urun_id, COUNT(*) AS tanimli FROM barkodlar GROUP BY urun_id
        ),
        ms AS (
          SELECT b.urun_id, COUNT(DISTINCT b.beden) AS mevcut
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          WHERE s.miktar > 0
          GROUP BY b.urun_id
        ),
        bulunurluklar AS (
          SELECT COALESCE(ms.mevcut, 0)::numeric / gb.tanimli * 100 AS oran
          FROM gb LEFT JOIN ms ON ms.urun_id = gb.urun_id
        )
        SELECT
          (SELECT COUNT(*) FROM magazalar
           WHERE COALESCE(magaza_tipi,'') NOT ILIKE '%DEPO%'
             AND magaza_adi NOT ILIKE '%MERKEZ%') AS magaza_sayisi,
          (SELECT COUNT(DISTINCT urun_id) FROM barkodlar) AS toplam_urun,
          ROUND(AVG(oran), 1) AS ort_bulunurluk,
          COUNT(*) FILTER (WHERE oran < $1) AS kritik_urun,
          (SELECT COALESCE(SUM(adet), 0) FROM satislar) AS toplam_satis
        FROM bulunurluklar
      `, [kritikOran]),
      // Tüm mağazalar listesi (dropdown için)
      pool.query(`
        WITH gb AS (
          SELECT urun_id, COUNT(*) AS tanimli FROM barkodlar GROUP BY urun_id
        ),
        ms AS (
          SELECT m.magaza_adi, m.magaza_tipi, b.urun_id, COUNT(DISTINCT b.beden) AS mevcut
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN magazalar m ON m.id = s.magaza_id
          WHERE s.miktar > 0
            AND COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
            AND m.magaza_adi NOT ILIKE '%MERKEZ%'
          GROUP BY m.magaza_adi, m.magaza_tipi, b.urun_id
        ),
        mag_bulunurluk AS (
          SELECT ms.magaza_adi, ms.magaza_tipi,
            ROUND(ms.mevcut::numeric / gb.tanimli * 100, 1) AS bulunurluk
          FROM ms JOIN gb ON gb.urun_id = ms.urun_id
        )
        SELECT magaza_adi, magaza_tipi, ROUND(AVG(bulunurluk), 1) AS ort_bulunurluk
        FROM mag_bulunurluk
        GROUP BY magaza_adi, magaza_tipi
        ORDER BY magaza_adi ASC
      `),
      // Seçili mağazaların detayları
      ...(seciliMagazalar.length > 0 ? [pool.query(`
        WITH gb AS (
          SELECT urun_id, COUNT(*) AS tanimli FROM barkodlar GROUP BY urun_id
        ),
        magaza_stok AS (
          SELECT m.magaza_adi, b.urun_id, COUNT(DISTINCT b.beden) AS mevcut
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN magazalar m ON m.id = s.magaza_id
          WHERE s.miktar > 0 AND m.magaza_adi = ANY($1::text[])
          GROUP BY m.magaza_adi, b.urun_id
        ),
        bulunurluklar AS (
          SELECT ms.magaza_adi, ms.urun_id, gb.tanimli, ms.mevcut,
            ROUND(ms.mevcut::numeric / gb.tanimli * 100, 1) AS bulunurluk
          FROM magaza_stok ms JOIN gb ON gb.urun_id = ms.urun_id
        ),
        satis AS (
          SELECT m.magaza_adi, COALESCE(SUM(sat.adet), 0) AS toplam_satis
          FROM satislar sat
          JOIN magazalar m ON m.id = sat.magaza_id
          WHERE m.magaza_adi = ANY($1::text[])
          GROUP BY m.magaza_adi
        )
        SELECT
          b.magaza_adi,
          COUNT(DISTINCT b.urun_id)                        AS urun_sayisi,
          SUM(b.tanimli)                                   AS toplam_tanimli_beden,
          ROUND(AVG(b.bulunurluk), 1)                      AS ort_bulunurluk,
          COUNT(*) FILTER (WHERE b.bulunurluk < $2)        AS kritik_urun,
          COALESCE(s.toplam_satis, 0)                      AS toplam_satis
        FROM bulunurluklar b
        LEFT JOIN satis s ON s.magaza_adi = b.magaza_adi
        GROUP BY b.magaza_adi, s.toplam_satis
        ORDER BY b.magaza_adi ASC
      `, [seciliMagazalar, kritikOran])] : []),

      // Sezon listesi
      pool.query(`SELECT DISTINCT sezon FROM urunler WHERE sezon IS NOT NULL ORDER BY sezon DESC`),

      // Grafik: ürün grubu bazında bulunurluk
      pool.query(`
        WITH gb AS (
          SELECT b.urun_id, COUNT(*) AS tanimli
          FROM barkodlar b
          JOIN urunler u ON u.id = b.urun_id
          WHERE ($1::text[] IS NULL OR u.sezon = ANY($1::text[]))
          GROUP BY b.urun_id
        ),
        ms AS (
          SELECT b.urun_id, COUNT(DISTINCT b.beden) AS mevcut
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN urunler u ON u.id = b.urun_id
          JOIN magazalar m ON m.id = s.magaza_id
          WHERE s.miktar > 0
            AND ($1::text[] IS NULL OR u.sezon = ANY($1::text[]))
            AND ($2::text[] IS NULL OR m.magaza_tipi = ANY($2::text[]))
            AND COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
            AND m.magaza_adi NOT ILIKE '%MERKEZ%'
          GROUP BY b.urun_id
        ),
        per_urun AS (
          SELECT u.urun_grubu,
            ROUND(COALESCE(ms.mevcut, 0)::numeric / gb.tanimli * 100, 1) AS bulunurluk
          FROM gb
          JOIN urunler u ON u.id = gb.urun_id
          LEFT JOIN ms ON ms.urun_id = gb.urun_id
          WHERE u.urun_grubu IS NOT NULL
        )
        SELECT urun_grubu, ROUND(AVG(bulunurluk), 1) AS ort_bulunurluk, COUNT(*) AS urun_sayisi
        FROM per_urun
        GROUP BY urun_grubu
        ORDER BY ort_bulunurluk DESC
      `, [
        params.grafik_sezon ? params.grafik_sezon.split(',').filter(Boolean) : null,
        params.grafik_tip   ? params.grafik_tip.split(',').filter(Boolean)   : null,
      ]),

      // Mağaza tipi bazında özet
      pool.query(`
        WITH gb AS (
          SELECT urun_id, COUNT(*) AS tanimli FROM barkodlar GROUP BY urun_id
        ),
        ms AS (
          SELECT m.magaza_adi, m.magaza_tipi, b.urun_id, COUNT(DISTINCT b.beden) AS mevcut
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN magazalar m ON m.id = s.magaza_id
          WHERE s.miktar > 0
            AND COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
            AND m.magaza_adi NOT ILIKE '%MERKEZ%'
          GROUP BY m.magaza_adi, m.magaza_tipi, b.urun_id
        ),
        mag_bulunurluk AS (
          SELECT ms.magaza_adi, ms.magaza_tipi,
            ROUND(ms.mevcut::numeric / gb.tanimli * 100, 1) AS bulunurluk
          FROM ms JOIN gb ON gb.urun_id = ms.urun_id
        ),
        per_magaza AS (
          SELECT magaza_adi, magaza_tipi,
            ROUND(AVG(bulunurluk), 1) AS ort_bulunurluk,
            COUNT(*) FILTER (WHERE bulunurluk < $1) AS kritik_urun
          FROM mag_bulunurluk
          GROUP BY magaza_adi, magaza_tipi
        )
        SELECT magaza_tipi,
          COUNT(*) AS magaza_sayisi,
          ROUND(AVG(ort_bulunurluk), 1) AS ort_bulunurluk,
          SUM(kritik_urun) AS kritik_urun
        FROM per_magaza
        WHERE magaza_tipi IS NOT NULL
        GROUP BY magaza_tipi
        ORDER BY ort_bulunurluk DESC
      `, [kritikOran]),

      // Mağaza × ürün grubu ısı haritası
      pool.query(`
        WITH gb AS (
          SELECT b.urun_id, u.urun_grubu, COUNT(*) AS tanimli
          FROM barkodlar b
          JOIN urunler u ON u.id = b.urun_id
          WHERE u.urun_grubu IS NOT NULL
          GROUP BY b.urun_id, u.urun_grubu
        ),
        ms AS (
          SELECT m.magaza_adi, b.urun_id, COUNT(DISTINCT b.beden) AS mevcut
          FROM stoklar s
          JOIN barkodlar b ON b.id = s.barkod_id
          JOIN magazalar m ON m.id = s.magaza_id
          WHERE s.miktar > 0
            AND COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
            AND m.magaza_adi NOT ILIKE '%MERKEZ%'
          GROUP BY m.magaza_adi, b.urun_id
        ),
        per_urun_magaza AS (
          SELECT ms.magaza_adi, gb.urun_grubu,
            ROUND(COALESCE(ms.mevcut,0)::numeric / gb.tanimli * 100, 1) AS bulunurluk
          FROM gb
          JOIN ms ON ms.urun_id = gb.urun_id
        )
        SELECT magaza_adi, urun_grubu, ROUND(AVG(bulunurluk), 1) AS ort_bulunurluk
        FROM per_urun_magaza
        GROUP BY magaza_adi, urun_grubu
        ORDER BY magaza_adi, urun_grubu
      `),

      // Mağaza tipi → sezon bağımlı liste
      pool.query(`
        SELECT DISTINCT m.magaza_tipi, u.sezon
        FROM stoklar s
        JOIN barkodlar b ON b.id = s.barkod_id
        JOIN urunler u ON u.id = b.urun_id
        JOIN magazalar m ON m.id = s.magaza_id
        WHERE s.miktar > 0
          AND u.sezon IS NOT NULL
          AND m.magaza_tipi IS NOT NULL
          AND COALESCE(m.magaza_tipi,'') NOT ILIKE '%DEPO%'
          AND m.magaza_adi NOT ILIKE '%MERKEZ%'
        ORDER BY m.magaza_tipi, u.sezon DESC
      `),

    ];

    const results     = await Promise.all(sorguListesi);
    ozet              = results[0].rows[0] ?? { magaza_sayisi: 0, ort_bulunurluk: 0, kritik_urun: 0, toplam_satis: 0, toplam_urun: 0 };
    tumMagazalar      = results[1].rows;
    const sezonOffset = seciliMagazalar.length > 0 ? 3 : 2;
    if (seciliMagazalar.length > 0) magazaDetayler = results[2].rows;
    sezonlar     = results[sezonOffset].rows.map(r => r.sezon);
    grafikVerisi = results[sezonOffset + 1].rows;
    tipiOzet     = results[sezonOffset + 2].rows;
    haritaVerisi = results[sezonOffset + 3].rows;
    const sezonTipRaw = results[sezonOffset + 4].rows;
    sezonTipRaw.forEach(r => {
      if (!sezonlarPerTip[r.magaza_tipi]) sezonlarPerTip[r.magaza_tipi] = [];
      sezonlarPerTip[r.magaza_tipi].push(r.sezon);
    });
    seciliSezon  = params.grafik_sezon
      ? params.grafik_sezon.split(',').filter(Boolean)
      : [];

  } catch (err) {
    hata = err.message;
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans text-slate-900">
      <div className="max-w-[1600px] mx-auto space-y-8">

        {hata && (
          <div className="bg-rose-50 p-4 rounded-xl border border-rose-200 text-rose-600 font-bold text-sm">{hata}</div>
        )}

        {/* Özet Kartlar */}
        <div id="pdf-ozet" className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <MagazaSecici
            magazalar={tumMagazalar}
            seciliMagazalar={seciliMagazalar}
            toplamMagaza={ozet.magaza_sayisi}
          />
          <StatCard label="Ort. Bulunurluk" value={`%${ozet.ort_bulunurluk}`} renk="mavi" />
          <StatCard label="Toplam Ürün"    value={parseInt(ozet.toplam_urun).toLocaleString('tr-TR')} />
          <StatCard label={`Kritik Ürün (<%${kritikOran})`} value={parseInt(ozet.kritik_urun).toLocaleString('tr-TR')} renk="kirmizi" href="/kiriklik" />
          <StatCard label="Toplam Satış"    value={parseInt(ozet.toplam_satis).toLocaleString('tr-TR')} renk="yesil" href="/satislar" bilgi="adet" />
        </div>

        {/* Seçili Mağaza Detayları */}
        {magazaDetayler.length > 0 && (
          <div className="space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Seçili Mağazalar ({magazaDetayler.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {magazaDetayler.map((m, i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide truncate">{m.magaza_adi}</h3>
                    <Link
                      href={`/kiriklik?magaza=${encodeURIComponent(m.magaza_adi)}`}
                      className="text-[10px] font-black text-[#E62227] uppercase tracking-widest hover:underline flex-shrink-0 ml-3"
                    >
                      Analiz →
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-slate-100">
                    <DetayHucre label="Ürün"           value={parseInt(m.urun_sayisi).toLocaleString('tr-TR')} />
                    <DetayHucre label="Tanımlı Beden"  value={parseInt(m.toplam_tanimli_beden).toLocaleString('tr-TR')} />
                    <DetayHucre label="Ort. Bulunurluk" value={`%${m.ort_bulunurluk}`}
                      renk={parseFloat(m.ort_bulunurluk) >= 75 ? 'yesil' : parseFloat(m.ort_bulunurluk) >= 50 ? 'amber' : 'kirmizi'} />
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100">
                    <DetayHucre label="Kritik Ürün"  value={parseInt(m.kritik_urun).toLocaleString('tr-TR')} renk="kirmizi" />
                    <DetayHucre label="Toplam Satış" value={parseInt(m.toplam_satis).toLocaleString('tr-TR')} bilgi="adet" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grafikler */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print-section items-stretch">
          <div id="pdf-bulunurluk" className="h-full">
            <Suspense fallback={<div className="bg-white rounded-2xl border border-slate-200 shadow-sm h-64 animate-pulse" />}>
              <BulunurlukGrafik
                veriler={grafikVerisi}
                sezonlar={sezonlar}
                seciliSezonlar={seciliSezon}
                magazaTipleri={Array.isArray(tipiOzet) ? tipiOzet.map(r => r.magaza_tipi) : []}
                seciliMagazaTipleri={params.grafik_tip ? params.grafik_tip.split(',').filter(Boolean) : []}
                sezonlarPerTip={sezonlarPerTip}
              />
            </Suspense>
          </div>
          <div id="pdf-magaza" className="h-full">
            <MagazaGrafik veriler={tumMagazalar} />
          </div>
        </div>

        {/* Isı Haritası */}
        <div className="print-section">
          <MagazaHaritasi veriler={haritaVerisi} />
        </div>

        {/* Mağaza Tipi Özet */}
        <MagazaTipiOzet veriler={tipiOzet} />

        {/* Scatter: Satış vs Stok */}
        <div id="pdf-scatter" className="print-section">
          <SatisStokScatter />
        </div>

      </div>
    </main>
  );
}

function StatCard({ label, value, renk = 'varsayilan', href, bilgi }) {
  const renkler = {
    varsayilan: 'text-slate-800',
    kirmizi:    'text-[#E62227]',
    mavi:       'text-indigo-600',
    yesil:      'text-emerald-600',
  };
  const icerik = (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow h-full">
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-3">{label}</span>
      <div className="flex items-end gap-2">
        <span className={`text-2xl font-black ${renkler[renk]}`}>{value}</span>
        {bilgi && <span className="text-[10px] font-bold text-slate-400 mb-0.5">{bilgi}</span>}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{icerik}</Link> : icerik;
}

function DetayHucre({ label, value, renk = 'varsayilan', bilgi }) {
  const renkler = {
    varsayilan: 'text-slate-800',
    kirmizi:    'text-[#E62227]',
    mavi:       'text-indigo-600',
    yesil:      'text-emerald-600',
    amber:      'text-amber-500',
  };
  return (
    <div className="px-4 py-3">
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <div className="flex items-end gap-1">
        <span className={`text-base font-black ${renkler[renk]}`}>{value}</span>
        {bilgi && <span className="text-[9px] font-bold text-slate-400 mb-0.5">{bilgi}</span>}
      </div>
    </div>
  );
}
