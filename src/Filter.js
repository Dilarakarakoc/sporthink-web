"use client";

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function Filter({
  magazalar = [],
  seciliMagazalar = [],
  kritikOran,
  limitParam = 500,
  markalar = [],
  sezonlar = [],
  renkler = [],
  sporKategorileri = [],
  urunTipleri = [],
  urunGruplari = [],
  anagruplar = [],
  cinsiyetler = [],
  mevsimler = [],
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const parseMulti = (key) => searchParams.get(key) ? searchParams.get(key).split(',').filter(Boolean) : [];

  const [seciliAnagruplar,    setSeciliAnagruplar]    = useState(() => parseMulti('anagrup'));
  const [seciliUrunGruplari,  setSeciliUrunGruplari]  = useState(() => parseMulti('urun_grubu'));
  const [seciliUrunTipleri,   setSeciliUrunTipleri]   = useState(() => parseMulti('urun_tipi'));
  const [seciliMarkalar,      setSeciliMarkalar]      = useState(() => parseMulti('marka'));
  const [seciliSezonlar,      setSeciliSezonlar]      = useState(() => parseMulti('sezon'));
  const [seciliRenkler,       setSeciliRenkler]       = useState(() => parseMulti('renk'));
  const [seciliCinsiyetler,   setSeciliCinsiyetler]   = useState(() => parseMulti('cinsiyet'));
  const [seciliMevsimler,     setSeciliMevsimler]     = useState(() => parseMulti('mevsim'));
  const [seciliKategoriler,   setSeciliKategoriler]   = useState(() => parseMulti('kategori'));
  const [limit, setLimit] = useState(String(limitParam || 200));
  const [localOran, setLocalOran] = useState(kritikOran);
  const [stokKodu, setStokKodu] = useState(() => searchParams.get('stok_kodu') || '');

  const updateMulti = (key, value, currentList, setter) => {
    const p = new URLSearchParams(searchParams.toString());
    let newList;
    if (value === '__TEMIZLE__') {
      newList = [];
    } else {
      newList = currentList.includes(value)
        ? currentList.filter(v => v !== value)
        : [...currentList, value];
    }
    setter(newList);
    if (newList.length === 0) p.delete(key);
    else p.set(key, newList.join(','));
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const updateParam = (key, value) => {
    const p = new URLSearchParams(searchParams.toString());
    if (!value) p.delete(key);
    else p.set(key, value);
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const aktifSayisi = [
    seciliMagazalar.length > 0,
    seciliAnagruplar.length > 0,
    seciliUrunGruplari.length > 0,
    seciliUrunTipleri.length > 0,
    seciliMarkalar.length > 0,
    seciliSezonlar.length > 0,
    seciliRenkler.length > 0,
    seciliCinsiyetler.length > 0,
    seciliMevsimler.length > 0,
    seciliKategoriler.length > 0,
    stokKodu.length > 0,
  ].filter(Boolean).length;

  const temizleFiltreler = () => {
    setSeciliAnagruplar([]);
    setSeciliUrunGruplari([]);
    setSeciliUrunTipleri([]);
    setSeciliMarkalar([]);
    setSeciliSezonlar([]);
    setSeciliRenkler([]);
    setSeciliCinsiyetler([]);
    setSeciliMevsimler([]);
    setSeciliKategoriler([]);
    setStokKodu('');
    const p = new URLSearchParams();
    const oran = searchParams.get('oran');
    const limit = searchParams.get('limit');
    if (oran) p.set('oran', oran);
    if (limit) p.set('limit', limit);
    router.push(`?${p.toString()}`);
  };

  return (
    <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm space-y-6 text-left">

      {/* BAŞLIK */}
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
          Filtreler
          {aktifSayisi > 0 && (
            <span className="ml-2 bg-[#E62227] text-white px-1.5 py-0.5 rounded text-[8px]">{aktifSayisi} AKTİF</span>
          )}
        </span>
        {aktifSayisi > 0 && (
          <button onClick={temizleFiltreler} className="text-[9px] font-black text-slate-400 hover:text-[#E62227] uppercase tracking-widest transition-colors">
            Temizle ×
          </button>
        )}
      </div>

      {/* ÜST SATIR */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">

        <MultiSelect
          label="MAĞAZA SEÇ"
          options={magazalar.map(m => m.magaza_adi)}
          optionTypes={Object.fromEntries(magazalar.map(m => [m.magaza_adi, m.magaza_tipi || '']))}
          selectedValues={seciliMagazalar}
          emptyText="ŞİRKET KIRIKLIĞI"
          clearLabel="ŞİRKET KIRIKLIĞI"
          onSelectAll={() => {
            const p = new URLSearchParams(searchParams.toString());
            p.set('magaza', magazalar.map(m => m.magaza_adi).join(','));
            p.delete('page');
            router.push(`?${p.toString()}`);
          }}
          onChange={(val) => {
            const p = new URLSearchParams(searchParams.toString());
            const newList = val === '__TEMIZLE__' ? [] : seciliMagazalar.includes(val) ? seciliMagazalar.filter(v => v !== val) : [...seciliMagazalar, val];
            if (newList.length === 0) p.delete('magaza'); else p.set('magaza', newList.join(','));
            p.delete('page');
            router.push(`?${p.toString()}`);
          }}
        />

        <MultiSelect
          label="ANA GRUP"
          options={anagruplar}
          selectedValues={seciliAnagruplar}
          onChange={(val) => updateMulti('anagrup', val, seciliAnagruplar, setSeciliAnagruplar)}
        />

        <MultiSelect
          label="ÜRÜN GRUBU"
          options={urunGruplari}
          selectedValues={seciliUrunGruplari}
          onChange={(val) => updateMulti('urun_grubu', val, seciliUrunGruplari, setSeciliUrunGruplari)}
        />

        <MultiSelect
          label="ÜRÜN TİPİ"
          options={urunTipleri}
          selectedValues={seciliUrunTipleri}
          onChange={(val) => updateMulti('urun_tipi', val, seciliUrunTipleri, setSeciliUrunTipleri)}
        />

        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center px-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KRİTİK SINIR</label>
            <span className="text-xs font-black text-[#E62227] bg-rose-50 px-2 py-0.5 rounded-lg">%{localOran}</span>
          </div>
          <input
            type="range" min="0" max="100" step="5" value={localOran}
            onChange={(e) => setLocalOran(Number(e.target.value))}
            onMouseUp={(e) => { updateParam('oran', e.target.value); document.cookie = `kritik_oran=${e.target.value}; path=/; max-age=31536000`; }}
            onTouchEnd={(e) => { updateParam('oran', e.target.value); document.cookie = `kritik_oran=${e.target.value}; path=/; max-age=31536000`; }}
            className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#E62227] mt-3"
          />
        </div>
      </div>

      <div className="h-px w-full bg-slate-100" />

      {/* ALT SATIR */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4">
        <MultiSelect label="MARKA"           options={markalar}           selectedValues={seciliMarkalar}    onChange={(val) => updateMulti('marka',    val, seciliMarkalar,    setSeciliMarkalar)}    />
        <MultiSelect label="SEZON"           options={sezonlar}           selectedValues={seciliSezonlar}    onChange={(val) => updateMulti('sezon',    val, seciliSezonlar,    setSeciliSezonlar)}    />
        <MultiSelect label="RENK"            options={renkler}            selectedValues={seciliRenkler}     onChange={(val) => updateMulti('renk',     val, seciliRenkler,     setSeciliRenkler)}     />
        <MultiSelect label="CİNSİYET"        options={cinsiyetler} selectedValues={seciliCinsiyetler} onChange={(val) => updateMulti('cinsiyet', val, seciliCinsiyetler, setSeciliCinsiyetler)} />
        <MultiSelect label="MEVSİM"          options={mevsimler}   selectedValues={seciliMevsimler}   onChange={(val) => updateMulti('mevsim',   val, seciliMevsimler,   setSeciliMevsimler)}   />
        <MultiSelect label="SPOR KATEGORİSİ" options={sporKategorileri}   selectedValues={seciliKategoriler} onChange={(val) => updateMulti('kategori', val, seciliKategoriler, setSeciliKategoriler)} />

        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">SATIR LİMİTİ</label>
          <input
            type="number" min="0" placeholder="0 = Tümü"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            onBlur={(e) => {
              const val = e.target.value === '' ? '500' : e.target.value;
              setLimit(val);
              updateParam('limit', val === '500' ? null : val);
            }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] font-bold text-slate-700 outline-none focus:border-[#E62227] focus:bg-white transition-all"
          />
        </div>
      </div>

      <div className="h-px w-full bg-slate-100" />

      {/* ÜRÜN KODU ARAMA */}
      <div className="flex items-center gap-3">
        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Ürün Kodu</label>
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            placeholder="AB3810, GW9195 ..."
            value={stokKodu}
            onChange={(e) => setStokKodu(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') updateParam('stok_kodu', stokKodu.trim() || null);
            }}
            className={`w-full bg-slate-50 border rounded-xl px-3 py-2 text-[11px] font-bold text-slate-700 outline-none focus:border-[#E62227] focus:bg-white transition-all ${stokKodu ? 'border-[#E62227] bg-rose-50' : 'border-slate-200'}`}
          />
          {stokKodu && (
            <button
              onClick={() => { setStokKodu(''); updateParam('stok_kodu', null); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#E62227] text-xs font-black"
            >
              ×
            </button>
          )}
        </div>
        <button
          onClick={() => updateParam('stok_kodu', stokKodu.trim() || null)}
          className="bg-slate-900 hover:bg-[#E62227] text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl transition-colors"
        >
          Ara
        </button>
      </div>

    </div>
  );
}

function MultiSelect({ label, options, selectedValues, onChange, emptyText = 'TÜMÜ', clearLabel = 'Tümünü Temizle', onSelectAll = null, optionTypes = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const displayValue = selectedValues.length === 0
    ? emptyText
    : selectedValues.length === 1
      ? selectedValues[0]
      : `${selectedValues.length} Seçili`;

  return (
    <div className="flex flex-col gap-2 relative">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-slate-50 border rounded-xl px-4 py-2.5 text-[11px] font-bold text-left flex justify-between items-center transition-all text-slate-700 uppercase ${selectedValues.length > 0 ? 'border-[#E62227] bg-rose-50' : 'border-slate-200 focus:border-[#E62227]'}`}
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
              {clearLabel}
            </button>
            {onSelectAll && (
              <button
                onClick={() => { onSelectAll(); setIsOpen(false); }}
                className="w-full text-left px-3 py-2 text-[10px] font-black text-indigo-500 hover:bg-indigo-50 rounded-lg uppercase"
              >
                Tüm Mağazalar
              </button>
            )}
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
