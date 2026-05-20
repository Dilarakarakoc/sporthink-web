export default function MagazaTipiOzet({ veriler = [] }) {
  if (!veriler.length) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mağaza Tipi Bazında Ortalama Bulunurluk</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-6 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Mağaza Tipi</th>
              <th className="px-6 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Mağaza Sayısı</th>
              <th className="px-6 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Ort. Bulunurluk</th>
              <th className="px-6 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Kritik Ürün</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {veriler.map((row, i) => {
              const oran = parseFloat(row.ort_bulunurluk);
              const renkClass = oran >= 75 ? 'text-emerald-600' : oran >= 50 ? 'text-amber-500' : 'text-[#E62227]';
              const barRenk = oran >= 75 ? 'bg-emerald-500' : oran >= 50 ? 'bg-amber-400' : 'bg-[#E62227]';
              return (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-3.5">
                    <span className="text-xs font-black text-slate-700 uppercase tracking-wide">{row.magaza_tipi}</span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className="text-xs font-bold text-slate-600">{row.magaza_sayisi}</span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <div className="w-20 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-full rounded-full ${barRenk}`} style={{ width: `${Math.min(oran, 100)}%` }} />
                      </div>
                      <span className={`text-xs font-black w-12 text-right ${renkClass}`}>%{row.ort_bulunurluk}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <span className="text-xs font-bold text-[#E62227]">{parseInt(row.kritik_urun).toLocaleString('tr-TR')}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
