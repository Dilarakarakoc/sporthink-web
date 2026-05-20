"use client";
import { useState } from 'react';

const SIRALA = {
  satis:      (a, b) => b.toplam_satis - a.toplam_satis,
  bulunurluk: (a, b) => parseFloat(a.bulunurluk_orani) - parseFloat(b.bulunurluk_orani),
  eksik:      (a, b) => b.eksik_beden - a.eksik_beden,
};

export default function SatisStokKarsilastirma({ veriler = [], kritikOran = 60 }) {
  const [siralama, setSiralama] = useState('satis');

  if (!veriler.length) return null;

  const sirali = [...veriler].sort(SIRALA[siralama]);
  const maxSatis = Math.max(...veriler.map(r => r.toplam_satis));

  const thHeader = (key, label) => (
    <th
      onClick={() => setSiralama(key)}
      className={`px-4 py-3 text-right text-[9px] font-black uppercase tracking-widest cursor-pointer whitespace-nowrap transition-colors ${
        siralama === key ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
      }`}
    >
      {label} {siralama === key ? '↓' : ''}
    </th>
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Çok Satan, Az Stoklu Ürünler</p>
        <p className="text-[9px] text-slate-400 mt-0.5">Bulunurluk &lt;%{kritikOran} olan ürünler — satışa göre sıralı · başlığa tıklayarak sıralama değiştir</p>
      </div>
      <div className="overflow-auto max-h-[480px]">
        <table className="w-full">
          <thead className="sticky top-0 z-10 bg-white border-b border-slate-100">
            <tr>
              <th className="px-4 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">#</th>
              <th className="px-4 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">Ürün</th>
              <th className="px-4 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest hidden md:table-cell">Marka / Grup</th>
              {thHeader('satis', 'Toplam Satış')}
              {thHeader('bulunurluk', 'Bulunurluk')}
              {thHeader('eksik', 'Eksik Beden')}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {sirali.map((r, i) => {
              const oran = parseFloat(r.bulunurluk_orani);
              const renkClass = oran >= 50 ? 'text-amber-500' : oran >= 35 ? 'text-orange-500' : 'text-[#E62227]';
              const satisOran = Math.round((r.toplam_satis / maxSatis) * 100);
              return (
                <tr key={r.stok_kodu} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-[10px] font-bold text-slate-400">{i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{r.stok_kodu}</div>
                    <div className="text-[11px] font-bold text-slate-700 max-w-[220px] truncate" title={r.stok_adi}>{r.stok_adi}</div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <div className="text-[10px] font-black text-slate-600 uppercase">{r.marka_adi}</div>
                    <div className="text-[9px] text-slate-400">{r.urun_grubu}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden hidden sm:block">
                        <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${satisOran}%` }} />
                      </div>
                      <span className="text-[11px] font-black text-slate-700 tabular-nums">
                        {parseInt(r.toplam_satis).toLocaleString('tr-TR')}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`text-[11px] font-black ${renkClass}`}>%{oran}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-[11px] font-bold text-slate-500">{r.eksik_beden}</span>
                    <span className="text-[9px] text-slate-400"> / {r.tanimli_beden}</span>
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
