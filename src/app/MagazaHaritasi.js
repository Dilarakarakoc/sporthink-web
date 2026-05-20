"use client";
import { useState } from 'react';

export default function MagazaHaritasi({ veriler = [] }) {
  const [siralamaKriteri, setSiralamaKriteri] = useState('magaza_adi');

  if (!veriler.length) return null;

  const urunGruplari = [...new Set(veriler.map(r => r.urun_grubu))].sort();
  const tumMagazalar = [...new Set(veriler.map(r => r.magaza_adi))].sort();

  const lookup = new Map(veriler.map(r => [`${r.magaza_adi}::${r.urun_grubu}`, parseFloat(r.ort_bulunurluk)]));

  const magazalar = [...tumMagazalar].sort((a, b) => {
    if (siralamaKriteri === 'magaza_adi') return a.localeCompare(b, 'tr');
    const va = lookup.get(`${a}::${siralamaKriteri}`) ?? -1;
    const vb = lookup.get(`${b}::${siralamaKriteri}`) ?? -1;
    return vb - va;
  });

  const hucreStil = (oran) => {
    if (oran === undefined || isNaN(oran)) return 'bg-slate-100 text-slate-300';
    if (oran >= 75) return 'bg-emerald-500 text-white';
    if (oran >= 60) return 'bg-emerald-200 text-emerald-800';
    if (oran >= 50) return 'bg-amber-300 text-amber-900';
    if (oran >= 35) return 'bg-orange-300 text-orange-900';
    return 'bg-[#E62227] text-white';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mağaza × Ürün Grubu Matrisi</p>
        <p className="text-[9px] text-slate-400 mt-0.5">Sütun başlığına tıklayarak mağazaları o kategoriye göre sırala</p>
      </div>

      <div className="overflow-auto max-h-[520px]">
        <table className="border-collapse w-full">
          <thead className="sticky top-0 z-10">
            <tr>
              <th
                onClick={() => setSiralamaKriteri('magaza_adi')}
                className={`sticky left-0 z-20 px-4 py-3 text-left text-[9px] font-black uppercase tracking-widest border-b border-r border-slate-100 cursor-pointer whitespace-nowrap min-w-[180px] transition-colors ${
                  siralamaKriteri === 'magaza_adi' ? 'bg-slate-900 text-white' : 'bg-white text-slate-400 hover:bg-slate-50'
                }`}
              >
                Mağaza {siralamaKriteri === 'magaza_adi' ? '↑' : ''}
              </th>
              {urunGruplari.map(ug => (
                <th
                  key={ug}
                  onClick={() => setSiralamaKriteri(siralamaKriteri === ug ? 'magaza_adi' : ug)}
                  className={`px-2 py-3 text-[9px] font-black uppercase tracking-widest border-b border-slate-100 cursor-pointer whitespace-nowrap min-w-[80px] text-center transition-colors ${
                    siralamaKriteri === ug ? 'bg-slate-900 text-white' : 'bg-white text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {ug} {siralamaKriteri === ug ? '↓' : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {magazalar.map(mag => (
              <tr key={mag} className="hover:bg-slate-50/40 transition-colors">
                <td className="sticky left-0 bg-white px-4 py-1.5 font-bold text-slate-700 border-r border-slate-100 whitespace-nowrap text-[10px] z-10">
                  {mag}
                </td>
                {urunGruplari.map(ug => {
                  const oran = lookup.get(`${mag}::${ug}`);
                  return (
                    <td key={ug} className="p-1 text-center">
                      <div className={`rounded-lg py-2 px-1 font-black text-[9px] ${hucreStil(oran)}`}>
                        {oran !== undefined && !isNaN(oran) ? `%${oran}` : '—'}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-3 border-t border-slate-100 flex items-center gap-4 flex-wrap">
        {[
          { cls: 'bg-emerald-500', label: '≥%75' },
          { cls: 'bg-emerald-200 border border-emerald-300', label: '%60–75' },
          { cls: 'bg-amber-300', label: '%50–60' },
          { cls: 'bg-orange-300', label: '%35–50' },
          { cls: 'bg-[#E62227]', label: '<%35' },
          { cls: 'bg-slate-100 border border-slate-200', label: 'Veri yok' },
        ].map(({ cls, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded ${cls}`} />
            <span className="text-[9px] font-bold text-slate-400">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
