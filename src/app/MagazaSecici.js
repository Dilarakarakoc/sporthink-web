"use client";
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MagazaSecici({ magazalar, seciliMagazalar, toplamMagaza }) {
  const [open, setOpen]       = useState(false);
  const [secilen, setSecilen] = useState(seciliMagazalar);
  const router = useRouter();
  const ref    = useRef(null);

  useEffect(() => { setSecilen(seciliMagazalar); }, [seciliMagazalar]);

  useEffect(() => {
    const kapat = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', kapat);
    return () => document.removeEventListener('mousedown', kapat);
  }, []);

  const toggle = (adi) =>
    setSecilen(prev => prev.includes(adi) ? prev.filter(m => m !== adi) : [...prev, adi]);

  const uygula = () => {
    if (secilen.length === 0) router.push('/');
    else router.push(`/?magaza=${secilen.map(encodeURIComponent).join(',')}`);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow w-full text-left group"
      >
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-3">Mağaza Sayısı</span>
        <div className="flex items-end justify-between">
          <span className="text-2xl font-black text-slate-800">
            {seciliMagazalar.length > 0 ? (
              <>{seciliMagazalar.length} <span className="text-sm font-bold text-slate-400">seçili</span></>
            ) : toplamMagaza}
          </span>
          <svg className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Mağaza Seç</span>
            <button onClick={() => setSecilen([])} className="text-[10px] font-black text-slate-400 hover:text-[#E62227] transition-colors">
              Temizle
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {magazalar.map((m, i) => {
              const oran = parseFloat(m.ort_bulunurluk);
              const renk = oran >= 75 ? 'text-emerald-500' : oran >= 50 ? 'text-amber-500' : 'text-[#E62227]';
              return (
                <label key={i} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={secilen.includes(m.magaza_adi)}
                    onChange={() => toggle(m.magaza_adi)}
                    className="accent-[#E62227] w-3.5 h-3.5 flex-shrink-0"
                  />
                  <span className="text-xs font-bold text-slate-700 flex-1 truncate">{m.magaza_adi}</span>
                  <span className={`text-[10px] font-black flex-shrink-0 ${renk}`}>%{m.ort_bulunurluk}</span>
                </label>
              );
            })}
          </div>
          <div className="px-4 py-3 border-t border-slate-100">
            <button
              onClick={uygula}
              className="w-full bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest py-2.5 rounded-xl hover:bg-[#E62227] transition-colors"
            >
              {secilen.length > 0 ? `${secilen.length} Mağaza Göster` : 'Tümünü Göster'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
