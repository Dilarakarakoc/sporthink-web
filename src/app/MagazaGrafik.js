"use client";
import { useState, useRef, useEffect } from 'react';

export default function MagazaGrafik({ veriler }) {
  const [openMag, setOpenMag]       = useState(false);
  const [openTip, setOpenTip]       = useState(false);
  const [secilen, setSecilen]       = useState([]);
  const [seciliTipler, setSeciliTipler] = useState([]);
  const magRef = useRef(null);
  const tipRef = useRef(null);

  useEffect(() => {
    const kapat = (e) => {
      if (magRef.current && !magRef.current.contains(e.target)) setOpenMag(false);
      if (tipRef.current && !tipRef.current.contains(e.target)) setOpenTip(false);
    };
    document.addEventListener('mousedown', kapat);
    return () => document.removeEventListener('mousedown', kapat);
  }, []);

  const toggleMag = (adi) =>
    setSecilen(prev => prev.includes(adi) ? prev.filter(m => m !== adi) : [...prev, adi]);

  const toggleTip = (tip) => {
    setSeciliTipler(prev => prev.includes(tip) ? prev.filter(t => t !== tip) : [...prev, tip]);
    setSecilen([]);
  };

  const tipler = [...new Set(veriler.map(m => m.magaza_tipi).filter(Boolean))];

  const sirali = [...veriler]
    .filter(m => seciliTipler.length === 0 || seciliTipler.includes(m.magaza_tipi))
    .sort((a, b) => parseFloat(b.ort_bulunurluk) - parseFloat(a.ort_bulunurluk));

  const gosterilen = secilen.length > 0 ? sirali.filter(m => secilen.includes(m.magaza_adi)) : sirali;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Başlık + Filtreler */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mağaza Bulunurluk Oranları</p>
          {(seciliTipler.length > 0 || secilen.length > 0) && (
            <p className="text-[9px] font-bold text-slate-400 mt-0.5">
              {[seciliTipler.join(', '), secilen.length > 0 ? `${secilen.length} mağaza` : ''].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Mağaza Tipi Dropdown */}
          <div className="relative" ref={tipRef}>
            <button
              onClick={() => { setOpenTip(o => !o); setOpenMag(false); }}
              className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${
                seciliTipler.length > 0
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <span>Mağaza Tipi {seciliTipler.length > 0 ? `(${seciliTipler.length})` : ''}</span>
              <svg className={`w-3 h-3 transition-transform ${openTip ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {openTip && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mağaza Tipi</span>
                  {seciliTipler.length > 0 && (
                    <button onClick={() => { setSeciliTipler([]); setSecilen([]); }} className="text-[10px] font-black text-slate-400 hover:text-[#E62227] transition-colors">Temizle</button>
                  )}
                </div>
                <div className="py-1">
                  {tipler.map(tip => (
                    <label key={tip} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={seciliTipler.includes(tip)}
                        onChange={() => toggleTip(tip)}
                        className="accent-[#E62227] w-3.5 h-3.5 flex-shrink-0"
                      />
                      <span className="text-xs font-bold text-slate-700">{tip}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Mağaza Dropdown */}
          <div className="relative" ref={magRef}>
            <button
              onClick={() => { setOpenMag(o => !o); setOpenTip(false); }}
              className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${
                secilen.length > 0
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <span>Mağaza {secilen.length > 0 ? `(${secilen.length})` : ''}</span>
              <svg className={`w-3 h-3 transition-transform ${openMag ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {openMag && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mağaza Seç</span>
                  <button onClick={() => setSecilen([])} className="text-[10px] font-black text-slate-400 hover:text-[#E62227] transition-colors">Temizle</button>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {sirali.map((m) => {
                    const renk = parseFloat(m.ort_bulunurluk) >= 75 ? 'text-emerald-500' : parseFloat(m.ort_bulunurluk) >= 50 ? 'text-amber-500' : 'text-[#E62227]';
                    return (
                      <label key={m.magaza_adi} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={secilen.includes(m.magaza_adi)}
                          onChange={() => toggleMag(m.magaza_adi)}
                          className="accent-[#E62227] w-3.5 h-3.5 flex-shrink-0"
                        />
                        <span className="flex flex-col flex-1 min-w-0">
                          {m.magaza_tipi && <span className="text-[8px] font-bold text-slate-400 normal-case">{m.magaza_tipi}</span>}
                          <span className="text-xs font-bold text-slate-700 truncate">{m.magaza_adi}</span>
                        </span>
                        <span className={`text-[10px] font-black flex-shrink-0 ${renk}`}>%{m.ort_bulunurluk}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="px-4 py-3 border-t border-slate-100">
                  <button onClick={() => setOpenMag(false)} className="w-full bg-slate-900 hover:bg-[#E62227] text-white text-[10px] font-black uppercase tracking-widest py-2.5 rounded-xl transition-colors">
                    {secilen.length > 0 ? `${secilen.length} Mağaza Göster` : 'Tümünü Göster'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grafik */}
      <div className="p-6 space-y-2 max-h-[380px] overflow-y-auto">
        {gosterilen.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8">Veri bulunamadı.</p>
        )}
        {gosterilen.map((m, i) => {
          const oran     = parseFloat(m.ort_bulunurluk);
          const barRenk  = oran >= 75 ? 'bg-emerald-500' : oran >= 50 ? 'bg-amber-400' : 'bg-[#E62227]';
          const yazıRenk = oran >= 75 ? 'text-emerald-600' : oran >= 50 ? 'text-amber-500' : 'text-[#E62227]';
          return (
            <div key={i} className="flex items-center gap-3">
              <div className="w-44 shrink-0 overflow-hidden text-right">
                {m.magaza_tipi && <div className="text-[7px] font-bold text-slate-400 normal-case leading-none">{m.magaza_tipi}</div>}
                <div className="text-[10px] font-bold text-slate-600 truncate" title={m.magaza_adi}>{m.magaza_adi}</div>
              </div>
              <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${barRenk}`} style={{ width: `${Math.min(oran, 100)}%` }} />
              </div>
              <span className={`text-[10px] font-black w-10 shrink-0 ${yazıRenk}`}>%{oran}</span>
            </div>
          );
        })}
      </div>

      {/* Lejant */}
      <div className="px-6 py-4 flex items-center gap-4">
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
