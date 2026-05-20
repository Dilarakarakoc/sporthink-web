"use client";

import { useState, useRef, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function BulunurlukGrafik({ veriler = [], sezonlar = [], seciliSezonlar = [], magazaTipleri = [], seciliMagazaTipleri = [], sezonlarPerTip = {} }) {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [openSezon, setOpenSezon] = useState(false);
  const [openTip,   setOpenTip]   = useState(false);
  const [secilenSezon, setSecilenSezon] = useState(seciliSezonlar);
  const [secilenTip,   setSecilenTip]   = useState(seciliMagazaTipleri);

  const sezonRef = useRef(null);
  const tipRef   = useRef(null);

  useEffect(() => { setSecilenSezon(seciliSezonlar); }, [seciliSezonlar]);
  useEffect(() => { setSecilenTip(seciliMagazaTipleri); }, [seciliMagazaTipleri]);

  const gosterilecekSezonlar = secilenTip.length === 0
    ? sezonlar
    : [...new Set(secilenTip.flatMap(tip => sezonlarPerTip[tip] || []))]
        .sort((a, b) => b.localeCompare(a));

  useEffect(() => {
    const kapat = (e) => {
      if (sezonRef.current && !sezonRef.current.contains(e.target)) setOpenSezon(false);
      if (tipRef.current  && !tipRef.current.contains(e.target))   setOpenTip(false);
    };
    document.addEventListener('mousedown', kapat);
    return () => document.removeEventListener('mousedown', kapat);
  }, []);

  const tipToggle = (tip) => {
    const yeniTipler = secilenTip.includes(tip) ? secilenTip.filter(t => t !== tip) : [...secilenTip, tip];
    setSecilenTip(yeniTipler);
    const gecerliSezonlar = yeniTipler.length === 0
      ? sezonlar
      : [...new Set(yeniTipler.flatMap(t => sezonlarPerTip[t] || []))];
    setSecilenSezon(prev => prev.filter(s => gecerliSezonlar.includes(s)));
  };

  const uygulaSezon = () => {
    const p = new URLSearchParams(searchParams.toString());
    if (secilenSezon.length > 0) p.set('grafik_sezon', secilenSezon.join(','));
    else p.delete('grafik_sezon');
    router.push(`?${p.toString()}`);
    setOpenSezon(false);
  };

  const uygulaT = () => {
    const p = new URLSearchParams(searchParams.toString());
    if (secilenTip.length > 0) p.set('grafik_tip', secilenTip.join(','));
    else p.delete('grafik_tip');
    router.push(`?${p.toString()}`);
    setOpenTip(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Başlık + Filtreler */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Ürün Grubu Bazında Şirket Geneli Bulunurluk</p>
          {(seciliSezonlar.length > 0 || seciliMagazaTipleri.length > 0) && (
            <p className="text-[9px] font-bold text-slate-400">
              {[seciliSezonlar.join(', '), seciliMagazaTipleri.join(', ')].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Mağaza Tipi Dropdown */}
          {magazaTipleri.length > 0 && (
            <div className="relative" ref={tipRef}>
              <button
                onClick={() => { setOpenTip(o => !o); setOpenSezon(false); }}
                className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${
                  secilenTip.length > 0
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <span>Mağaza Tipi {secilenTip.length > 0 ? `(${secilenTip.length})` : ''}</span>
                <svg className={`w-3 h-3 transition-transform ${openTip ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openTip && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mağaza Tipi</span>
                    <button onClick={() => setSecilenTip([])} className="text-[10px] font-black text-slate-400 hover:text-[#E62227] transition-colors">Temizle</button>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    {magazaTipleri.map(tip => (
                      <label key={tip} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={secilenTip.includes(tip)}
                          onChange={() => tipToggle(tip)}
                          className="accent-[#E62227] w-3.5 h-3.5 flex-shrink-0"
                        />
                        <span className="text-xs font-bold text-slate-700">{tip}</span>
                      </label>
                    ))}
                  </div>
                  <div className="px-4 py-3 border-t border-slate-100">
                    <button onClick={uygulaT} className="w-full bg-slate-900 hover:bg-[#E62227] text-white text-[10px] font-black uppercase tracking-widest py-2.5 rounded-xl transition-colors">
                      {secilenTip.length > 0 ? `${secilenTip.length} Tip Uygula` : 'Tümünü Göster'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sezon Dropdown */}
          <div className="relative" ref={sezonRef}>
            <button
              onClick={() => { setOpenSezon(o => !o); setOpenTip(false); }}
              className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${
                seciliSezonlar.length > 0
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <span>Sezon {seciliSezonlar.length > 0 ? `(${seciliSezonlar.length})` : ''}</span>
              <svg className={`w-3 h-3 transition-transform ${openSezon ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {openSezon && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sezon Seç</span>
                  <button onClick={() => setSecilenSezon([])} className="text-[10px] font-black text-slate-400 hover:text-[#E62227] transition-colors">Temizle</button>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {gosterilecekSezonlar.map(s => (
                    <label key={s} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={secilenSezon.includes(s)}
                        onChange={() => setSecilenSezon(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])}
                        className="accent-[#E62227] w-3.5 h-3.5 flex-shrink-0"
                      />
                      <span className="text-xs font-bold text-slate-700">{s}</span>
                    </label>
                  ))}
                </div>
                <div className="px-4 py-3 border-t border-slate-100">
                  <button onClick={uygulaSezon} className="w-full bg-slate-900 hover:bg-[#E62227] text-white text-[10px] font-black uppercase tracking-widest py-2.5 rounded-xl transition-colors">
                    {secilenSezon.length > 0 ? `${secilenSezon.length} Sezon Uygula` : 'Tümünü Göster'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grafik */}
      <div className="p-6 space-y-2 max-h-[380px] overflow-y-auto">
        {veriler.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8">Veri bulunamadı.</p>
        )}
        {veriler.map((g, i) => {
          const oran     = parseFloat(g.ort_bulunurluk);
          const barRenk  = oran >= 75 ? 'bg-emerald-500' : oran >= 50 ? 'bg-amber-400' : 'bg-[#E62227]';
          const yazıRenk = oran >= 75 ? 'text-emerald-600' : oran >= 50 ? 'text-amber-500' : 'text-[#E62227]';
          return (
            <div key={i} className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-slate-600 w-36 shrink-0 truncate text-right" title={g.urun_grubu}>
                {g.urun_grubu}
              </span>
              <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barRenk}`}
                  style={{ width: `${Math.min(oran, 100)}%` }}
                />
              </div>
              <div className="w-20 shrink-0 flex items-center justify-between">
                <span className={`text-[10px] font-black ${yazıRenk}`}>%{oran}</span>
                <span className="text-[9px] text-slate-400 font-medium">{parseInt(g.urun_sayisi)} ürün</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lejant */}
      <div className="px-6 pb-4 flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span className="text-[9px] font-bold text-slate-400">≥%75 İyi</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-amber-400" />
          <span className="text-[9px] font-bold text-slate-400">%50–75 Orta</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#E62227]" />
          <span className="text-[9px] font-bold text-slate-400">&lt;%50 Kritik</span>
        </div>
      </div>
    </div>
  );
}
