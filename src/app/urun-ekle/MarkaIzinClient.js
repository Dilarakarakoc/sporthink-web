"use client";

import { useState, useMemo } from 'react';

export default function MarkaIzinClient({ magazalar, tumMarkalar, mevcutIzinler }) {
  const izinMap = useMemo(() => {
    const map = {};
    for (const { magaza_id, marka_adi } of mevcutIzinler) {
      if (!map[magaza_id]) map[magaza_id] = new Set();
      map[magaza_id].add(marka_adi);
    }
    return map;
  }, [mevcutIzinler]);

  const [seciliMagazaId, setSeciliMagazaId] = useState(magazalar[0]?.id ?? null);
  const [yerelIzinler, setYerelIzinler] = useState(() => {
    const map = {};
    for (const m of magazalar) map[m.id] = new Set(izinMap[m.id] ?? []);
    return map;
  });
  const [kaydedilenIzinler, setKaydedilenIzinler] = useState(() => {
    const map = {};
    for (const m of magazalar) map[m.id] = new Set(izinMap[m.id] ?? []);
    return map;
  });
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [sonuc, setSonuc] = useState(null);
  const [markaArama, setMarkaArama] = useState('');

  const seciliMagaza = magazalar.find(m => m.id === seciliMagazaId);
  const secilenMarkalar = yerelIzinler[seciliMagazaId] ?? new Set();

  const filtrelenmisMarkalar = tumMarkalar.filter(m =>
    m.toLowerCase().includes(markaArama.toLowerCase())
  );

  const toggleMarka = (marka) => {
    setYerelIzinler(prev => {
      const yeni = new Set(prev[seciliMagazaId]);
      if (yeni.has(marka)) yeni.delete(marka);
      else yeni.add(marka);
      return { ...prev, [seciliMagazaId]: yeni };
    });
    setSonuc(null);
  };

  const tumunuSec = () => {
    setYerelIzinler(prev => ({ ...prev, [seciliMagazaId]: new Set(tumMarkalar) }));
    setSonuc(null);
  };

  const tumunuKaldir = () => {
    setYerelIzinler(prev => ({ ...prev, [seciliMagazaId]: new Set() }));
    setSonuc(null);
  };

  const kaydet = async () => {
    setKaydediliyor(true);
    setSonuc(null);
    try {
      const res = await fetch('/api/magaza-marka', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          magaza_id: seciliMagazaId,
          markalar: [...secilenMarkalar],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setKaydedilenIzinler(prev => ({ ...prev, [seciliMagazaId]: new Set(secilenMarkalar) }));
      setSonuc('ok');
    } catch (err) {
      setSonuc('hata:' + err.message);
    } finally {
      setKaydediliyor(false);
    }
  };

  const isDepo = (m) =>
    (m.magaza_tipi || '').toUpperCase().includes('DEPO') ||
    (m.magaza_adi || '').toUpperCase().includes('MERKEZ');

  const depolar  = magazalar.filter(isDepo);
  const subeler  = magazalar.filter(m => !isDepo(m));

  const MagazaKart = ({ m }) => {
    const izinSayisi = yerelIzinler[m.id]?.size ?? 0;
    const secilenMi = m.id === seciliMagazaId;
    return (
      <button
        onClick={() => { setSeciliMagazaId(m.id); setSonuc(null); setMarkaArama(''); }}
        className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center justify-between gap-2 ${
          secilenMi
            ? 'bg-slate-900 text-white'
            : 'hover:bg-slate-100 text-slate-700'
        }`}
      >
        <span className="text-[11px] font-black uppercase truncate">{m.magaza_adi}</span>
        <span className={`text-[9px] font-black shrink-0 px-1.5 py-0.5 rounded-md ${
          secilenMi ? 'bg-white/20 text-white' : izinSayisi > 0 ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-400'
        }`}>
          {izinSayisi > 0 ? `${izinSayisi} marka` : 'Kısıtsız'}
        </span>
      </button>
    );
  };

  return (
    <div className="flex gap-6 items-start">

      {/* SOL: MAĞAZA LİSTESİ */}
      <div className="w-72 shrink-0 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Mağaza Seç</p>
        </div>
        <div className="p-3 space-y-4 max-h-[calc(100vh-280px)] overflow-y-auto">
          {depolar.length > 0 && (
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest px-2 mb-1">Merkez / Depo</p>
              <div className="space-y-0.5">
                {depolar.map(m => <MagazaKart key={m.id} m={m} />)}
              </div>
            </div>
          )}
          {subeler.length > 0 && (
            <div>
              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest px-2 mb-1">Şubeler</p>
              <div className="space-y-0.5">
                {subeler.map(m => <MagazaKart key={m.id} m={m} />)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SAĞ: MARKA SEÇIMI */}
      <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {seciliMagaza ? (
          <>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-sm font-black text-slate-900 uppercase">{seciliMagaza.magaza_adi}</h2>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                  {secilenMarkalar.size === 0
                    ? 'Tüm markalar serbest (kısıtsız)'
                    : `${secilenMarkalar.size} marka seçili — yalnızca bunlar transfer alabilir`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={tumunuSec} className="text-[10px] font-black uppercase px-3 py-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
                  Tümünü Seç
                </button>
                <button onClick={tumunuKaldir} className="text-[10px] font-black uppercase px-3 py-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-rose-100 hover:text-rose-600 transition-colors">
                  Tümünü Kaldır
                </button>
              </div>
            </div>

            <div className="px-6 pt-4">
              <input
                type="text"
                value={markaArama}
                onChange={e => setMarkaArama(e.target.value)}
                placeholder="Marka ara..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:border-[#E62227] transition-all"
              />
            </div>

            <div className="p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 max-h-[calc(100vh-380px)] overflow-y-auto">
              {filtrelenmisMarkalar.map(marka => {
                const secili = secilenMarkalar.has(marka);
                return (
                  <button
                    key={marka}
                    onClick={() => toggleMarka(marka)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-all ${
                      secili && kaydedilenIzinler[seciliMagazaId]?.has(marka)
                        ? 'border-emerald-500 bg-emerald-50 shadow-sm'
                        : secili
                        ? 'border-[#E62227] bg-rose-50 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border-2 shrink-0 flex items-center justify-center transition-all ${
                      secili && kaydedilenIzinler[seciliMagazaId]?.has(marka) ? 'bg-emerald-500 border-emerald-500'
                      : secili ? 'bg-[#E62227] border-[#E62227]'
                      : 'border-slate-300'
                    }`}>
                      {secili && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/>
                        </svg>
                      )}
                    </div>
                    <span className={`text-[11px] font-black uppercase truncate ${
                      secili && kaydedilenIzinler[seciliMagazaId]?.has(marka) ? 'text-emerald-600'
                      : secili ? 'text-[#E62227]'
                      : 'text-slate-700'
                    }`}>
                      {marka}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between gap-4">
              {sonuc === 'ok' && (
                <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                  Kaydedildi ✓
                </span>
              )}
              {sonuc?.startsWith('hata:') && (
                <span className="text-xs font-black text-rose-600 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
                  Hata: {sonuc.replace('hata:', '')}
                </span>
              )}
              {!sonuc && <span />}
              <button
                onClick={kaydet}
                disabled={kaydediliyor}
                className="px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-slate-900 text-white hover:bg-[#E62227] transition-all shadow-lg disabled:opacity-50"
              >
                {kaydediliyor ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
            </div>
          </>
        ) : (
          <div className="p-12 text-center text-slate-400 font-bold text-sm">
            Sol taraftan bir mağaza seçin
          </div>
        )}
      </div>

    </div>
  );
}
