"use client";

import { useState, useRef, useEffect } from 'react';

function ComboBox({ label, name, options = [], type = "text" }) {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const filtered = options.filter(o =>
    o?.toLowerCase().includes(value.toLowerCase())
  );

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="flex flex-col gap-1.5 relative" ref={ref}>
      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={e => { setValue(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        autoComplete="off"
        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all"
      />
      {open && filtered.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto">
          {filtered.map(o => (
            <div
              key={o}
              onMouseDown={() => { setValue(o); setOpen(false); }}
              className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {o}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PlainInput({ label, name, type = "text", required = false }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[9px] font-black text-slate-400 uppercase ml-1">{label}</label>
      <input
        type={type}
        name={name}
        required={required}
        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all"
      />
    </div>
  );
}

export default function StokForm({ action, options }) {
  const { marka_kodlari, marka_adlari, anagruplar, spor_kategorileri,
          urun_tipleri, urun_gruplari, sezonlar, mevsimler, renkler } = options;

  return (
    <form action={action} className="space-y-8">

      {/* 1. ANA STOK BİLGİLERİ */}
      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-slate-400 uppercase border-b border-dashed border-slate-200 pb-2">1. Ana Stok Bilgileri</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PlainInput label="Stok Sistem No *" name="stok_sistem_no" type="number" required />
          <PlainInput label="Stok Kodu"        name="stok_kodu" />
          <div className="md:col-span-2">
            <PlainInput label="Stok Adı" name="stok_adi" />
          </div>
          <ComboBox label="Marka Kodu" name="marka_kodu" options={marka_kodlari} />
          <ComboBox label="Marka Adı"  name="marka_adi"  options={marka_adlari} />
        </div>
      </div>

      {/* 2. KATEGORİ VE GRUPLAR */}
      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-slate-400 uppercase border-b border-dashed border-slate-200 pb-2">2. Kategori ve Gruplar</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ComboBox label="Ana Grup"        name="anagrup"         options={anagruplar} />
          <ComboBox label="Spor Kategorisi" name="spor_kategorisi" options={spor_kategorileri} />
          <ComboBox label="Ürün Tipi"       name="urun_tipi"       options={urun_tipleri} />
          <ComboBox label="Ürün Grubu"      name="urun_grubu"      options={urun_gruplari} />
        </div>
      </div>

      {/* 3. DİĞER ÖZELLİKLER */}
      <div className="space-y-4">
        <h3 className="text-[10px] font-black text-slate-400 uppercase border-b border-dashed border-slate-200 pb-2">3. Diğer Özellikler</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ComboBox label="Sezon"  name="sezon"  options={sezonlar} />
          <ComboBox label="Mevsim" name="mevsim" options={mevsimler} />
          <ComboBox label="Renk"   name="renk"   options={renkler} />
          <ComboBox label="Cinsiyet" name="cinsiyet" options={['Erkek','Kadın','Unisex','Çocuk','Erkek Çocuk','Kız Çocuk']} />
          <PlainInput label="Carry Over"    name="carry_over" />
          <PlainInput label="İndirim Oranı" name="indirim_orani" />
        </div>
      </div>

      <button
        type="submit"
        className="w-full bg-slate-900 text-white py-5 rounded-xl font-black text-sm uppercase tracking-[0.2em] hover:bg-emerald-600 transition-all shadow-lg shadow-slate-200"
      >
        Stoğu Güncelle / Kaydet
      </button>
    </form>
  );
}
