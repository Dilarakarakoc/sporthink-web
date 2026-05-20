"use client";

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function ClientTable({ veriler, kritikOran, page = 1, totalPages = 1, toplamSatir = 0 }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const goToPage = (newPage) => {
    const p = new URLSearchParams(searchParams.toString());
    if (newPage <= 1) p.delete('page');
    else p.set('page', String(newPage));
    router.push(`?${p.toString()}`);
  };
  const [seciliBeden, setSeciliBeden] = useState(null);

  const analitikMod = searchParams.get('mod') || null;

  const toggleMod = (key) => {
    const p = new URLSearchParams(searchParams.toString());
    if (analitikMod === key) p.delete('mod');
    else p.set('mod', key);
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  useEffect(() => {
    document.body.style.overflow = seciliBeden ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [seciliBeden]);

  const hesaplaKritik = (urun) => {
    const oran    = parseFloat(urun.magaza_bulunurluk_orani);
    const mevcut  = parseInt(urun.magaza_mevcut_sayisi);
    if (analitikMod === 'beden') return mevcut <= 2;
    return oran <= kritikOran;
  };

  if (!veriler || veriler.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center shadow-sm">
        <p className="text-slate-400 font-medium">Filtreye uygun sonuç bulunamadı.</p>
      </div>
    );
  }

  const kritikSayisi = veriler.filter(hesaplaKritik).length;

  return (
    <>
      <div className="flex items-center gap-4 mb-4 px-1 flex-wrap">
        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Toplam</span>
          <span className="text-xl font-black text-slate-800">{toplamSatir.toLocaleString('tr-TR')}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Bu Sayfa</span>
          <span className="text-xl font-black text-slate-800">{veriler.length.toLocaleString('tr-TR')}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Kritik</span>
          <span className="text-xl font-black text-[#E62227]">{kritikSayisi.toLocaleString('tr-TR')}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Normal</span>
          <span className="text-xl font-black text-emerald-600">{(veriler.length - kritikSayisi).toLocaleString('tr-TR')}</span>
        </div>

        <div className="flex items-center gap-2">
          {[{ key: 'beden', label: '1-2 Beden' }, { key: 'oran', label: 'Bulunurluk %' }].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => toggleMod(key)}
              className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border shadow-sm ${
                analitikMod === key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          {(() => {
            const windowStart = Math.max(1, page - 1);
            const windowEnd   = Math.min(totalPages, page + 1);
            const windowPages = [];
            for (let i = windowStart; i <= windowEnd; i++) windowPages.push(i);
            const btnBase = "px-3 py-2 rounded-xl text-xs font-black bg-white border border-slate-200 text-slate-600 hover:border-[#E62227] hover:text-[#E62227] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm";
            return (
              <>
                <button onClick={() => goToPage(page - 1)} disabled={page <= 1} className={btnBase}>←</button>
                {windowPages.map(p => (
                  <button key={p} onClick={() => goToPage(p)}
                    className={`px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${p === page ? 'bg-slate-900 text-white' : btnBase}`}>
                    {p}
                  </button>
                ))}
                {totalPages > windowEnd + 1 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                {totalPages > windowEnd && (
                  <button onClick={() => goToPage(totalPages)} className={btnBase}>{totalPages}</button>
                )}
                <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages} className={btnBase}>→</button>
              </>
            );
          })()}
        </div>
      </div>
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden text-left">
        <div className="w-full overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-[8px] xl:text-[9px] uppercase tracking-widest leading-tight">
                <th className="px-1.5 py-3 font-black border-r border-slate-700/50 whitespace-nowrap w-[90px]">Stok Kodu</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[150px]">Mağaza & Stok Adı</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[70px]">Marka</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[50px]">Sezon</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[60px]">Renk</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[65px]">Cinsiyet</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[75px]">Ana Grup</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[90px]">Ürün Grubu</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[75px]">Ürün Tipi</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[100px]">Spor Kategorisi</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[90px]">Mevsim</th>
                <th className="px-1.5 py-3 font-black text-center whitespace-nowrap w-[55px]">Tanımlı</th>
                <th className="px-1.5 py-3 font-black text-center whitespace-nowrap w-[55px]">Mevcut</th>
                <th className="px-1.5 py-3 font-black whitespace-nowrap w-[140px]">Beden Detayı</th>
                <th className="px-1.5 py-3 font-black text-center whitespace-nowrap w-[75px]">Bulunurluk</th>
                <th className="px-1.5 py-3 font-black text-center whitespace-nowrap w-[65px]">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {veriler.map((urun, index) => {
                const oran = parseFloat(urun.magaza_bulunurluk_orani);
                const isKritik = hesaplaKritik(urun);
                const indirimPct = (() => {
                  const n = parseFloat(urun.indirim_orani);
                  if (!n || n === 0) return null;
                  return n < 1 ? Math.round(n * 100) : Math.round(n);
                })();

                return (
                  <tr key={index} className="hover:bg-slate-50 transition-colors group">

                    {/* ÜRÜN KODU */}
                    <td className="px-1.5 py-3 align-middle border-r border-slate-100 bg-slate-50/50 group-hover:bg-white transition-colors">
                      <span className="text-[10px] xl:text-[11px] font-black text-[#E62227] uppercase tracking-tighter whitespace-nowrap">
                        {urun.stok_kodu}
                      </span>
                    </td>

                    {/* MAĞAZA & STOK ADI */}
                    <td className="px-1.5 py-3 align-middle">
                      <div className="flex flex-col gap-1 w-full max-w-[150px]">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="flex flex-col items-start gap-0.5">
                            {urun.magaza_tipi && <span className="text-[7px] font-bold text-slate-400 normal-case tracking-normal leading-none">{urun.magaza_tipi}</span>}
                            <span className="bg-slate-100 text-slate-500 text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded whitespace-nowrap">{urun.magaza_adi}</span>
                          </span>
                          {indirimPct && (
                            <span className="bg-rose-100 text-[#E62227] text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-rose-200 whitespace-nowrap">
                              %{indirimPct}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] xl:text-xs font-black text-slate-800 uppercase leading-snug break-words" title={urun.stok_adi}>
                          {urun.stok_adi}
                        </p>
                      </div>
                    </td>

                    {/* ÖZELLİK SÜTUNLARI */}
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.marka_adi      || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.sezon          || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.renk           || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.cinsiyet       || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.anagrup        || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.urun_grubu     || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.urun_tipi      || '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.spor_kategorisi|| '-'}</td>
                    <td className="px-1.5 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle">{urun.mevsim         || '-'}</td>

                    {/* TANIMLI / MEVCUT */}
                    <td className="px-1.5 py-3 text-center align-middle">
                      <span className="text-[10px] xl:text-xs font-black text-slate-400">{urun.tanimli_beden_sayisi}</span>
                    </td>
                    <td className="px-1.5 py-3 text-center align-middle">
                      <span className="text-sm xl:text-base font-black text-[#E62227]">{urun.magaza_mevcut_sayisi}</span>
                    </td>

                    {/* BEDEN DETAYI */}
                    <td className="px-1.5 py-3 align-middle">
                      <div className="flex flex-wrap gap-1">
                        {urun.mevcut_detay && urun.mevcut_detay.split('|').map((b, i) => {
                          const [beden, adet] = b.split(':').map(s => s.trim());
                          return (
                            <button
                              key={i}
                              onClick={(e) => { e.stopPropagation(); setSeciliBeden({ beden, adet, urun }); }}
                              className="flex items-center bg-slate-50 border border-slate-200 rounded text-[9px] font-bold overflow-hidden hover:border-[#E62227] hover:shadow-md transition-all active:scale-95"
                            >
                              <span className="px-1 py-0.5 text-slate-600">{beden}</span>
                              <span className="px-1 py-0.5 bg-white text-[#E62227] border-l border-slate-200">{adet}</span>
                            </button>
                          );
                        })}
                      </div>
                    </td>

                    {/* BULUNURLUK */}
                    <td className="px-1.5 py-3 text-center align-middle">
                      <span className={`text-[10px] xl:text-xs font-black ${isKritik ? 'text-slate-900' : 'text-emerald-600'}`}>
                        %{oran}
                      </span>
                    </td>

                    {/* DURUM */}
                    <td className="px-1.5 py-3 text-center align-middle whitespace-nowrap">
                      {isKritik ? (
                        <span className="inline-flex items-center justify-center bg-[#E62227] text-white text-[7px] xl:text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded shadow-sm whitespace-nowrap">
                          Kritik
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center bg-emerald-100 text-emerald-700 text-[7px] xl:text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded whitespace-nowrap">
                          Normal
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* BEDEN DETAY MODALİ */}
      {seciliBeden && (
        <div className="fixed inset-x-0 bottom-0 top-16 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4" onClick={() => setSeciliBeden(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-full" onClick={e => e.stopPropagation()}>
            <div className="bg-[#E62227] px-5 py-4 flex justify-between items-center shrink-0">
              <div className="text-left">
                <h2 className="text-sm font-black tracking-tighter text-white uppercase leading-none">Beden Stok Özeti</h2>
                <p className="text-rose-200 text-[10px] font-bold tracking-widest mt-1 uppercase">{seciliBeden.urun.magaza_adi}</p>
              </div>
              <button onClick={() => setSeciliBeden(null)} className="text-rose-200 hover:text-white transition-colors p-1">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="px-5 py-4 bg-slate-50 border-b border-slate-100">
              <div className="flex items-center justify-center gap-8">
                <div className="text-center">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Seçili Beden</p>
                  <div className="text-3xl font-black text-slate-800 bg-white border border-slate-200 px-5 py-1.5 rounded-xl shadow-sm">{seciliBeden.beden}</div>
                </div>
                <div className="w-px h-14 bg-slate-200" />
                <div className="text-center">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Mevcut Stok</p>
                  <div className="text-3xl font-black text-[#E62227] flex items-end justify-center gap-1.5">
                    {seciliBeden.adet} <span className="text-xs font-bold text-slate-400 mb-1 uppercase">Adet</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 grid grid-cols-2 gap-3 bg-white text-left overflow-y-auto">
              <DetailItem label="Ürün Kodu"       value={seciliBeden.urun.stok_kodu} />
              <DetailItem label="Ürün Adı"        value={seciliBeden.urun.stok_adi} isLong />
              <DetailItem label="Marka"           value={seciliBeden.urun.marka_adi} />
              <DetailItem label="Ana Grup"        value={seciliBeden.urun.anagrup} />
              <DetailItem label="Ürün Grubu"      value={seciliBeden.urun.urun_grubu} />
              <DetailItem label="Ürün Tipi"       value={seciliBeden.urun.urun_tipi} />
              <DetailItem label="Spor Kategorisi" value={seciliBeden.urun.spor_kategorisi} />
              <DetailItem label="Sezon"           value={seciliBeden.urun.sezon} />
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
              <button onClick={() => setSeciliBeden(null)} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-800 transition-colors">
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DetailItem({ label, value, isLong = false }) {
  const display = value ?? 'Veri Yok';
  return (
    <div className={`flex flex-col gap-1.5 ${isLong ? 'col-span-2' : ''}`}>
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</span>
      <div className={`bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold break-words ${display === 'Veri Yok' ? 'text-slate-300 italic' : 'text-slate-700'}`}>
        {display}
      </div>
    </div>
  );
}
