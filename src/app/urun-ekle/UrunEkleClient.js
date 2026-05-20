"use client";

import { useState } from 'react';

const InputField = ({ label, name, value, onChange, placeholder, type = "text" }) => (
  <div className="flex flex-col gap-1.5 w-full text-left">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input 
      type={type} name={name} value={value} onChange={onChange} placeholder={placeholder}
      className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:border-[#E62227] transition-all shadow-sm placeholder:text-slate-300"
    />
  </div>
);

export default function UrunEkleClient({ magazalar }) {
  const [form, setForm] = useState({
    urun_adi: '', urun_kodu: '', marka: 'ADIDAS', sezon: '26SR'
  });

  const [seciliMagazalar, setSeciliMagazalar] = useState([]);
  const [bedenler, setBedenler] = useState([]);
  const [yeniBeden, setYeniBeden] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleMagaza = (magazaAdi) => {
    setSeciliMagazalar(prev =>
      prev.includes(magazaAdi) ? prev.filter(a => a !== magazaAdi) : [...prev, magazaAdi]
    );
  };

  const bedenEkle = (e) => {
    e?.preventDefault();
    const eklenecek = yeniBeden.trim().toUpperCase();
    if (eklenecek !== '' && !bedenler.includes(eklenecek)) {
      setBedenler([...bedenler, eklenecek]);
      setYeniBeden('');
    }
  };

  const bedenSil = (silinecekBeden) => {
    setBedenler(bedenler.filter(b => b !== silinecekBeden));
  };

  const hizliSetEkle = (tip) => {
    if (tip === 'erkek-ayakkabi') setBedenler(['40', '41', '42', '43', '44', '45']);
    if (tip === 'kadin-ayakkabi') setBedenler(['36', '37', '38', '39', '40']);
    if (tip === 'cocuk-ayakkabi') setBedenler(['28', '29', '30', '31', '32', '33', '34', '35']);
    if (tip === 'giyim') setBedenler(['XS', 'S', 'M', 'L', 'XL', 'XXL']);
    if (tip === 'cocuk-giyim') setBedenler(['4-5Y', '5-6Y', '7-8Y', '9-10Y', '11-12Y', '13-14Y']);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (seciliMagazalar.length === 0) {
      alert("Lütfen bu ürünün satılacağı en az 1 mağaza seçin!");
      return;
    }
    if (bedenler.length === 0) {
      alert("Lütfen bu ürün için en az 1 beden ekleyin!");
      return;
    }
    alert(`
      KAYIT ONAYLANDI:
      Stok: ${form.urun_adi} (${form.urun_kodu})
      Bedenler: ${bedenler.join(', ')}
      Mağazalar: ${seciliMagazalar.join(', ')}
    `);
  };

  const secilenMagazaSayisi = seciliMagazalar.length;

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 rounded-[2rem] border border-slate-200 shadow-xl text-left">
      
      {/* 1. KİMLİK BİLGİSİ */}
      <div className="space-y-6 text-left">
        <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest border-l-4 border-[#E62227] pl-3 text-left">1. Stok Kimlik Tanımı</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          <InputField label="STOK ADI" name="urun_adi" value={form.urun_adi} onChange={handleChange} placeholder="Örn: ADIDAS RESPONSE RUN" />
          <InputField label="STOK KODU" name="urun_kodu" value={form.urun_kodu} onChange={handleChange} placeholder="Örn: ID2707" />
          <InputField label="MARKA" name="marka" value={form.marka} onChange={handleChange} />
          <InputField label="SEZON" name="sezon" value={form.sezon} onChange={handleChange} />
        </div>
      </div>

      {/* 2. MAĞAZA DAĞILIMI */}
      <div className="space-y-4 pt-6 border-t border-slate-100 text-left">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest border-l-4 border-indigo-500 pl-3 text-left">2. Satış Noktaları (Alokasyon)</h2>
          <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">{secilenMagazaSayisi} Mağaza Seçildi</span>
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Bu ürünün hangi lokasyonlarda satışa sunulacağını seçin:</p>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {magazalar.map(m => {
            const isSelected = seciliMagazalar.includes(m.magaza_adi);
            return (
              <div
                key={m.id}
                onClick={() => toggleMagaza(m.magaza_adi)}
                className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${isSelected ? 'border-indigo-500 bg-indigo-50 shadow-sm' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
              >
                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-slate-300'}`}>
                  {isSelected && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                </div>
                <div className="flex flex-col flex-1 truncate">
                  <span className={`text-xs font-black uppercase truncate ${isSelected ? 'text-indigo-900' : 'text-slate-600'}`}>{m.magaza_adi}</span>
                  <span className="text-[8px] font-bold text-slate-400 uppercase truncate">{m.magaza_tipi}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. DİNAMİK BEDEN YAPISI (Hizalı ve Scrollbarsız) */}
      <div className="space-y-4 pt-6 border-t border-slate-100 text-left">
        <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest border-l-4 border-emerald-500 pl-3 text-left">3. Beden Serisi</h2>
        
        <div className="flex flex-col gap-2">
          
          {/* Üst Satır: Hızlı Doldur Butonları */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">Hızlı Doldur:</span>
            <button type="button" onClick={() => hizliSetEkle('erkek-ayakkabi')} className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 px-2.5 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600 transition-colors">Erkek Ayakkabı (40-45)</button>
            <button type="button" onClick={() => hizliSetEkle('kadin-ayakkabi')} className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 px-2.5 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600 transition-colors">Kadın Ayakkabı (36-40)</button>
            <button type="button" onClick={() => hizliSetEkle('cocuk-ayakkabi')} className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 px-2.5 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600 transition-colors">Çocuk Ayakkabı (28-35)</button>
            <button type="button" onClick={() => hizliSetEkle('giyim')} className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 px-2.5 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600 transition-colors">Giyim (XS-XXL)</button>
            <button type="button" onClick={() => hizliSetEkle('cocuk-giyim')} className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 px-2.5 py-2 rounded-lg hover:bg-emerald-50 hover:text-emerald-600 transition-colors">Çocuk Giyim (4-14Y)</button>
          </div>

          {/* Orta Satır: Beden Listesi ve Manuel Ekleme Inputu */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-4 rounded-xl border border-slate-100 mt-1 w-full">
            {bedenler.length === 0 && <span className="text-xs font-bold text-slate-400 italic">Henüz beden eklenmedi...</span>}
            {bedenler.map(b => (
              <button 
                key={b} 
                type="button"
                onClick={() => bedenSil(b)}
                title="Silmek için tıklayın"
                className="group flex items-center gap-1 bg-white text-slate-700 px-4 py-2 rounded-lg text-sm font-black border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-all shadow-sm"
              >
                {b}
                <svg className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            ))}

            <div className="flex items-center gap-2 ml-auto pl-4 border-l border-slate-200">
              <input 
                type="text" 
                value={yeniBeden} 
                onChange={(e) => setYeniBeden(e.target.value)}
                onKeyDown={(e) => { if(e.key === 'Enter') { e.preventDefault(); bedenEkle(); } }}
                placeholder="Örn: 42.5 veya XXL" 
                className="w-40 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 transition-all shadow-inner placeholder:text-slate-300"
              />
              <button 
                type="button" 
                onClick={bedenEkle}
                className="px-4 py-2 rounded-lg text-xs font-black bg-emerald-500 text-white border border-emerald-600 hover:bg-emerald-600 transition-all shadow-sm"
              >
                Ekle
              </button>
            </div>
          </div>

          {/* Alt Satır: Tümünü Temizle Butonu */}
          <div className="flex justify-end mt-1">
            <button 
              type="button" 
              onClick={() => setBedenler([])} 
              className="text-[10px] font-black uppercase text-slate-400 hover:text-rose-600 transition-colors"
            >
              Tümünü Temizle
            </button>
          </div>

        </div>

      </div>

      {/* KAYDET BUTONU */}
      <div className="pt-8 border-t border-slate-100 flex justify-end text-left">
        <button type="submit" className="bg-slate-900 text-white px-12 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-[#E62227] transition-all shadow-xl shadow-slate-200">
          Sisteme Tanımla
        </button>
      </div>

    </form>
  );
}