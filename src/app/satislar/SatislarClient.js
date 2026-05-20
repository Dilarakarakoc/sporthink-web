"use client";

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function SatislarClient({
  satislar, page, toplamSayfa, toplamKayit, sayfaBoyutu,
  filtreSec, seciliFiltreler, ozet, toplamKayitTum,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { fMag, fMrk, fSez, fCin, fAna, fBas, fBit, fStokKodu } = seciliFiltreler;
  const [localStokKodu, setLocalStokKodu] = useState(fStokKodu || '');

  const updateMulti = (key, value, currentList) => {
    const p = new URLSearchParams(searchParams.toString());
    const newList = value === '__TEMIZLE__'
      ? []
      : currentList.includes(value)
        ? currentList.filter(v => v !== value)
        : [...currentList, value];
    if (newList.length === 0) p.delete(key);
    else p.set(key, newList.join(','));
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const updateParam = (key, value) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) p.set(key, value); else p.delete(key);
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const goToPage = (newPage) => {
    const p = new URLSearchParams(searchParams.toString());
    if (newPage <= 1) p.delete('page'); else p.set('page', String(newPage));
    router.push(`?${p.toString()}`);
  };

  const aktifSayisi = [
    fMag?.length > 0, fMrk?.length > 0, fSez?.length > 0,
    fCin?.length > 0, fAna?.length > 0, !!fBas, !!fBit, !!fStokKodu,
  ].filter(Boolean).length;

  const baslangicNo = toplamKayit === 0 ? 0 : (page - 1) * sayfaBoyutu + 1;
  const bitisNo     = Math.min(page * sayfaBoyutu, toplamKayit);

  const btnBase = "px-3 py-2 rounded-xl text-xs font-black bg-white border border-slate-200 text-slate-600 hover:border-[#E62227] hover:text-[#E62227] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm";

  const windowStart = Math.max(1, page - 1);
  const windowEnd   = Math.min(toplamSayfa, page + 1);
  const windowPages = [];
  for (let i = windowStart; i <= windowEnd; i++) windowPages.push(i);

  const Pagination = () => (
    <div className="flex items-center gap-1.5">
      <button onClick={() => goToPage(page - 1)} disabled={page <= 1} className={btnBase}>←</button>
      {windowStart > 1 && (
        <>
          <button onClick={() => goToPage(1)} className={btnBase}>1</button>
          {windowStart > 2 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
        </>
      )}
      {windowPages.map(p => (
        <button key={p} onClick={() => goToPage(p)}
          className={`px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${p === page ? 'bg-slate-900 text-white border border-slate-900' : btnBase}`}>
          {p}
        </button>
      ))}
      {toplamSayfa > windowEnd + 1 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
      {toplamSayfa > windowEnd && <button onClick={() => goToPage(toplamSayfa)} className={btnBase}>{toplamSayfa}</button>}
      <button onClick={() => goToPage(page + 1)} disabled={page >= toplamSayfa} className={btnBase}>→</button>
    </div>
  );

  return (
    <div className="space-y-4">

      {/* FİLTRE PANELİ */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            Filtreler
            {aktifSayisi > 0 && (
              <span className="ml-2 bg-[#E62227] text-white px-1.5 py-0.5 rounded text-[8px]">{aktifSayisi} AKTİF</span>
            )}
          </span>
          {aktifSayisi > 0 && (
            <button onClick={() => router.push('?')} className="text-[9px] font-black text-slate-400 hover:text-[#E62227] uppercase tracking-widest transition-colors">
              Temizle ×
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-4">
          <MultiSelect
            label="MAĞAZA"
            options={filtreSec.magazalar}
            optionTypes={filtreSec.magazaTipleri}
            selectedValues={fMag || []}
            onChange={(val) => updateMulti('magaza', val, fMag || [])}
          />
          <MultiSelect
            label="MARKA"
            options={filtreSec.markalar}
            selectedValues={fMrk || []}
            onChange={(val) => updateMulti('marka', val, fMrk || [])}
          />
          <MultiSelect
            label="SEZON"
            options={filtreSec.sezonlar}
            selectedValues={fSez || []}
            onChange={(val) => updateMulti('sezon', val, fSez || [])}
          />
          <MultiSelect
            label="CİNSİYET"
            options={filtreSec.cinsiyetler}
            selectedValues={fCin || []}
            onChange={(val) => updateMulti('cinsiyet', val, fCin || [])}
          />
          <MultiSelect
            label="ANAGRUP"
            options={filtreSec.anagruplar}
            selectedValues={fAna || []}
            onChange={(val) => updateMulti('anagrup', val, fAna || [])}
          />
          <div>
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">STOK KODU</label>
            <input
              type="text"
              value={localStokKodu}
              onChange={e => setLocalStokKodu(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') updateParam('stok_kodu', localStokKodu.trim()); }}
              onBlur={() => updateParam('stok_kodu', localStokKodu.trim())}
              placeholder="Ara..."
              className={`w-full bg-slate-50 border rounded-xl px-3 py-2.5 text-xs font-bold outline-none transition-all ${fStokKodu ? 'border-[#E62227] bg-rose-50' : 'border-slate-200 focus:border-[#E62227]'}`}
            />
          </div>
          <div>
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">BAŞLANGIÇ</label>
            <input
              type="date"
              value={fBas || ''}
              onChange={e => updateParam('baslangic', e.target.value)}
              className={`w-full bg-slate-50 border rounded-xl px-3 py-2.5 text-xs font-bold outline-none transition-all ${fBas ? 'border-[#E62227] bg-rose-50' : 'border-slate-200 focus:border-[#E62227]'}`}
            />
          </div>
          <div>
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">BİTİŞ</label>
            <input
              type="date"
              value={fBit || ''}
              onChange={e => updateParam('bitis', e.target.value)}
              className={`w-full bg-slate-50 border rounded-xl px-3 py-2.5 text-xs font-bold outline-none transition-all ${fBit ? 'border-[#E62227] bg-rose-50' : 'border-slate-200 focus:border-[#E62227]'}`}
            />
          </div>
        </div>
      </div>

      {/* ÖZET + SAYFALAMA */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-wrap gap-3">
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Toplam Kayıt</span>
            <span className="text-xl font-black text-slate-800">{toplamKayitTum.toLocaleString('tr-TR')}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Mağaza Sayısı</span>
            <span className="text-xl font-black text-slate-800">{parseInt(ozet?.magaza_sayisi || 0)}</span>
          </div>
          {ozet?.son_tarih && (
            <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">Son Kayıt</span>
              <span className="text-xl font-black text-slate-800">{new Date(ozet.son_tarih).toLocaleDateString('tr-TR')}</span>
            </div>
          )}
          {toplamKayit !== toplamKayitTum && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl px-5 py-3 shadow-sm">
              <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest block mb-0.5">Filtre Sonucu</span>
              <span className="text-xl font-black text-[#E62227]">{toplamKayit.toLocaleString('tr-TR')}</span>
            </div>
          )}
        </div>
        <Pagination />
      </div>

      {/* TABLO */}
      {satislar.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center shadow-sm">
          <p className="text-slate-400 font-bold text-sm">Filtreye uygun kayıt bulunamadı.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-[8px] uppercase tracking-widest">
                  <th className="px-3 py-3 font-black">Tarih</th>
                  <th className="px-3 py-3 font-black">Mağaza</th>
                  <th className="px-3 py-3 font-black">Marka</th>
                  <th className="px-3 py-3 font-black">Stok Kodu</th>
                  <th className="px-3 py-3 font-black">Stok Adı</th>
                  <th className="px-3 py-3 font-black text-center">Beden</th>
                  <th className="px-3 py-3 font-black">Barkod</th>
                  <th className="px-3 py-3 font-black text-center">Adet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {satislar.map((s, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2.5 text-[10px] font-bold text-slate-500 whitespace-nowrap">
                      {new Date(s.satis_tarihi).toLocaleDateString('tr-TR')}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        {s.magaza_tipi && <span className="text-[8px] font-bold text-slate-400 normal-case">{s.magaza_tipi}</span>}
                        <span className="text-[10px] font-black text-slate-700 uppercase">{s.magaza_adi}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[10px] font-bold text-slate-600 uppercase whitespace-nowrap">{s.marka_adi || '-'}</td>
                    <td className="px-3 py-2.5 text-[10px] font-black text-[#E62227] uppercase">{s.stok_kodu}</td>
                    <td className="px-3 py-2.5 text-[10px] font-bold text-slate-700 uppercase max-w-[200px] truncate">{s.stok_adi}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="text-[9px] font-black bg-slate-100 px-2 py-0.5 rounded">{s.beden}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[10px] font-mono text-slate-500 whitespace-nowrap">{s.barkod}</td>
                    <td className="px-3 py-2.5 text-center text-sm font-black text-slate-800">{s.adet}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {satislar.length > 0 && (
        <div className="flex justify-end">
          <Pagination />
        </div>
      )}
    </div>
  );
}

function MultiSelect({ label, options, selectedValues, onChange, optionTypes = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const displayValue = selectedValues.length === 0
    ? 'TÜMÜ'
    : selectedValues.length === 1
      ? selectedValues[0]
      : `${selectedValues.length} Seçili`;

  return (
    <div className="flex flex-col gap-2 relative">
      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-slate-50 border rounded-xl px-3 py-2.5 text-[11px] font-bold text-left flex justify-between items-center transition-all text-slate-700 uppercase ${selectedValues.length > 0 ? 'border-[#E62227] bg-rose-50' : 'border-slate-200'}`}
      >
        <span className="truncate">{displayValue}</span>
        <svg className={`w-3 h-3 transition-transform shrink-0 ml-1 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-20 max-h-60 overflow-y-auto p-2">
            <button
              onClick={() => { onChange('__TEMIZLE__'); setIsOpen(false); }}
              className="w-full text-left px-3 py-2 text-[10px] font-black text-[#E62227] hover:bg-rose-50 rounded-lg uppercase"
            >
              Tümünü Temizle
            </button>
            <div className="h-px bg-slate-100 my-1" />
            {options.map(opt => {
              const selected = selectedValues.includes(opt);
              return (
                <div
                  key={opt}
                  onClick={() => onChange(opt)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${selected ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-600'}`}
                >
                  <div className={`w-3 h-3 rounded border flex items-center justify-center shrink-0 ${selected ? 'bg-[#E62227] border-[#E62227]' : 'border-slate-300'}`}>
                    {selected && <svg className="w-2 h-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>}
                  </div>
                  <span className="flex flex-col gap-0.5">
                    {optionTypes?.[opt] && <span className="text-[8px] font-bold normal-case tracking-normal opacity-60">{optionTypes[opt]}</span>}
                    <span className="text-[10px] font-bold uppercase">{opt}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
