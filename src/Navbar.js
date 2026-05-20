"use client";

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [excelYukleniyor, setExcelYukleniyor] = useState(false);

  const handleRaporOlustur = () => {
    window.print();
  };


  const handleGlobalExcelExport = async () => {
    const tarih = new Date().toISOString().split('T')[0];

    if (pathname?.includes('/oneriler')) {
      setExcelYukleniyor(true);
      try {
        const p = searchParams.toString();
        const qs = p ? `${p}&` : '';

        const [transferRes, konsoRes, outletRes, indirimRes] = await Promise.all([
          fetch(`/api/report/transfer?${p}`).then(r => r.json()),
          fetch(`/api/konsolidasyon?${qs}all=1`).then(r => r.json()),
          fetch(`/api/outlet?${qs}all=1`).then(r => r.json()),
          fetch(`/api/indirim-onerileri?${qs}all=1`).then(r => r.json()),
        ]);

        if (transferRes.error) throw new Error('Transfer: ' + transferRes.error);
        if (konsoRes.error)    throw new Error('Konsolidasyon: ' + konsoRes.error);
        if (outletRes.error)   throw new Error('Outlet: ' + outletRes.error);
        if (indirimRes.error)  throw new Error('İndirim: ' + indirimRes.error);

        const XLSX = await import('xlsx');
        const wb = XLSX.utils.book_new();

        const tHeaders = ['Hedef Mağaza','Kaynak Mağaza','Kaynak Tipi','Ürün Kodu','Ürün Adı','Marka','Sezon','Renk','Cinsiyet','Beden','Barkod','Öneri','Kaynak Stok'];
        const tRows = (transferRes.rows || []).map(r => [
          r.hedef_magaza, r.kaynak_magaza, r.oncelik === 1 ? 'Depo' : 'Mağaza',
          r.stok_kodu, r.stok_adi, r.marka_adi, r.sezon, r.renk, r.cinsiyet,
          r.beden, r.barkod, r.onerilen_miktar, r.kaynak_stok,
        ]);
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([tHeaders, ...tRows]), 'Transfer Önerileri');

        const kHeaders = ['Kaynak Mağaza','Hedef Mağaza','Ürün Kodu','Ürün Adı','Marka','Sezon','Renk','Cinsiyet','Anagrup','Spor','Grup','Mevsim','Bölüm','Beden','Barkod','Transfer Miktar','Hedef Satış','Bulunurluk %'];
        const kRows = (konsoRes.rows || []).map(r => [
          r.kaynak_magaza, r.hedef_magaza, r.stok_kodu, r.stok_adi, r.marka_adi,
          r.sezon, r.renk, r.cinsiyet, r.anagrup, r.spor_kategorisi, r.urun_grubu,
          r.mevsim, r.urun_tipi, r.beden, r.barkod, r.transfer_miktar, r.hedef_satis, r.sonrasi_bulunurluk,
        ]);
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([kHeaders, ...kRows]), 'Konsolidasyon');

        const oHeaders = ['Kaynak Mağaza','Hedef Outlet','Ürün Kodu','Ürün Adı','Marka','Sezon','Renk','Cinsiyet','Anagrup','Spor','Grup','Mevsim','Bölüm','Beden','Barkod','İndirim','Miktar'];
        const oRows = (outletRes.rows || []).map(r => [
          r.kaynak_magaza, r.hedef_magaza, r.stok_kodu, r.stok_adi, r.marka_adi,
          r.sezon, r.renk, r.cinsiyet, r.anagrup, r.spor_kategorisi, r.urun_grubu,
          r.mevsim, r.urun_tipi, r.beden, r.barkod, r.indirim_orani, r.onerilen_miktar,
        ]);
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([oHeaders, ...oRows]), 'Outlet Önerileri');

        const iHeaders = ['Mağaza','Ürün Kodu','Ürün Adı','Marka','Sezon','Renk','Cinsiyet','Anagrup','Spor','Grup','Mevsim','Bölüm','Beden','Barkod','Mevcut İndirim','Öneri Türü','14G Satış'];
        const iRows = (indirimRes.rows || []).map(r => [
          r.magaza_adi, r.stok_kodu, r.stok_adi, r.marka_adi, r.sezon, r.renk,
          r.cinsiyet, r.anagrup, r.spor_kategorisi, r.urun_grubu, r.mevsim,
          r.urun_tipi, r.beden, r.barkod, r.indirim_orani, r.oneri_turu, r.satis_14_gun,
        ]);
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([iHeaders, ...iRows]), 'İndirim Önerileri');

        XLSX.writeFile(wb, `sporthink_oneriler_${tarih}.xlsx`);
      } catch (err) {
        alert('Excel aktarma hatası: ' + err.message);
      } finally {
        setExcelYukleniyor(false);
      }
      return;
    }

    const apiConfig = {
      '/kiriklik': {
        api: '/api/report/kiriklik',
        dosya: 'Kiriklik',
        headers: ['Mağaza', 'Stok Kodu', 'Stok Adı', 'Marka', 'Renk', 'Sezon', 'Ana Grup', 'Spor Kategorisi', 'Ürün Tipi', 'Ürün Grubu', 'Cinsiyet', 'Mevsim', 'Tanımlı Beden', 'Mevcut Beden', 'Bulunurluk %'],
        mapper: r => [r.magaza_adi, r.stok_kodu, r.stok_adi, r.marka_adi, r.renk, r.sezon, r.anagrup, r.spor_kategorisi, r.urun_tipi, r.urun_grubu, r.cinsiyet, r.mevsim, r.tanimli_beden_sayisi, r.magaza_mevcut_sayisi, `%${r.magaza_bulunurluk_orani}`],
      },
      '/satislar': {
        api: '/api/report/satislar',
        dosya: 'Satislar',
        headers: ['Tarih', 'Mağaza', 'Marka', 'Stok Kodu', 'Stok Adı', 'Sezon', 'Cinsiyet', 'Ana Grup', 'Beden', 'Barkod', 'Adet'],
        mapper: r => [r.satis_tarihi, r.magaza_adi, r.marka_adi, r.stok_kodu, r.stok_adi, r.sezon, r.cinsiyet, r.anagrup, r.beden, r.barkod, r.adet],
      },
    };

    const config = Object.entries(apiConfig).find(([key]) => pathname?.includes(key))?.[1];

    if (config) {
      setExcelYukleniyor(true);
      try {
        const res = await fetch(`${config.api}?${searchParams.toString()}`);
        const { rows, error } = await res.json();
        if (error) throw new Error(error);
        if (!rows || rows.length === 0) { alert('Dışa aktarılacak veri bulunamadı.'); return; }

        const csvRows = rows.map(r =>
          config.mapper(r).map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')
        );
        const bom = '﻿';
        const csv = bom + [config.headers.map(h => `"${h}"`).join(';'), ...csvRows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Sporthink_${config.dosya}_${tarih}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        alert('Excel aktarma hatası: ' + err.message);
      } finally {
        setExcelYukleniyor(false);
      }
      return;
    }

    const table = document.querySelector('table');
    if (!table) { alert("Bu sayfada dışa aktarılacak bir tablo bulunamadı!"); return; }

    const rows = Array.from(table.querySelectorAll('tr'));
    const csvContent = rows.map(row =>
      Array.from(row.querySelectorAll('th, td')).map(cell => {
        let text = (cell.innerText || cell.textContent).replace(/(\r\n|\n|\r)/gm, " ");
        return `"${text.replace(/"/g, '""')}"`;
      }).join(';')
    ).join('\n');

    const bom = '﻿';
    const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Sporthink_Rapor_${tarih}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const kiriklikParams = () => {
    const p = new URLSearchParams();
    const oran = searchParams.get('oran');
    const mod = searchParams.get('mod');
    if (oran) p.set('oran', oran);
    if (mod) p.set('mod', mod);
    const s = p.toString();
    return s ? `/kiriklik?${s}` : '/kiriklik';
  };

  const onerilerParams = () => {
    const p = new URLSearchParams();
    const keys = ['oran', 'mod', 'marka', 'sezon', 'anagrup', 'urun_grubu', 'urun_tipi', 'cinsiyet', 'mevsim', 'kategori'];
    for (const key of keys) {
      const val = searchParams.get(key);
      if (val) p.set(key, val);
    }
    const s = p.toString();
    return s ? `/oneriler?${s}` : '/oneriler';
  };

  if (pathname?.includes('/login')) {
    return null;
  }

  return (
    <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-[100] shadow-sm">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px]">

          {/* Sol Kısım: Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="text-2xl font-black tracking-tighter text-white">SP<span className="text-[#E62227]">O</span>RTHİNK</span>
            </Link>
          </div>

          {/* Orta Kısım: Menü Linkleri */}
          <div className="hidden md:block">
            <div className="flex items-center space-x-2 lg:space-x-4">
              <NavLink href="/" active={pathname === '/'}>Ana Sayfa</NavLink>
              <NavLink href={kiriklikParams()} active={pathname === '/kiriklik'}>Kırıklık Analizi</NavLink>
              <NavLink href={onerilerParams()} active={pathname?.includes('/oneriler')}>Transfer Önerileri</NavLink>
              <NavLink href="/satislar" active={pathname?.includes('/satislar')}>Satış Verisi</NavLink>
              <NavLink href="/yonetim" active={pathname?.includes('/yonetim')}>Sistem Yönetimi</NavLink>
              <NavLink href="/urun-ekle" active={pathname?.includes('/urun-ekle')}>Mağaza Ayarları</NavLink>
            </div>
          </div>

          {/* Sağ Kısım: RAPOR + EXCEL BUTONLARI */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleRaporOlustur}
              className="group flex items-center gap-2 bg-indigo-500/10 hover:bg-indigo-500 text-indigo-400 hover:text-white px-4 py-2 rounded-full border border-indigo-500/20 transition-all duration-300 shadow-sm"
              title="Sayfayı Yazdır / PDF Olarak Kaydet"
            >
              <svg className="w-4 h-4 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span className="text-[10px] font-black uppercase tracking-widest">Rapor Oluştur</span>
            </button>
            <button
              onClick={handleGlobalExcelExport}
              disabled={excelYukleniyor}
              className="group flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white px-4 py-2 rounded-full border border-emerald-500/20 transition-all duration-300 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              title="Filtrelenmiş Tüm Veriyi Excel'e Aktar"
            >
              {excelYukleniyor ? (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
              )}
              <span className="text-[10px] font-black uppercase tracking-widest">
                {excelYukleniyor ? 'Hazırlanıyor...' : "Excel'e Aktar"}
              </span>
            </button>
          </div>

          {/* Mobil Menü Butonu */}
          <div className="-mr-2 flex md:hidden">
            <button type="button" className="inline-flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-white">
              <span className="sr-only">Menüyü aç</span>
              <svg className="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>

        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, active, children }) {
  return (
    <Link
      href={href}
      className={`
        px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all duration-200
        ${active
          ? 'bg-[#E62227] text-white shadow-lg shadow-red-900/20'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
        }
      `}
    >
      {children}
    </Link>
  );
}
