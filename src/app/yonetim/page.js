import pool from '../db';
import { revalidatePath } from 'next/cache';
import StokForm from './StokForm';

export const dynamic = 'force-dynamic';

export default async function Yonetim() {
  const settingsRes = await pool.query("SELECT value FROM settings WHERE key = 'aktif_sezon_yili'");
  const aktifSezonYili = settingsRes.rows[0]?.value || '';

  const fRes = await pool.query(`
    SELECT
      array_agg(DISTINCT anagrup        ORDER BY anagrup)         FILTER (WHERE anagrup IS NOT NULL)        AS anagruplar,
      array_agg(DISTINCT spor_kategorisi ORDER BY spor_kategorisi) FILTER (WHERE spor_kategorisi IS NOT NULL) AS spor_kategorileri,
      array_agg(DISTINCT urun_tipi      ORDER BY urun_tipi)       FILTER (WHERE urun_tipi IS NOT NULL)       AS urun_tipleri,
      array_agg(DISTINCT urun_grubu     ORDER BY urun_grubu)      FILTER (WHERE urun_grubu IS NOT NULL)      AS urun_gruplari,
      array_agg(DISTINCT sezon          ORDER BY sezon)           FILTER (WHERE sezon IS NOT NULL)           AS sezonlar,
      array_agg(DISTINCT mevsim         ORDER BY mevsim)          FILTER (WHERE mevsim IS NOT NULL)          AS mevsimler,
      array_agg(DISTINCT renk           ORDER BY renk)            FILTER (WHERE renk IS NOT NULL)            AS renkler,
      array_agg(DISTINCT marka_kodu     ORDER BY marka_kodu)      FILTER (WHERE marka_kodu IS NOT NULL)      AS marka_kodlari,
      array_agg(DISTINCT marka_adi      ORDER BY marka_adi)       FILTER (WHERE marka_adi IS NOT NULL)       AS marka_adlari
    FROM urunler
  `);
  const f = fRes.rows[0] || {};
  
  // 1. MAĞAZA EKLEME İŞLEMİ
  async function magazaEkle(formData) {
    'use server';
    const ad = formData.get('magaza_adi');
    const sehir = formData.get('sehir');
    try {
      await pool.query('INSERT INTO magazalar (magaza_adi, sehir) VALUES ($1, $2)', [ad, sehir]);
      revalidatePath('/yonetim'); 
      revalidatePath('/'); 
    } catch (err) { 
      console.error("Mağaza eklenirken hata:", err.message); 
    }
  }

  // 2. AKTİF SEZON GÜNCELLEME
  async function aktifSezonGuncelle(formData) {
    'use server';
    const yil = formData.get('aktif_sezon_yili')?.trim();
    if (!yil) return;
    try {
      await pool.query(
        "INSERT INTO settings (key, value) VALUES ('aktif_sezon_yili', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
        [yil]
      );
      revalidatePath('/yonetim');
    } catch (err) {
      console.error('Aktif sezon güncellenirken hata:', err.message);
    }
  }

  // 3. STOK GÜNCELLEME VE EKLEME İŞLEMİ (UPSERT)
  async function urunKaydetVeyaGuncelle(formData) {
    'use server';
    const stok_sistem_no  = parseInt(formData.get('stok_sistem_no'));
    const stok_kodu       = formData.get('stok_kodu')       || null;
    const stok_adi        = formData.get('stok_adi')        || null;
    const marka_kodu      = formData.get('marka_kodu')      || null;
    const marka_adi       = formData.get('marka_adi')       || null;
    const sezon           = formData.get('sezon')           || null;
    const anagrup         = formData.get('anagrup')         || null;
    const spor_kategorisi = formData.get('spor_kategorisi') || null;
    const urun_tipi       = formData.get('urun_tipi')       || null;
    const urun_grubu      = formData.get('urun_grubu')      || null;
    const cinsiyet        = formData.get('cinsiyet')        || null;
    const renk            = formData.get('renk')            || null;
    const mevsim          = formData.get('mevsim')          || null;
    const carry_over      = formData.get('carry_over')      || null;
    const indirim_orani   = formData.get('indirim_orani')   || null;

    try {
      await pool.query(
        `INSERT INTO urunler
          (stok_sistem_no, stok_kodu, stok_adi, marka_kodu, marka_adi,
           sezon, anagrup, spor_kategorisi, urun_tipi, urun_grubu,
           cinsiyet, renk, mevsim, carry_over, indirim_orani)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (stok_sistem_no) DO UPDATE SET
          stok_kodu       = EXCLUDED.stok_kodu,
          stok_adi        = EXCLUDED.stok_adi,
          marka_kodu      = EXCLUDED.marka_kodu,
          marka_adi       = EXCLUDED.marka_adi,
          sezon           = EXCLUDED.sezon,
          anagrup         = EXCLUDED.anagrup,
          spor_kategorisi = EXCLUDED.spor_kategorisi,
          urun_tipi       = EXCLUDED.urun_tipi,
          urun_grubu      = EXCLUDED.urun_grubu,
          cinsiyet        = EXCLUDED.cinsiyet,
          renk            = EXCLUDED.renk,
          mevsim          = EXCLUDED.mevsim,
          carry_over      = EXCLUDED.carry_over,
          indirim_orani   = EXCLUDED.indirim_orani`,
        [stok_sistem_no, stok_kodu, stok_adi, marka_kodu, marka_adi,
         sezon, anagrup, spor_kategorisi, urun_tipi, urun_grubu,
         cinsiyet, renk, mevsim, carry_over, indirim_orani]
      );
      revalidatePath('/yonetim');
      revalidatePath('/');
    } catch (err) {
      console.error("Stok kaydedilirken hata:", err.message);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10 font-sans text-slate-900">
      <div className="max-w-7xl mx-auto space-y-10">
        
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-black tracking-tighter text-slate-800 uppercase leading-none">Sistem Yönetimi</h1>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mt-2">Mevcut Stokları Güncelle veya Yeni Kayıt Ekle</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* MAĞAZA İŞLEMLERİ FORMU + AKTİF SEZON */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <section className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
              <h2 className="font-black uppercase text-xs tracking-widest text-slate-700 mb-6 border-b pb-4">Mağaza İşlemleri</h2>
              <form action={magazaEkle} className="space-y-4">
                <InputItem label="Mağaza Adı" name="magaza_adi" required />
                <InputItem label="Şehir" name="sehir" required />
                <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-[0.2em] hover:bg-[#E62227] transition-all mt-4">Mağazayı Kaydet</button>
              </form>
            </section>

            <section className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
              <h2 className="font-black uppercase text-xs tracking-widest text-slate-700 mb-6 border-b pb-4">Aktif Sezon</h2>
              <p className="text-[10px] text-slate-400 font-bold mb-4">
                Mevcut değer: <span className="text-slate-700 font-black">{aktifSezonYili || '—'}</span>
              </p>
              <form action={aktifSezonGuncelle} className="space-y-4">
                <InputItem label="Sezon Yılı (örn: 26)" name="aktif_sezon_yili" required />
                <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase tracking-[0.2em] hover:bg-[#E62227] transition-all mt-4">Kaydet</button>
              </form>
            </section>
          </div>

          {/* STOK GÜNCELLEME VE EKLEME FORMU */}
          <section className="lg:col-span-8 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
            <h2 className="font-black uppercase text-xs tracking-widest text-slate-700 mb-6 border-b pb-4">Stok Güncelle / Yeni Ekle</h2>
            <p className="text-[10px] text-amber-600 font-bold mb-4">💡 Mevcut bir stokun kodunu yazarsanız bilgileri güncellenir, yeni bir kod yazarsanız stok eklenir.</p>
            <StokForm action={urunKaydetVeyaGuncelle} options={{
              marka_kodlari:    f.marka_kodlari    || [],
              marka_adlari:     f.marka_adlari     || [],
              anagruplar:       f.anagruplar       || [],
              spor_kategorileri:f.spor_kategorileri|| [],
              urun_tipleri:     f.urun_tipleri     || [],
              urun_gruplari:    f.urun_gruplari    || [],
              sezonlar:         f.sezonlar         || [],
              mevsimler:        f.mevsimler        || [],
              renkler:          f.renkler          || [],
            }} />
          </section>

        </div>
      </div>
    </main>
  );
}

function InputItem({ label, name, required = false }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">{label}</label>
      <input
        name={name}
        required={required}
        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all"
      />
    </div>
  );
}

