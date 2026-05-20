"use client";
import { useState, useEffect, useRef, useMemo } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';

const BAZINDA = [
  { value: 'urun_grubu', label: 'Ürün Grubu' },
  { value: 'urun',       label: 'Ürün' },
  { value: 'magaza',     label: 'Mağaza' },
];

const STOK_TIPI = [
  { value: 'sirket', label: 'Şirket Geneli' },
  { value: 'depo',   label: 'Sadece Depo/Merkez' },
];

const DURUM_ORDER = { risk: 0, normal: 1, fazla: 2, satis_yok: 3 };

const DURUM = {
  risk:      { label: '🔴 Risk',       cls: 'text-[#E62227]' },
  fazla:     { label: '🟡 Fazla Stok', cls: 'text-amber-500' },
  normal:    { label: '🟢 Normal',     cls: 'text-emerald-600' },
  satis_yok: { label: '⚪ Satış Yok',  cls: 'text-slate-400' },
};

const fmt = v => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v);

function ScatterTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const stokGun = d.satis > 0 ? Math.round(d.stok / (d.satis / 14)) : null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-3 space-y-1">
      <p className="text-[10px] font-black text-slate-800 uppercase tracking-wide">{d.isim}</p>
      <p className="text-[11px] font-bold text-indigo-600">Satış: {d.satis.toLocaleString('tr-TR')} adet</p>
      <p className="text-[11px] font-bold text-emerald-600">Stok: {d.stok.toLocaleString('tr-TR')} adet</p>
      <p className="text-[11px] font-bold text-slate-500">Stok Süresi: {stokGun != null ? `${stokGun.toLocaleString('tr-TR')} gün` : '—'}</p>
    </div>
  );
}

function makeCustomDot() {
  function renk({ satis, stok }) {
    if (satis === 0) return '#94a3b8';
    const stokGun = stok / (satis / 14);
    if (stokGun < 30)   return '#E62227';
    if (stokGun <= 180) return '#6366f1';
    return '#F59E0B';
  }
  return function CustomDot({ cx, cy, payload }) {
    if (cx == null || cy == null) return null;
    const fill = renk(payload);
    const label = payload.isim?.length > 14 ? payload.isim.slice(0, 13) + '…' : payload.isim;
    return (
      <g>
        <circle cx={cx} cy={cy} r={14} fill={fill} fillOpacity={0.85} stroke="white" strokeWidth={2} />
        <text x={cx} y={cy - 20} textAnchor="middle" fontSize={8} fontWeight="700" fill={fill} style={{ userSelect: 'none' }}>
          {label}
        </text>
      </g>
    );
  };
}

function UrunTablosu({ data, yukleniyor }) {
  const [arama, setArama] = useState('');
  const [ters,  setTers]  = useState(false);

  const rows = useMemo(() => {
    return data
      .map(r => {
        if (r.satis === 0) return { ...r, stokGun: null, durum: 'satis_yok' };
        const gunlukSatis = r.satis / 14;
        const stokGun = Math.round(r.stok / gunlukSatis);
        const durum = stokGun < 30 ? 'risk' : stokGun <= 180 ? 'normal' : 'fazla';
        return { ...r, stokGun, durum };
      })
      .filter(r => !arama || r.isim.toLowerCase().includes(arama.toLowerCase()))
      .sort((a, b) => {
        const d = DURUM_ORDER[a.durum] - DURUM_ORDER[b.durum];
        if (d !== 0) return ters ? -d : d;
        if (a.stokGun == null) return 1;
        if (b.stokGun == null) return -1;
        return a.stokGun - b.stokGun;
      });
  }, [data, arama, ters]);

  if (yukleniyor) {
    return (
      <div className="h-64 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-slate-200 border-t-indigo-500 rounded-full animate-spin" />
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yükleniyor</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="px-6 py-3 border-b border-slate-100">
        <input
          type="text"
          placeholder="Ürün adında ara…"
          value={arama}
          onChange={e => setArama(e.target.value)}
          className="w-full max-w-xs bg-slate-100 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-200 transition"
        />
      </div>

      <div className="overflow-auto max-h-[480px]">
        <table className="w-full">
          <thead className="sticky top-0 z-10 bg-white border-b border-slate-100">
            <tr>
              <th className="px-4 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">#</th>
              <th className="px-4 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">Ürün Adı</th>
              <th className="px-4 py-3 text-left text-[9px] font-black text-slate-400 uppercase tracking-widest hidden md:table-cell">Ürün Grubu</th>
              <th className="px-4 py-3 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Satış</th>
              <th className="px-4 py-3 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Stok</th>
              <th className="px-4 py-3 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Stok / Gün</th>
              <th
                onClick={() => setTers(t => !t)}
                className="px-4 py-3 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest cursor-pointer hover:text-slate-600 transition-colors whitespace-nowrap select-none"
              >
                Durum {ters ? '↑' : '↓'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-400">
                  {arama ? 'Arama sonucu bulunamadı.' : 'Veri bulunamadı.'}
                </td>
              </tr>
            ) : rows.map((r, i) => (
              <tr key={r.isim + i} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 text-[10px] font-bold text-slate-400">{i + 1}</td>
                <td className="px-4 py-3">
                  <div className="text-[11px] font-bold text-slate-700 max-w-[260px] truncate" title={r.isim}>{r.isim}</div>
                </td>
                <td className="px-4 py-3 hidden md:table-cell">
                  <div className="text-[10px] font-black text-slate-500 uppercase">{r.urun_grubu ?? '—'}</div>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-[11px] font-black text-slate-700 tabular-nums">{r.satis.toLocaleString('tr-TR')}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-[11px] font-black text-slate-700 tabular-nums">{r.stok.toLocaleString('tr-TR')}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`text-[11px] font-black tabular-nums ${DURUM[r.durum].cls}`}>
                    {r.stokGun == null ? '—' : `${r.stokGun.toLocaleString('tr-TR')} gün`}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`text-[11px] font-black ${DURUM[r.durum].cls}`}>{DURUM[r.durum].label}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-6 py-3 border-t border-slate-100">
        <p className="text-[9px] text-slate-400 leading-relaxed">
          * Stok gün sayısı = Mevcut Stok / (14 günlük satış / 14) formülüyle hesaplanır.&nbsp;
          🔴 Risk: 30 günden az stok&nbsp;|&nbsp;🟢 Normal: 30–180 gün&nbsp;|&nbsp;🟡 Fazla Stok: 180 günden fazla&nbsp;|&nbsp;⚪ Satış Yok: Son 14 günde satış kaydı yok
        </p>
      </div>
    </>
  );
}

function Dropdown({ label, options, value, onChange, open, setOpen, onOtherOpen }) {
  const ref = useRef(null);

  useEffect(() => {
    const kapat = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', kapat);
    return () => document.removeEventListener('mousedown', kapat);
  }, [setOpen]);

  const current = options.find(o => o.value === value) ?? options[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { setOpen(o => !o); onOtherOpen(); }}
        className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${
          value && value !== options[0]?.value
            ? 'bg-slate-900 text-white border-slate-900'
            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
        }`}
      >
        <span className="max-w-[140px] truncate">{current?.label ?? label}</span>
        <svg className={`w-3 h-3 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden min-w-[180px] max-h-72 flex flex-col">
          <div className="overflow-y-auto flex-1">
            {options.map(o => (
              <button
                key={o.value}
                onClick={() => { onChange(o.value); setOpen(false); }}
                className={`w-full text-left px-4 py-2.5 text-xs font-bold hover:bg-slate-50 transition-colors whitespace-nowrap ${value === o.value ? 'text-slate-900 bg-slate-50' : 'text-slate-500'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SatisStokScatter() {
  const [bazinda,    setBazinda]    = useState('urun_grubu');
  const [secili,     setSecili]     = useState(null);
  const [stokTipi,   setStokTipi]   = useState('sirket');
  const [data,       setData]       = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [options,    setOptions]    = useState({ magazalar: [], urun_gruplari: [] });

  const [openBaz,  setOpenBaz]  = useState(false);
  const [openSec,  setOpenSec]  = useState(false);
  const [openStok, setOpenStok] = useState(false);

  useEffect(() => {
    fetch('/api/scatter/options')
      .then(r => r.json())
      .then(d => { if (d.magazalar) setOptions(d); })
      .catch(() => {});
  }, []);

  const changeBazinda  = (v) => { setYukleniyor(true); setBazinda(v); setSecili(null); };
  const changeSecili   = (v) => { setYukleniyor(true); setSecili(v === '__all__' ? null : v); };
  const changeStokTipi = (v) => { setYukleniyor(true); setStokTipi(v); };

  useEffect(() => {
    const p = new URLSearchParams({ bazinda, stok_tipi: stokTipi });
    if (secili) {
      if (bazinda === 'magaza') p.set('urun_grubu', secili);
      else                      p.set('magaza',     secili);
    }
    fetch(`/api/scatter?${p.toString()}`)
      .then(r => r.json())
      .then(rows => {
        if (!Array.isArray(rows)) { setData([]); setYukleniyor(false); return; }
        const mapped = rows
          .map(r => ({
            isim:       r.isim,
            urun_grubu: r.urun_grubu ?? null,
            satis:      parseInt(r.toplam_satis),
            stok:       parseInt(r.toplam_stok),
          }))
          .filter(r => bazinda === 'urun' ? r.stok > 0 : (r.satis > 0 && r.stok > 0));
        setData(mapped);

        const gunler = mapped
          .filter(r => r.satis > 0)
          .map(r => Math.round(r.stok / (r.satis / 14)))
          .sort((a, b) => a - b);
        if (gunler.length > 0) {
          const min = gunler[0];
          const max = gunler[gunler.length - 1];
          const ort = Math.round(gunler.reduce((s, v) => s + v, 0) / gunler.length);
          const mid = gunler.length % 2 === 0
            ? Math.round((gunler[gunler.length / 2 - 1] + gunler[gunler.length / 2]) / 2)
            : gunler[Math.floor(gunler.length / 2)];
          console.log(`[Scatter stok_gun_sayisi] bazinda=${bazinda} | kayıt=${gunler.length} | min=${min} | max=${max} | ort=${ort} | medyan=${mid}`);
        } else {
          console.log(`[Scatter stok_gun_sayisi] bazinda=${bazinda} | satışı olan kayıt yok`);
        }
        setYukleniyor(false);
      })
      .catch(() => { setData([]); setYukleniyor(false); });
  }, [bazinda, secili, stokTipi]);

  const sagSecenekler = useMemo(() => {
    if (bazinda === 'magaza') {
      return [
        { value: '__all__', label: 'Tüm Gruplar' },
        ...options.urun_gruplari.map(g => ({ value: g, label: g })),
      ];
    }
    return [
      { value: '__all__', label: 'Tüm Mağazalar' },
      ...options.magazalar.map(m => ({ value: m, label: m })),
    ];
  }, [bazinda, options]);

  const sagValue = secili ?? '__all__';

  const customDotShape = useMemo(() => makeCustomDot(), []);

  const altBaslik = useMemo(() => {
    const stokAciklama = stokTipi === 'depo' && bazinda === 'magaza'
      ? 'Y = depodaki ilgili ürün stoğu'
      : 'mevcut stok';
    const secilenAciklama = secili ? `"${secili}" filtreli · ` : '';
    return `${secilenAciklama}Son 14 gün satışı vs ${stokAciklama}${bazinda !== 'urun' ? ' · log ölçek · renk: stok gün sayısına göre' : ''}`;
  }, [stokTipi, bazinda, secili]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Başlık + Filtreler */}
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Satış vs Stok Analizi</p>
          <p className="text-[9px] text-slate-400 mt-0.5">{altBaslik}</p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Dropdown
            label="Bazında"
            options={BAZINDA}
            value={bazinda}
            onChange={changeBazinda}
            open={openBaz}
            setOpen={setOpenBaz}
            onOtherOpen={() => { setOpenSec(false); setOpenStok(false); }}
          />
          <Dropdown
            label={bazinda === 'magaza' ? 'Tüm Gruplar' : 'Tüm Mağazalar'}
            options={sagSecenekler}
            value={sagValue}
            onChange={changeSecili}
            open={openSec}
            setOpen={setOpenSec}
            onOtherOpen={() => { setOpenBaz(false); setOpenStok(false); }}
          />
          <Dropdown
            label="Stok"
            options={STOK_TIPI}
            value={stokTipi}
            onChange={changeStokTipi}
            open={openStok}
            setOpen={setOpenStok}
            onOtherOpen={() => { setOpenBaz(false); setOpenSec(false); }}
          />
        </div>
      </div>

      {/* Legend: sadece scatter modlarında */}
      {bazinda !== 'urun' && (
        <div className="px-6 pt-4 flex flex-wrap items-center gap-4">
          {[
            { color: '#E62227', label: 'Risk: 30 günden az stok' },
            { color: '#6366f1', label: 'Normal: 30–180 gün' },
            { color: '#F59E0B', label: 'Fazla Stok: 180+ gün' },
            { color: '#94a3b8', label: 'Satış Yok' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
              <span className="text-[9px] font-bold text-slate-400">{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* İçerik */}
      {bazinda === 'urun' ? (
        <UrunTablosu data={data} yukleniyor={yukleniyor} />
      ) : (
        <div className="p-6">
          {yukleniyor ? (
            <div className="h-[500px] flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-slate-200 border-t-indigo-500 rounded-full animate-spin" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Yükleniyor</span>
              </div>
            </div>
          ) : data.length === 0 ? (
            <div className="h-[500px] flex items-center justify-center">
              <p className="text-xs text-slate-400">Veri bulunamadı.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={500}>
              <ScatterChart margin={{ top: 30, right: 40, bottom: 40, left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="satis"
                  type="number"
                  name="Satış"
                  scale="log"
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 9, fill: '#94a3b8' }}
                  tickFormatter={fmt}
                  label={{ value: 'Satış — son 14 gün (adet, log ölçek)', position: 'insideBottom', offset: -20, fontSize: 9, fill: '#94a3b8', fontWeight: 700 }}
                />
                <YAxis
                  dataKey="stok"
                  type="number"
                  name="Stok"
                  scale="log"
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 9, fill: '#94a3b8' }}
                  tickFormatter={fmt}
                  label={{ value: 'Mevcut Stok (adet, log ölçek)', angle: -90, position: 'insideLeft', offset: 20, fontSize: 9, fill: '#94a3b8', fontWeight: 700 }}
                />
                <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={data} shape={customDotShape} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
          {!yukleniyor && data.length > 0 && (
            <div className="pt-2 pb-1">
              <p className="text-[9px] text-slate-400 leading-relaxed">
                * Stok gün sayısı = Mevcut Stok / (14 günlük satış / 14) formülüyle hesaplanır.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
