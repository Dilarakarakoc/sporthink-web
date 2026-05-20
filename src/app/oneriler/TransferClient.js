"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function MultiSelect({ label, allOptions, selected, onChange, optionTypes }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = allOptions.filter(o => o.toLowerCase().includes(search.toLowerCase()));

  const toggle = (val) => {
    onChange(selected.includes(val) ? selected.filter(v => v !== val) : [...selected, val]);
  };

  const buttonLabel = selected.length === 0
    ? 'Tümü'
    : selected.length === 1
    ? selected[0]
    : `${selected.length} Seçili`;

  return (
    <div ref={ref} className="relative flex-1 flex flex-col gap-1.5 text-left">
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</span>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none hover:border-[#E62227] transition-all cursor-pointer"
      >
        <span className="truncate max-w-[170px] text-left">{buttonLabel}</span>
        <svg className={`w-3 h-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"/>
        </svg>
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-2xl w-64 max-h-[300px] overflow-hidden flex flex-col">
          <div className="p-2 border-b border-slate-100 shrink-0">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Ara..."
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg outline-none focus:border-[#E62227]"
              onClick={e => e.stopPropagation()}
            />
          </div>
          <div className="overflow-y-auto flex-1">
            {filtered.length === 0 && (
              <div className="px-3 py-4 text-[10px] text-slate-400 text-center font-bold">Sonuç yok</div>
            )}
            {filtered.map(option => {
              const isChecked = selected.includes(option);
              return (
                <label
                  key={option}
                  className={`flex items-center gap-2.5 px-3 py-3 cursor-pointer text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-50 ${isChecked ? 'bg-rose-50/50' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggle(option)}
                    className="accent-[#E62227] w-3.5 h-3.5 shrink-0"
                  />
                  <span className="flex flex-col gap-0.5">
                    {optionTypes?.[option] && <span className="text-[8px] font-bold text-slate-400 normal-case tracking-normal">{optionTypes[option]}</span>}
                    <span className="uppercase tracking-tight">{option}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {selected.length > 0 && (
            <div className="p-2 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => onChange([])}
                className="w-full text-[10px] font-black text-slate-400 hover:text-[#E62227] py-1 transition-colors uppercase tracking-widest"
              >
                Tümünü Kaldır ×
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TransferClient({ veriler, validPairs, magazaTipleri, seciliKaynaklar, seciliHedefler, page, toplamSayfa, toplamKayit, sonrakiSayfaVar, katsayi, maks }) {
  const [seciliSatirlar, setSeciliSatirlar] = useState([]);
  const [showFisModal, setShowFisModal] = useState(false);
  const [aramaMetni, setAramaMetni] = useState('');
  const [yerelKatsayi, setYerelKatsayi] = useState(katsayi ?? 2);
  const [yerelMaks, setYerelMaks] = useState(maks ?? 3);

  const [aktifSekme, setAktifSekme] = useState('oneriler');
  const [konsVeri, setKonsVeri] = useState(null);
  const [konsYukleniyor, setKonsYukleniyor] = useState(false);
  const [konsHata, setKonsHata] = useState(null);
  const [konsPage, setKonsPage] = useState(1);
  const [konsToplam, setKonsToplam] = useState(0);
  const [konsKaynakOptions, setKonsKaynakOptions] = useState([]);
  const [konsHedefOptions, setKonsHedefOptions] = useState([]);
  const [konsSeciliSatirlar, setKonsSeciliSatirlar] = useState([]);
  const [showKonsFisModal, setShowKonsFisModal] = useState(false);
  const [konsSeciliKaynaklar, setKonsSeciliKaynaklar] = useState([]);
  const [konsSeciliHedefler, setKonsSeciliHedefler] = useState([]);

  const [outletVeri, setOutletVeri] = useState(null);
  const [outletYukleniyor, setOutletYukleniyor] = useState(false);
  const [outletHata, setOutletHata] = useState(null);
  const [outletPage, setOutletPage] = useState(1);
  const [outletToplam, setOutletToplam] = useState(0);
  const [outletKaynakOptions, setOutletKaynakOptions] = useState([]);
  const [outletHedefOptions, setOutletHedefOptions] = useState([]);
  const [outletSeciliSatirlar, setOutletSeciliSatirlar] = useState([]);
  const [showOutletFisModal, setShowOutletFisModal] = useState(false);
  const [outletSeciliKaynaklar, setOutletSeciliKaynaklar] = useState([]);
  const [outletSeciliHedefler, setOutletSeciliHedefler] = useState([]);
  const [outletFisKaydediliyor, setOutletFisKaydediliyor] = useState(false);

  const [indirimVeri, setIndirimVeri] = useState(null);
  const [indirimYukleniyor, setIndirimYukleniyor] = useState(false);
  const [indirimHata, setIndirimHata] = useState(null);
  const [indirimPage, setIndirimPage] = useState(1);
  const [indirimToplam, setIndirimToplam] = useState(0);
  const [indirimMagazaOptions, setIndirimMagazaOptions] = useState([]);
  const [indirimSeciliMagazalar, setIndirimSeciliMagazalar] = useState([]);
  const [indirimOneriTuru, setIndirimOneriTuru] = useState('');
  const [indirimArama, setIndirimArama] = useState('');

  const [showGecmisPanel, setShowGecmisPanel] = useState(false);
  const [gecmisVeriler, setGecmisVeriler] = useState([]);
  const [gecmisYukleniyor, setGecmisYukleniyor] = useState(false);
  const [acikFisId, setAcikFisId] = useState(null);
  const [fisDetaylar, setFisDetaylar] = useState({});
  const [fisKaydediliyor, setFisKaydediliyor] = useState(false);
  const [konsFisKaydediliyor, setKonsFisKaydediliyor] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsStr = searchParams.toString();

  useEffect(() => {
    setSeciliSatirlar([]);
  }, [searchParams]);

  useEffect(() => {
    if (aktifSekme !== 'konsolidasyon') return;
    setKonsYukleniyor(true);
    setKonsHata(null);
    setKonsVeri(null);
    setKonsSeciliSatirlar([]);
    const p = new URLSearchParams(searchParamsStr);
    p.set('page', String(konsPage));
    if (konsSeciliKaynaklar.length > 0) p.set('kaynak', konsSeciliKaynaklar.join(','));
    else p.delete('kaynak');
    if (konsSeciliHedefler.length > 0) p.set('hedef', konsSeciliHedefler.join(','));
    else p.delete('hedef');
    fetch(`/api/konsolidasyon?${p.toString()}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error);
        setKonsVeri(d.rows);
        setKonsToplam(d.rows.length > 0 ? parseInt(d.rows[0].toplam_kayit || 0) : 0);
        if (d.kaynaklar) setKonsKaynakOptions(d.kaynaklar);
        if (d.hedefler)  setKonsHedefOptions(d.hedefler);
      })
      .catch(e => setKonsHata(e.message))
      .finally(() => setKonsYukleniyor(false));
  }, [aktifSekme, konsPage, konsSeciliKaynaklar, konsSeciliHedefler, searchParamsStr]);

  useEffect(() => {
    setKonsPage(1);
    setKonsSeciliSatirlar([]);
  }, [konsSeciliKaynaklar, konsSeciliHedefler]);

  useEffect(() => {
    if (aktifSekme !== 'outlet') return;
    setOutletYukleniyor(true);
    setOutletHata(null);
    setOutletVeri(null);
    setOutletSeciliSatirlar([]);
    const p = new URLSearchParams(searchParamsStr);
    p.set('page', String(outletPage));
    if (outletSeciliKaynaklar.length > 0) p.set('kaynak', outletSeciliKaynaklar.join(','));
    else p.delete('kaynak');
    if (outletSeciliHedefler.length > 0)  p.set('hedef',  outletSeciliHedefler.join(','));
    else p.delete('hedef');
    fetch(`/api/outlet?${p.toString()}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error);
        setOutletVeri(d.rows);
        setOutletToplam(d.rows.length > 0 ? parseInt(d.rows[0].toplam_kayit || 0) : 0);
        if (d.kaynaklar) setOutletKaynakOptions(d.kaynaklar);
        if (d.hedefler)  setOutletHedefOptions(d.hedefler);
      })
      .catch(e => setOutletHata(e.message))
      .finally(() => setOutletYukleniyor(false));
  }, [aktifSekme, outletPage, outletSeciliKaynaklar, outletSeciliHedefler, searchParamsStr]);

  useEffect(() => {
    setOutletPage(1);
    setOutletSeciliSatirlar([]);
  }, [outletSeciliKaynaklar, outletSeciliHedefler]);

  useEffect(() => {
    if (aktifSekme !== 'indirim') return;
    setIndirimYukleniyor(true);
    setIndirimHata(null);
    setIndirimVeri(null);
    const p = new URLSearchParams(searchParamsStr);
    p.set('page', String(indirimPage));
    if (indirimSeciliMagazalar.length > 0) p.set('magaza', indirimSeciliMagazalar.join(','));
    else p.delete('magaza');
    if (indirimOneriTuru) p.set('oneri_turu', indirimOneriTuru);
    else p.delete('oneri_turu');
    fetch(`/api/indirim-onerileri?${p.toString()}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error);
        setIndirimVeri(d.rows);
        setIndirimToplam(d.rows.length > 0 ? parseInt(d.rows[0].toplam_kayit || 0) : 0);
        if (d.magazalar) setIndirimMagazaOptions(d.magazalar);
      })
      .catch(e => setIndirimHata(e.message))
      .finally(() => setIndirimYukleniyor(false));
  }, [aktifSekme, indirimPage, indirimSeciliMagazalar, indirimOneriTuru, searchParamsStr]);

  useEffect(() => {
    setIndirimPage(1);
  }, [indirimSeciliMagazalar, indirimOneriTuru]);

  const pairs = validPairs || [];

  const tumKaynaklar = useMemo(
    () => [...new Set(pairs.map(p => p.kaynak_magaza))].sort(),
    [pairs]
  );
  const tumHedefler = useMemo(
    () => [...new Set(pairs.map(p => p.hedef_magaza))].sort(),
    [pairs]
  );

  const mevcutKaynaklar = useMemo(() => {
    if (!seciliHedefler || seciliHedefler.length === 0) return tumKaynaklar;
    return [...new Set(pairs.filter(p => seciliHedefler.includes(p.hedef_magaza)).map(p => p.kaynak_magaza))].sort();
  }, [pairs, seciliHedefler, tumKaynaklar]);

  const mevcutHedefler = useMemo(() => {
    if (!seciliKaynaklar || seciliKaynaklar.length === 0) return tumHedefler;
    return [...new Set(pairs.filter(p => seciliKaynaklar.includes(p.kaynak_magaza)).map(p => p.hedef_magaza))].sort();
  }, [pairs, seciliKaynaklar, tumHedefler]);

  useEffect(() => {
    const kaynakSet = new Set(tumKaynaklar);
    const hedefSet  = new Set(tumHedefler);
    const yeniKaynaklar = (seciliKaynaklar || []).filter(k => kaynakSet.has(k));
    const yeniHedefler  = (seciliHedefler  || []).filter(h => hedefSet.has(h));
    const kaynakDegisti = yeniKaynaklar.length !== (seciliKaynaklar || []).length;
    const hedefDegisti  = yeniHedefler.length  !== (seciliHedefler  || []).length;
    if (!kaynakDegisti && !hedefDegisti) return;
    const p = new URLSearchParams(searchParams.toString());
    if (yeniKaynaklar.length > 0) p.set('kaynak', yeniKaynaklar.join(','));
    else p.delete('kaynak');
    if (yeniHedefler.length > 0) p.set('hedef', yeniHedefler.join(','));
    else p.delete('hedef');
    p.delete('page');
    router.replace(`?${p.toString()}`);
  }, [tumKaynaklar, tumHedefler]);

  const handleKaynakChange = (newSelected) => {
    const p = new URLSearchParams(searchParams.toString());
    if (newSelected.length > 0) p.set('kaynak', newSelected.join(','));
    else p.delete('kaynak');
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const handleHedefChange = (newSelected) => {
    const p = new URLSearchParams(searchParams.toString());
    if (newSelected.length > 0) p.set('hedef', newSelected.join(','));
    else p.delete('hedef');
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const temizle = () => {
    const p = new URLSearchParams(searchParams.toString());
    p.delete('kaynak');
    p.delete('hedef');
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const FILTRE_ETIKETLER = { marka: 'Marka', sezon: 'Sezon', anagrup: 'Anagrup', urun_grubu: 'Ürün Grubu', urun_tipi: 'Ürün Tipi', cinsiyet: 'Cinsiyet', mevsim: 'Mevsim', kategori: 'Kategori' };

  const aktifFiltreler = useMemo(() =>
    Object.entries(FILTRE_ETIKETLER).map(([key, label]) => {
      const val = searchParams.get(key);
      if (!val) return null;
      const values = val.split(',').filter(Boolean);
      return { key, label, values };
    }).filter(Boolean),
  [searchParams]);

  const filtreKaldir = (key) => {
    const p = new URLSearchParams(searchParams.toString());
    p.delete(key);
    p.delete('page');
    router.push(`?${p.toString()}`);
  };

  const ilkRender = useRef(true);
  useEffect(() => {
    if (ilkRender.current) { ilkRender.current = false; return; }
    const timer = setTimeout(() => {
      const k = Math.max(1, Math.round(yerelKatsayi) || 2);
      const m = Math.max(1, Math.round(yerelMaks) || 3);
      const p = new URLSearchParams(searchParams.toString());
      if (k === 2) p.delete('katsayi'); else p.set('katsayi', String(k));
      if (m === 3) p.delete('maks'); else p.set('maks', String(m));
      p.delete('page');
      router.push(`?${p.toString()}`);
    }, 600);
    return () => clearTimeout(timer);
  }, [yerelKatsayi, yerelMaks]);

  const goToPage = (newPage) => {
    const p = new URLSearchParams(searchParams.toString());
    if (newPage <= 1) p.delete('page');
    else p.set('page', String(newPage));
    router.push(`?${p.toString()}`);
  };

  const btnBase = "px-3 py-2 rounded-xl text-xs font-black bg-white border border-slate-200 text-slate-600 hover:border-[#E62227] hover:text-[#E62227] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm";
  const windowStart = Math.max(1, page - 1);
  const windowEnd   = Math.min(toplamSayfa, page + 1);
  const windowPages = [];
  for (let i = windowStart; i <= windowEnd; i++) windowPages.push(i);

  const Pagination = () => (
    <div className="flex items-center gap-1.5">
      <button onClick={() => goToPage(page - 1)} disabled={page <= 1} className={btnBase}>←</button>
      {windowStart > 1 && (
        <>
          <button onClick={() => goToPage(1)} className={btnBase}>1</button>
          {windowStart > 2 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
        </>
      )}
      {windowPages.map(p => (
        <button key={p} onClick={() => goToPage(p)}
          className={`px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${p === page ? 'bg-slate-900 text-white border border-slate-900' : btnBase}`}>
          {p}
        </button>
      ))}
      {sonrakiSayfaVar && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
      <button onClick={() => goToPage(page + 1)} disabled={!sonrakiSayfaVar} className={btnBase}>→</button>
    </div>
  );

  const toggleRow = (index) => {
    if (seciliSatirlar.includes(index)) setSeciliSatirlar(seciliSatirlar.filter(i => i !== index));
    else setSeciliSatirlar([...seciliSatirlar, index]);
  };

  const filtrelenmisVeriler = (veriler || [])
    .map((islem, originalIndex) => ({ ...islem, originalIndex }))
    .filter(islem => {
      if (!islem) return false;
      if (!aramaMetni) return true;
      const search = aramaMetni.toLowerCase();
      return islem.stok_adi?.toLowerCase().includes(search) || islem.stok_kodu?.toLowerCase().includes(search);
    });

  const konsKaynaklar = useMemo(() =>
    konsKaynakOptions.length > 0
      ? konsKaynakOptions
      : [...new Set((konsVeri || []).map(r => r.kaynak_magaza))].sort(),
    [konsKaynakOptions, konsVeri]);
  const konsHedefler = useMemo(() =>
    konsHedefOptions.length > 0
      ? konsHedefOptions
      : [...new Set((konsVeri || []).map(r => r.hedef_magaza))].sort(),
    [konsHedefOptions, konsVeri]);

  const outletKaynaklar = useMemo(() =>
    outletKaynakOptions.length > 0
      ? outletKaynakOptions
      : [...new Set((outletVeri || []).map(r => r.kaynak_magaza))].sort(),
    [outletKaynakOptions, outletVeri]);
  const outletHedefler = useMemo(() =>
    outletHedefOptions.length > 0
      ? outletHedefOptions
      : [...new Set((outletVeri || []).map(r => r.hedef_magaza))].sort(),
    [outletHedefOptions, outletVeri]);

  const outletFiltreli = useMemo(() => {
    if (!outletVeri) return [];
    if (!aramaMetni) return outletVeri;
    const s = aramaMetni.toLowerCase();
    return outletVeri.filter(r =>
      r.stok_adi?.toLowerCase().includes(s) || r.stok_kodu?.toLowerCase().includes(s)
    );
  }, [outletVeri, aramaMetni]);

  const konsFiltreli = useMemo(() => {
    if (!konsVeri) return [];
    if (!aramaMetni) return konsVeri;
    const s = aramaMetni.toLowerCase();
    return konsVeri.filter(r =>
      r.stok_adi?.toLowerCase().includes(s) || r.stok_kodu?.toLowerCase().includes(s)
    );
  }, [konsVeri, aramaMetni]);

  const indirimMagazalar = useMemo(() =>
    indirimMagazaOptions.length > 0
      ? indirimMagazaOptions
      : [...new Set((indirimVeri || []).map(r => r.magaza_adi))].sort(),
    [indirimMagazaOptions, indirimVeri]);

  const indirimFiltreli = useMemo(() => {
    if (!indirimVeri) return [];
    if (!indirimArama) return indirimVeri;
    const s = indirimArama.toLowerCase();
    return indirimVeri.filter(r =>
      r.stok_adi?.toLowerCase().includes(s) || r.stok_kodu?.toLowerCase().includes(s)
    );
  }, [indirimVeri, indirimArama]);

  const tumunuSec = () => {
    const visibleIndexes = filtrelenmisVeriler.map(v => v.originalIndex);
    const allSelected = visibleIndexes.every(idx => seciliSatirlar.includes(idx));
    if (allSelected) setSeciliSatirlar(seciliSatirlar.filter(idx => !visibleIndexes.includes(idx)));
    else setSeciliSatirlar(Array.from(new Set([...seciliSatirlar, ...visibleIndexes])));
  };

  const handleFisOnayla = async () => {
    setFisKaydediliyor(true);
    try {
      const satirlar = seciliSatirlar.map(idx => {
        const islem = veriler[idx];
        return { barkod: islem.barkod, kaynak_magaza: islem.kaynak_magaza, hedef_magaza: islem.hedef_magaza, miktar: islem.onerilen_miktar };
      });
      const res = await fetch('/api/transfer-fis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ satirlar }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setShowFisModal(false);
      setSeciliSatirlar([]);
    } catch (err) {
      alert('Fiş kaydedilemedi: ' + err.message);
    } finally {
      setFisKaydediliyor(false);
    }
  };

  const handleKonsFisOnayla = async () => {
    setKonsFisKaydediliyor(true);
    try {
      const satirlar = konsSeciliSatirlar.map(idx => {
        const r = konsFiltreli[idx];
        return { barkod: r.barkod, kaynak_magaza: r.kaynak_magaza, hedef_magaza_id: r.hedef_magaza_id, miktar: r.transfer_miktar };
      });
      const res = await fetch('/api/transfer-fis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ satirlar }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setShowKonsFisModal(false);
      setKonsSeciliSatirlar([]);
    } catch (err) {
      alert('Fiş kaydedilemedi: ' + err.message);
    } finally {
      setKonsFisKaydediliyor(false);
    }
  };

  const handleOutletFisOnayla = async () => {
    setOutletFisKaydediliyor(true);
    try {
      const satirlar = outletSeciliSatirlar.map(idx => {
        const r = outletFiltreli[idx];
        return { barkod: r.barkod, kaynak_magaza: r.kaynak_magaza, hedef_magaza_id: r.hedef_magaza_id, miktar: r.onerilen_miktar };
      });
      const res = await fetch('/api/transfer-fis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ satirlar }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setShowOutletFisModal(false);
      setOutletSeciliSatirlar([]);
    } catch (err) {
      alert('Fiş kaydedilemedi: ' + err.message);
    } finally {
      setOutletFisKaydediliyor(false);
    }
  };

  const handleIndirimIndir = async () => {
    const p = new URLSearchParams();
    p.set('format', 'csv');
    if (indirimSeciliMagazalar.length > 0) p.set('magaza', indirimSeciliMagazalar.join(','));
    if (indirimOneriTuru) p.set('oneri_turu', indirimOneriTuru);
    const res = await fetch(`/api/indirim-onerileri?${p.toString()}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'indirim-onerileri.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const gecmisAc = async () => {
    setShowGecmisPanel(true);
    setGecmisYukleniyor(true);
    try {
      const res = await fetch('/api/transfer-fis');
      const data = await res.json();
      setGecmisVeriler(data.rows || []);
    } catch (err) {
      console.error(err);
    } finally {
      setGecmisYukleniyor(false);
    }
  };

  const fisDetayAc = async (fisId) => {
    if (acikFisId === fisId) { setAcikFisId(null); return; }
    setAcikFisId(fisId);
    if (fisDetaylar[fisId]) return;
    try {
      const res = await fetch(`/api/transfer-fis/${fisId}`);
      const data = await res.json();
      setFisDetaylar(prev => ({ ...prev, [fisId]: data.rows || [] }));
    } catch (err) { console.error(err); }
  };

  const satirDurumGuncelle = async (fisId, satirId, durum) => {
    const oncekiDetaylar = fisDetaylar;
    setFisDetaylar(prev => ({
      ...prev,
      [fisId]: prev[fisId].map(s => s.id === satirId ? { ...s, durum } : s),
    }));
    try {
      const res = await fetch(`/api/transfer-fis-satir/${satirId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ durum }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.yeniFisDurum && data.fisId) {
        setGecmisVeriler(prev => prev.map(f => f.id === data.fisId ? { ...f, durum: data.yeniFisDurum } : f));
      }
    } catch (err) {
      setFisDetaylar(oncekiDetaylar);
      console.error(err);
    }
  };

  const toplamTransferAdedi = seciliSatirlar.reduce((total, index) => {
    if (!veriler || !veriler[index]) return total;
    return total + Number(veriler[index].onerilen_miktar || 0);
  }, 0);

  const hasFilter = (seciliKaynaklar && seciliKaynaklar.length > 0) || (seciliHedefler && seciliHedefler.length > 0);

  const tabBtn = (sekme, label) => (
    <button
      onClick={() => setAktifSekme(sekme)}
      className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
        aktifSekme === sekme
          ? 'bg-slate-900 text-white shadow-sm'
          : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-800'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6 text-left">

      {/* TAB BUTONLARI */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          {tabBtn('oneriler', 'Transfer Önerileri')}
          {tabBtn('konsolidasyon', 'Konsolidasyon Önerileri')}
          {tabBtn('outlet', 'Outlet Önerileri')}
          {tabBtn('indirim', 'İndirim Önerileri')}
        </div>
        <button
          onClick={gecmisAc}
          className="px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all bg-white border border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-800"
        >
          Transfer Geçmişi
        </button>
      </div>

      {/* FİLTRE PANELİ */}
      {aktifSekme === 'oneriler' ? (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4 w-full">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Filtreler</span>
            {hasFilter && (
              <button onClick={temizle} className="text-[9px] font-black text-slate-400 hover:text-[#E62227] uppercase tracking-widest transition-colors">
                Temizle ×
              </button>
            )}
          </div>
          <div className="flex flex-col lg:flex-row gap-4 items-end">
          <MultiSelect
            label="Kaynak Mağaza"
            allOptions={mevcutKaynaklar}
            selected={seciliKaynaklar || []}
            onChange={handleKaynakChange}
            optionTypes={magazaTipleri}
          />
          <MultiSelect
            label="Hedef Mağaza"
            allOptions={mevcutHedefler}
            selected={seciliHedefler || []}
            onChange={handleHedefChange}
            optionTypes={magazaTipleri}
          />
          <div className="flex gap-3 shrink-0">
            <div className="flex flex-col gap-1.5 text-left w-24">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Satış × Katsayı</label>
              <input
                type="number" min="1" max="20"
                value={yerelKatsayi}
                onChange={e => setYerelKatsayi(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all text-center"
              />
            </div>
            <div className="flex flex-col gap-1.5 text-left w-24">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Satış Yok Maks</label>
              <input
                type="number" min="1" max="20"
                value={yerelMaks}
                onChange={e => setYerelMaks(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all text-center"
              />
            </div>
          </div>
          <div className="flex-1 flex flex-col gap-1.5 text-left">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Hızlı Ürün Ara</label>
            <input type="text" placeholder="Ürün adı veya kodu..." value={aramaMetni} onChange={(e) => setAramaMetni(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all shadow-inner" />
          </div>
          </div>
        </div>
      ) : aktifSekme === 'outlet' ? (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4 w-full">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Filtreler</span>
            {(outletSeciliKaynaklar.length > 0 || outletSeciliHedefler.length > 0) && (
              <button onClick={() => { setOutletSeciliKaynaklar([]); setOutletSeciliHedefler([]); }} className="text-[9px] font-black text-slate-400 hover:text-[#E62227] uppercase tracking-widest transition-colors">Temizle ×</button>
            )}
          </div>
          <div className="flex flex-col lg:flex-row gap-4 items-end">
            <MultiSelect label="Kaynak Mağaza" allOptions={outletKaynaklar} selected={outletSeciliKaynaklar} onChange={setOutletSeciliKaynaklar} optionTypes={magazaTipleri} />
            <MultiSelect label="Hedef Outlet" allOptions={outletHedefler} selected={outletSeciliHedefler} onChange={setOutletSeciliHedefler} optionTypes={magazaTipleri} />
            <div className="flex-1 flex flex-col gap-1.5 text-left">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Hızlı Ürün Ara</label>
              <input type="text" placeholder="Ürün adı veya kodu..." value={aramaMetni} onChange={(e) => setAramaMetni(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all shadow-inner" />
            </div>
          </div>
        </div>
      ) : aktifSekme === 'indirim' ? (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4 w-full">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Filtreler</span>
            {(indirimSeciliMagazalar.length > 0 || indirimOneriTuru) && (
              <button
                onClick={() => { setIndirimSeciliMagazalar([]); setIndirimOneriTuru(''); }}
                className="text-[9px] font-black text-slate-400 hover:text-[#E62227] uppercase tracking-widest transition-colors"
              >
                Temizle ×
              </button>
            )}
          </div>
          <div className="flex flex-col lg:flex-row gap-4 items-end">
            <MultiSelect
              label="Mağaza"
              allOptions={indirimMagazalar}
              selected={indirimSeciliMagazalar}
              onChange={setIndirimSeciliMagazalar}
              optionTypes={magazaTipleri}
            />
            <div className="flex flex-col gap-1.5 text-left">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Öneri Türü</label>
              <select
                value={indirimOneriTuru}
                onChange={e => setIndirimOneriTuru(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all cursor-pointer"
              >
                <option value="">Tümü</option>
                <option value="uygulanabilir">İndirim Uygulanabilir</option>
                <option value="arttirabilir">İndirim Arttırılabilir</option>
              </select>
            </div>
            <div className="flex-1 flex flex-col gap-1.5 text-left">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Hızlı Ürün Ara</label>
              <input type="text" placeholder="Ürün adı veya kodu..." value={indirimArama} onChange={e => setIndirimArama(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all shadow-inner" />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4 w-full">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Filtreler</span>
            {(konsSeciliKaynaklar.length > 0 || konsSeciliHedefler.length > 0) && (
              <button
                onClick={() => { setKonsSeciliKaynaklar([]); setKonsSeciliHedefler([]); }}
                className="text-[9px] font-black text-slate-400 hover:text-[#E62227] uppercase tracking-widest transition-colors"
              >
                Temizle ×
              </button>
            )}
          </div>
          <div className="flex flex-col lg:flex-row gap-4 items-end">
          <MultiSelect
            label="Kaynak Mağaza"
            allOptions={konsKaynaklar}
            selected={konsSeciliKaynaklar}
            onChange={setKonsSeciliKaynaklar}
            optionTypes={magazaTipleri}
          />
          <MultiSelect
            label="Hedef Mağaza"
            allOptions={konsHedefler}
            selected={konsSeciliHedefler}
            onChange={setKonsSeciliHedefler}
            optionTypes={magazaTipleri}
          />
          <div className="flex-1 flex flex-col gap-1.5 text-left">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Hızlı Ürün Ara</label>
            <input type="text" placeholder="Ürün adı veya kodu..." value={aramaMetni} onChange={(e) => setAramaMetni(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold outline-none focus:border-[#E62227] transition-all shadow-inner" />
          </div>
          </div>
        </div>
      )}

      {/* AKTİF FİLTRELER */}
      {aktifFiltreler.length > 0 && (
        <div className="bg-white px-5 py-3 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-2 items-center">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest shrink-0">Aktif Filtreler:</span>
          {aktifFiltreler.map(({ key, label, values }) => (
            <button
              key={key}
              onClick={() => filtreKaldir(key)}
              className="flex items-center gap-1.5 bg-slate-900 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded-lg hover:bg-[#E62227] transition-all"
            >
              <span>{label}: {values.length === 1 ? values[0] : `${values.length} seçili`}</span>
              <span className="opacity-50 text-xs">×</span>
            </button>
          ))}
        </div>
      )}

      {/* ─── TRANSFER ÖNERİLERİ TAB ─── */}
      {aktifSekme === 'oneriler' && (
        <>
          {/* AKSİYON ÇUBUĞU */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex justify-between items-center flex-wrap gap-4">
            <div className="flex flex-wrap gap-4">
              <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">
                  {aramaMetni ? 'Arama Sonucu' : 'Toplam Öneri'}
                </span>
                <span className="block text-lg font-black text-slate-800">
                  {aramaMetni ? filtrelenmisVeriler.length : (toplamKayit !== null ? toplamKayit.toLocaleString('tr-TR') : '...')}
                </span>
              </div>
              {!aramaMetni && (
                <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                  <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Bu Sayfada</span>
                  <span className="block text-lg font-black text-slate-800">{filtrelenmisVeriler.length}</span>
                </div>
              )}
              <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Seçilen</span>
                <span className="block text-lg font-black text-slate-800">{seciliSatirlar.length}</span>
              </div>
              <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Toplam Sevk</span>
                <span className="block text-lg font-black text-[#E62227]">{toplamTransferAdedi}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 ml-auto flex-wrap">
              <Pagination />
              <button
                onClick={() => setShowFisModal(true)}
                disabled={seciliSatirlar.length === 0}
                className={`px-8 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg ${seciliSatirlar.length > 0 ? 'bg-[#E62227] text-white hover:bg-red-700' : 'bg-slate-100 text-slate-400'}`}
              >
                Transfer Fişi Oluştur
              </button>
            </div>
          </div>

          {/* TABLO */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden w-full">
            <div className="w-full">
              <table className="w-full text-left border-collapse table-auto">
                <thead>
                  <tr className="bg-slate-900 text-white text-[8px] xl:text-[9px] uppercase tracking-widest leading-tight">
                    <th className="px-2 py-3 text-center w-8 cursor-pointer hover:text-rose-300 transition-colors" onClick={tumunuSec} title="Tümünü Seç / Kaldır">SEÇ</th>
                    <th className="px-2 py-3 font-black border-r border-slate-700/50">Ürün Kodu</th>
                    <th className="px-2 py-3 font-black">Ürün Adı</th>
                    <th className="px-2 py-3 font-black">Marka</th>
                    <th className="px-2 py-3 font-black">Sezon</th>
                    <th className="px-2 py-3 font-black">Renk</th>
                    <th className="px-2 py-3 font-black">Cinsiyet</th>
                    <th className="px-2 py-3 font-black">Anagrup</th>
                    <th className="px-2 py-3 font-black">Spor</th>
                    <th className="px-2 py-3 font-black">Grup</th>
                    <th className="px-2 py-3 font-black">Mevsim</th>
                    <th className="px-2 py-3 font-black">Bölüm</th>
                    <th className="px-2 py-3 font-black text-center">Beden</th>
                    <th className="px-2 py-3 font-black text-center">Transfer Rotası</th>
                    <th className="px-2 py-3 font-black text-center">Öneri</th>
                    <th className="px-2 py-3 font-black text-center">Kaynak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtrelenmisVeriler.map((islem) => {
                    const isSelected = seciliSatirlar.includes(islem.originalIndex);

                    return (
                      <tr key={islem.originalIndex} onClick={() => toggleRow(islem.originalIndex)} className={`transition-colors cursor-pointer group ${isSelected ? 'bg-rose-50/50' : 'hover:bg-slate-50'}`}>

                        <td className="px-2 py-3 text-center align-middle border-r border-slate-100">
                          <div className={`w-4 h-4 mx-auto rounded border-2 transition-all ${isSelected ? 'bg-[#E62227] border-[#E62227]' : 'border-slate-300 group-hover:border-slate-400'}`}>
                            {isSelected && <svg className="w-3 h-3 text-white mx-auto mt-[1px]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                          </div>
                        </td>

                        <td className={`px-2 py-3 align-middle border-r border-slate-100 transition-colors ${isSelected ? 'bg-rose-50' : 'bg-slate-50/50 group-hover:bg-white'}`}>
                          <span className="text-[10px] xl:text-[11px] font-black text-[#E62227] uppercase tracking-tighter whitespace-nowrap">
                            {islem.stok_kodu}
                          </span>
                        </td>

                        <td className="px-2 py-3 align-middle">
                          <div className="flex flex-col gap-1 w-full max-w-[150px]">
                            {(() => {
                              const n = parseFloat(islem.indirim_orani);
                              if (!n || n === 0) return null;
                              const pct = n < 1 ? Math.round(n * 100) : Math.round(n);
                              return (
                                <span className="w-fit bg-rose-100 text-[#E62227] text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-rose-200">
                                  %{pct} İNDİRİM
                                </span>
                              );
                            })()}
                            <span className="text-[10px] xl:text-xs font-black text-slate-800 uppercase break-words leading-snug" title={islem.stok_adi}>
                              {islem.stok_adi}
                            </span>
                          </div>
                        </td>

                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.marka_adi || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.sezon || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.renk || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.cinsiyet || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.anagrup || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.spor_kategorisi || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.urun_grubu || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-words">{islem.mevsim || '-'}</td>
                        <td className="px-2 py-3 text-[9px] font-bold text-slate-600 uppercase align-middle break-normal min-w-[80px]">{islem.urun_tipi || '-'}</td>

                        <td className="px-2 py-3 text-center align-middle">
                          <span className="text-[10px] xl:text-xs font-black text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 whitespace-nowrap">
                            {islem.beden}
                          </span>
                        </td>

                        <td className="px-2 py-3 text-center align-middle">
                          {(() => {
                            const isDepo = islem.kaynak_tipi?.toUpperCase().includes('DEPO') || islem.kaynak_magaza?.toUpperCase().includes('MERKEZ') || islem.kaynak_magaza?.toUpperCase().includes('DEPO');
                            const isOutlet = magazaTipleri?.[islem.hedef_magaza]?.toUpperCase().includes('OUTLET') || islem.hedef_magaza?.toUpperCase().includes('OUTLET');
                            const label = isDepo ? 'Depodan Mağazaya' : isOutlet ? 'Mağazadan Outlete' : 'Mağazalar Arası';
                            const cls = isDepo ? 'bg-amber-100 text-amber-700' : isOutlet ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-700';
                            return <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded tracking-widest mb-1 block w-fit mx-auto ${cls}`}>{label}</span>;
                          })()}
                          <div className="flex flex-col items-center justify-center text-[9px] font-black uppercase text-slate-500 leading-tight">
                            <span className="break-words">{islem.kaynak_magaza}</span>
                            {magazaTipleri?.[islem.kaynak_magaza] && <span className="text-[7px] font-bold text-slate-400 normal-case">{magazaTipleri[islem.kaynak_magaza]}</span>}
                            <span className="text-slate-300 rotate-90 my-0.5">→</span>
                            <span className="text-[#E62227] break-words">{islem.hedef_magaza}</span>
                            {magazaTipleri?.[islem.hedef_magaza] && <span className="text-[7px] font-bold text-rose-400 normal-case">{magazaTipleri[islem.hedef_magaza]}</span>}
                          </div>
                        </td>

                        <td className="px-2 py-3 text-center align-middle font-black text-base text-[#E62227]">
                          {Math.round(islem.onerilen_miktar)}
                        </td>

                        <td className="px-2 py-3 text-center align-middle text-[10px] font-bold text-slate-400">
                          {Math.round(islem.kaynak_stok)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {toplamSayfa > 1 && (
            <div className="flex justify-end">
              <Pagination />
            </div>
          )}

          {/* FİŞ MODALI */}
          {showFisModal && (
            <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4 transition-opacity" onClick={() => setShowFisModal(false)}>
              <div className="bg-white rounded-[2rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="bg-slate-900 px-8 py-6 flex justify-between items-center shrink-0">
                  <div className="text-left">
                    <h2 className="text-xl font-black text-white uppercase tracking-widest text-[14px] text-left">Akıllı Transfer Fişi</h2>
                    <p className="text-slate-400 text-[10px] font-bold tracking-widest mt-1 uppercase text-left">Lojistik Sevk Emri</p>
                  </div>
                  <button onClick={() => setShowFisModal(false)} className="text-slate-400 hover:text-white transition-colors p-1"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg></button>
                </div>
                <div className="p-8 bg-slate-50 overflow-y-auto flex-1 text-left">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-sm relative">
                    <div className="absolute top-0 left-0 right-0 flex justify-around overflow-hidden h-2 -mt-1 opacity-20">{[...Array(20)].map((_, i) => <div key={i} className="w-3 h-3 bg-slate-50 rounded-full"></div>)}</div>
                    <div className="text-center border-b border-dashed border-slate-300 pb-6 mb-6">
                      <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Sporthink Lojistik</h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-2">{new Date().toLocaleString('tr-TR')}</p>
                    </div>
                    <div className="grid grid-cols-12 gap-4 border-b border-slate-100 pb-2 mb-4 px-2 text-left">
                      <div className="col-span-6 text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Ürün ve Beden</div>
                      <div className="col-span-2 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">Miktar</div>
                      <div className="col-span-4 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">Transfer Rotası</div>
                    </div>
                    <div className="space-y-3">
                      {seciliSatirlar.map(index => {
                        const islem = veriler[index];
                        if (!islem) return null;
                        return (
                          <div key={index} className="grid grid-cols-12 gap-4 items-center border-b border-slate-50 pb-3 px-2">
                            <div className="col-span-6 flex flex-col text-left">
                              <span className="font-bold text-slate-800 uppercase text-[11px] truncate text-left">{islem.stok_adi}</span>
                              <div className="flex gap-2 text-left mt-1">
                                <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{islem.stok_kodu}</span>
                                <span className="text-[9px] font-black text-[#E62227] border border-red-200 px-1.5 py-0.5 rounded">BDN: {islem.beden}</span>
                              </div>
                            </div>
                            <div className="col-span-2 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span className="text-[14px] font-black text-slate-800">{Math.round(islem.onerilen_miktar)}</span>
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">ADET</span>
                              </div>
                            </div>
                            <div className="col-span-4 flex items-center justify-center gap-2">
                              <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[9px] font-black uppercase min-w-[50px] text-center">{islem.kaynak_magaza}</span>
                              <span className="text-slate-300">→</span>
                              <span className="bg-[#E62227] text-white px-2 py-1 rounded text-[9px] font-black uppercase min-w-[50px] text-center shadow-sm">{islem.hedef_magaza}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-8 pt-6 flex justify-between items-end border-t border-dashed border-slate-300">
                      <div className="flex flex-col gap-1 text-left">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Toplam Sevk:</span>
                        <span className="text-[10px] font-bold text-slate-300 uppercase text-left">{seciliSatirlar.length} KALEM</span>
                      </div>
                      <p className="text-3xl font-black text-slate-800">{toplamTransferAdedi} <span className="text-sm font-bold text-slate-400 uppercase">ADET</span></p>
                    </div>
                  </div>
                </div>
                <div className="px-8 py-5 bg-white border-t flex justify-end gap-4 shrink-0">
                  <button onClick={() => setShowFisModal(false)} className="px-6 py-3 rounded-xl font-black text-xs uppercase text-slate-500 hover:bg-slate-100 transition-colors">İptal</button>
                  <button onClick={handleFisOnayla} disabled={fisKaydediliyor} className="px-8 py-3 rounded-xl font-black text-xs uppercase bg-[#E62227] text-white hover:bg-red-700 shadow-lg disabled:opacity-60">{fisKaydediliyor ? 'Kaydediliyor...' : 'Onayla ve Kes'}</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ─── KONSOLİDASYON TAB ─── */}
      {aktifSekme === 'konsolidasyon' && (
        <>
          {konsYukleniyor && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-16 text-center">
              <svg className="w-8 h-8 animate-spin text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hesaplanıyor...</p>
            </div>
          )}

          {konsHata && (
            <div className="bg-rose-50 p-6 rounded-xl border-2 border-rose-200 text-rose-600 font-bold text-sm">{konsHata}</div>
          )}

          {!konsYukleniyor && !konsHata && konsVeri !== null && (
            <>
              {/* STATS */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex justify-between items-center flex-wrap gap-4">
                <div className="flex flex-wrap gap-4">
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Toplam Öneri</span>
                    <span className="block text-lg font-black text-slate-800">{konsToplam.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Bu Sayfada</span>
                    <span className="block text-lg font-black text-slate-800">{konsFiltreli.length.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="bg-amber-50 px-4 py-2 rounded-xl text-center border border-amber-100">
                    <span className="block text-[9px] font-black text-amber-500 uppercase tracking-widest text-left">Etkilenen Ürün</span>
                    <span className="block text-lg font-black text-amber-700">
                      {new Set(konsFiltreli.map(r => r.stok_kodu)).size}
                    </span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Seçilen</span>
                    <span className="block text-lg font-black text-slate-800">{konsSeciliSatirlar.length}</span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Seçilen Sevk</span>
                    <span className="block text-lg font-black text-[#E62227]">
                      {konsSeciliSatirlar.reduce((s, i) => s + Number(konsFiltreli[i]?.transfer_miktar || 0), 0)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowKonsFisModal(true)}
                  disabled={konsSeciliSatirlar.length === 0}
                  className={`px-8 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg ${konsSeciliSatirlar.length > 0 ? 'bg-[#E62227] text-white hover:bg-red-700' : 'bg-slate-100 text-slate-400'}`}
                >
                  Transfer Fişi Oluştur
                </button>
              </div>

              {/* KONSOLİDASYON TABLOSU */}
              {konsFiltreli.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-16 text-center">
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Konsolidasyon önerisi bulunamadı</p>
                  <p className="text-[10px] text-slate-400 mt-2">Tüm mağazalarda aynı anda kırık olan ve en az 2 mağazada stoğu bulunan ürün yok.</p>
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm w-full">
                  <div className="w-full">
                    <table className="w-full text-left border-collapse table-fixed">
                      <colgroup>
                        <col style={{width:'2.5%'}} />
                        <col style={{width:'7%'}} />
                        <col style={{width:'11%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'3%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'5%'}} />
                        <col style={{width:'5.5%'}} />
                        <col style={{width:'2.5%'}} />
                        <col style={{width:'8%'}} />
                        <col style={{width:'3%'}} />
                        <col style={{width:'12%'}} />
                        <col style={{width:'3%'}} />
                        <col style={{width:'4.5%'}} />
                        <col style={{width:'5%'}} />
                      </colgroup>
                      <thead>
                        <tr className="bg-slate-900 text-white text-[8px] xl:text-[9px] uppercase tracking-widest leading-tight">
                          <th className="px-2 py-3 whitespace-nowrap text-center cursor-pointer hover:text-rose-300 transition-colors" onClick={() => {
                            const allIdx = konsFiltreli.map((_, i) => i);
                            const allSec = allIdx.every(i => konsSeciliSatirlar.includes(i));
                            setKonsSeciliSatirlar(allSec ? [] : allIdx);
                          }} title="Tümünü Seç / Kaldır">SEÇ</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black border-r border-slate-700/50">Ürün Kodu</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Ürün Adı</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Marka</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Sezon</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Renk</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Cinsiyet</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Anagrup</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Spor</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Grup</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Mevsim</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Bölüm</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Beden</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Transfer Rotası</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Öneri</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Hedef Satış</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Bulunurluk %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {konsFiltreli.map((r, i) => {
                          const isKonsSec = konsSeciliSatirlar.includes(i);
                          const bulunurluk = Number(r.sonrasi_bulunurluk || 0);
                          const bulunurlukRenk = bulunurluk >= 75 ? 'text-emerald-600 bg-emerald-50' : bulunurluk >= 50 ? 'text-amber-600 bg-amber-50' : 'text-rose-600 bg-rose-50';

                          return (
                            <tr key={i} onClick={() => setKonsSeciliSatirlar(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])} className={`transition-colors cursor-pointer group ${isKonsSec ? 'bg-rose-50/50' : 'hover:bg-slate-50'}`}>

                              <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle border-r border-slate-100">
                                <div className={`w-4 h-4 mx-auto rounded border-2 transition-all ${isKonsSec ? 'bg-[#E62227] border-[#E62227]' : 'border-slate-300 group-hover:border-slate-400'}`}>
                                  {isKonsSec && <svg className="w-3 h-3 text-white mx-auto mt-[1px]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                                </div>
                              </td>

                              <td className={`px-2 py-3 whitespace-normal break-normal align-middle border-r border-slate-100 transition-colors ${isKonsSec ? 'bg-rose-50' : 'bg-slate-50/50 group-hover:bg-white'}`}>
                                <span className="text-[10px] xl:text-[11px] font-black text-[#E62227] uppercase tracking-tighter whitespace-nowrap">
                                  {r.stok_kodu}
                                </span>
                              </td>

                              <td className="px-2 py-3 whitespace-normal break-normal align-middle">
                                <div className="flex flex-col gap-1 w-full max-w-[150px]">
                                  {(() => {
                                    const n = parseFloat(r.indirim_orani);
                                    if (!n || n === 0) return null;
                                    const pct = n < 1 ? Math.round(n * 100) : Math.round(n);
                                    return (
                                      <span className="w-fit bg-rose-100 text-[#E62227] text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-rose-200">
                                        %{pct} İNDİRİM
                                      </span>
                                    );
                                  })()}
                                  <span className="text-[10px] xl:text-xs font-black text-slate-800 uppercase break-normal leading-snug" title={r.stok_adi}>
                                    {r.stok_adi}
                                  </span>
                                </div>
                              </td>

                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.marka_adi || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.sezon || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.renk || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.cinsiyet || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.anagrup || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.spor_kategorisi || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.urun_grubu || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.mevsim || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal min-w-[80px]">{r.urun_tipi || '-'}</td>

                              <td className="px-2 py-3 whitespace-nowrap text-center align-middle">
                                <span className="text-[10px] xl:text-xs font-black text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 whitespace-nowrap">
                                  {r.beden}
                                </span>
                              </td>

                              <td className="px-2 py-3 whitespace-normal text-center align-middle">
                                {(() => {
                                  const isDepo = r.kaynak_magaza?.toUpperCase().includes('DEPO') || r.kaynak_magaza?.toUpperCase().includes('MERKEZ');
                                  const isOutlet = magazaTipleri?.[r.hedef_magaza]?.toUpperCase().includes('OUTLET') || r.hedef_magaza?.toUpperCase().includes('OUTLET');
                                  const label = isDepo ? 'Depodan Mağazaya' : isOutlet ? 'Mağazadan Outlete' : 'Mağazalar Arası';
                                  const cls = isDepo ? 'bg-amber-100 text-amber-700' : isOutlet ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-700';
                                  return <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded tracking-widest mb-1 block w-fit mx-auto ${cls}`}>{label}</span>;
                                })()}
                                <div className="flex flex-col items-center justify-center text-[9px] font-black uppercase text-slate-500 leading-tight">
                                  <span className="break-normal">{r.kaynak_magaza}</span>
                                  {magazaTipleri?.[r.kaynak_magaza] && <span className="text-[7px] font-bold text-slate-400 normal-case">{magazaTipleri[r.kaynak_magaza]}</span>}
                                  <span className="text-slate-300 rotate-90 my-0.5">→</span>
                                  <span className="text-[#E62227] break-normal">{r.hedef_magaza}</span>
                                  {magazaTipleri?.[r.hedef_magaza] && <span className="text-[7px] font-bold text-rose-400 normal-case">{magazaTipleri[r.hedef_magaza]}</span>}
                                </div>
                              </td>

                              <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle font-black text-base text-[#E62227]">
                                {Math.round(r.transfer_miktar)}
                              </td>

                              <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle text-[10px] font-bold text-slate-400">
                                {r.hedef_satis > 0 ? `${Math.floor(r.hedef_satis)} adet` : '—'}
                              </td>

                              <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle overflow-hidden">
                                <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${bulunurlukRenk}`}>
                                  %{bulunurluk}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* KONSOLIDASYON SAYFALAMA */}
              {konsToplam > 100 && (() => {
                const konsTotalSayfa = Math.ceil(konsToplam / 100);
                const kStart = Math.max(1, konsPage - 1);
                const kEnd   = Math.min(konsTotalSayfa, konsPage + 1);
                const kPages = [];
                for (let i = kStart; i <= kEnd; i++) kPages.push(i);
                return (
                  <div className="flex justify-end">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setKonsPage(p => Math.max(1, p - 1))} disabled={konsPage <= 1} className={btnBase}>←</button>
                      {kStart > 1 && (
                        <>
                          <button onClick={() => setKonsPage(1)} className={btnBase}>1</button>
                          {kStart > 2 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                        </>
                      )}
                      {kPages.map(p => (
                        <button key={p} onClick={() => setKonsPage(p)}
                          className={`px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${p === konsPage ? 'bg-slate-900 text-white border border-slate-900' : btnBase}`}>
                          {p}
                        </button>
                      ))}
                      {konsPage < konsTotalSayfa && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                      <button onClick={() => setKonsPage(p => Math.min(konsTotalSayfa, p + 1))} disabled={konsPage >= konsTotalSayfa} className={btnBase}>→</button>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
          {/* KONSOLİDASYON FİŞ MODALI */}
          {showKonsFisModal && (
            <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4" onClick={() => setShowKonsFisModal(false)}>
              <div className="bg-white rounded-[2rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="bg-slate-900 px-8 py-6 flex justify-between items-center shrink-0">
                  <div className="text-left">
                    <h2 className="text-xl font-black text-white uppercase tracking-widest text-[14px]">Konsolidasyon Transfer Fişi</h2>
                    <p className="text-slate-400 text-[10px] font-bold tracking-widest mt-1 uppercase">Stok Birleştirme Emri</p>
                  </div>
                  <button onClick={() => setShowKonsFisModal(false)} className="text-slate-400 hover:text-white transition-colors p-1">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>
                <div className="p-8 bg-slate-50 overflow-y-auto flex-1 text-left">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-sm relative">
                    <div className="text-center border-b border-dashed border-slate-300 pb-6 mb-6">
                      <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Sporthink Lojistik</h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-2">{new Date().toLocaleString('tr-TR')}</p>
                    </div>
                    <div className="grid grid-cols-12 gap-4 border-b border-slate-100 pb-2 mb-4 px-2">
                      <div className="col-span-6 text-[9px] font-black text-slate-400 uppercase tracking-widest">Ürün ve Beden</div>
                      <div className="col-span-2 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">Miktar</div>
                      <div className="col-span-4 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">Transfer Rotası</div>
                    </div>
                    <div className="space-y-3">
                      {konsSeciliSatirlar.map(idx => {
                        const r = konsFiltreli[idx];
                        if (!r) return null;
                        return (
                          <div key={idx} className="grid grid-cols-12 gap-4 items-center border-b border-slate-50 pb-3 px-2">
                            <div className="col-span-6 flex flex-col text-left">
                              <span className="font-bold text-slate-800 uppercase text-[11px] truncate">{r.stok_adi}</span>
                              <div className="flex gap-2 mt-1">
                                <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{r.stok_kodu}</span>
                                <span className="text-[9px] font-black text-[#E62227] border border-red-200 px-1.5 py-0.5 rounded">BDN: {r.beden}</span>
                              </div>
                            </div>
                            <div className="col-span-2 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span className="text-[14px] font-black text-slate-800">{r.transfer_miktar}</span>
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">ADET</span>
                              </div>
                            </div>
                            <div className="col-span-4 flex items-center justify-center gap-2">
                              <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[9px] font-black uppercase min-w-[50px] text-center">{r.kaynak_magaza}</span>
                              <span className="text-slate-300">→</span>
                              <span className="bg-[#E62227] text-white px-2 py-1 rounded text-[9px] font-black uppercase min-w-[50px] text-center shadow-sm">{r.hedef_magaza}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-8 pt-6 flex justify-between items-end border-t border-dashed border-slate-300">
                      <div className="flex flex-col gap-1 text-left">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Toplam Sevk:</span>
                        <span className="text-[10px] font-bold text-slate-300 uppercase">{konsSeciliSatirlar.length} KALEM</span>
                      </div>
                      <p className="text-3xl font-black text-slate-800">
                        {konsSeciliSatirlar.reduce((s, i) => s + Number(konsFiltreli[i]?.transfer_miktar || 0), 0)}{' '}
                        <span className="text-sm font-bold text-slate-400 uppercase">ADET</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="px-8 py-5 bg-white border-t flex justify-end gap-4 shrink-0">
                  <button onClick={() => setShowKonsFisModal(false)} className="px-6 py-3 rounded-xl font-black text-xs uppercase text-slate-500 hover:bg-slate-100 transition-colors">İptal</button>
                  <button onClick={handleKonsFisOnayla} disabled={konsFisKaydediliyor} className="px-8 py-3 rounded-xl font-black text-xs uppercase bg-[#E62227] text-white hover:bg-red-700 shadow-lg disabled:opacity-60">{konsFisKaydediliyor ? 'Kaydediliyor...' : 'Onayla ve Kes'}</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ─── OUTLET TAB ─── */}
      {aktifSekme === 'outlet' && (
        <>
          {outletYukleniyor && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-16 text-center">
              <svg className="w-8 h-8 animate-spin text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hesaplanıyor...</p>
            </div>
          )}

          {outletHata && (
            <div className="bg-rose-50 p-6 rounded-xl border-2 border-rose-200 text-rose-600 font-bold text-sm">{outletHata}</div>
          )}

          {!outletYukleniyor && !outletHata && outletVeri !== null && (
            <>
              {/* İstatistik + aksiyon çubuğu */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex justify-between items-center flex-wrap gap-4">
                <div className="flex flex-wrap gap-4">
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Toplam Ürün</span>
                    <span className="block text-lg font-black text-slate-800">{outletToplam.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Bu Sayfada</span>
                    <span className="block text-lg font-black text-slate-800">{outletFiltreli.length.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Seçilen</span>
                    <span className="block text-lg font-black text-slate-800">{outletSeciliSatirlar.length}</span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Seçilen Sevk</span>
                    <span className="block text-lg font-black text-[#E62227]">
                      {outletSeciliSatirlar.reduce((s, i) => s + Number(outletFiltreli[i]?.onerilen_miktar || 0), 0)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => outletSeciliSatirlar.length > 0 && setShowOutletFisModal(true)}
                  disabled={outletSeciliSatirlar.length === 0}
                  className={`px-8 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg ${outletSeciliSatirlar.length > 0 ? 'bg-[#E62227] text-white hover:bg-red-700' : 'bg-slate-100 text-slate-400'}`}
                >
                  Transfer Fişi Oluştur
                </button>
              </div>

              {/* Tablo */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm w-full">
                <div className="w-full">
                  <table className="w-full text-left border-collapse table-fixed">
                    <colgroup>
                      <col style={{width:'2.5%'}} />
                      <col style={{width:'7%'}} />
                      <col style={{width:'11%'}} />
                      <col style={{width:'4%'}} />
                      <col style={{width:'3%'}} />
                      <col style={{width:'4%'}} />
                      <col style={{width:'4%'}} />
                      <col style={{width:'4%'}} />
                      <col style={{width:'5%'}} />
                      <col style={{width:'5.5%'}} />
                      <col style={{width:'2.5%'}} />
                      <col style={{width:'8%'}} />
                      <col style={{width:'3%'}} />
                      <col style={{width:'12%'}} />
                      <col style={{width:'3%'}} />
                    </colgroup>
                    <thead>
                      <tr className="bg-slate-900 text-white text-[8px] xl:text-[9px] uppercase tracking-widest leading-tight">
                        <th className="px-2 py-3 whitespace-nowrap text-center cursor-pointer hover:text-rose-300 transition-colors"
                          onClick={() => setOutletSeciliSatirlar(
                            outletSeciliSatirlar.length === outletFiltreli.length ? [] : outletFiltreli.map((_, i) => i)
                          )}
                          title="Tümünü Seç / Kaldır">SEÇ</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black border-r border-slate-700/50">Ürün Kodu</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Ürün Adı</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Marka</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Sezon</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Renk</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Cinsiyet</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Anagrup</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Spor</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Grup</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Mevsim</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black">Bölüm</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black text-center">Beden</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black text-center">Transfer Rotası</th>
                        <th className="px-2 py-3 whitespace-nowrap font-black text-center">Öneri</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {outletFiltreli.map((r, idx) => {
                        const secili = outletSeciliSatirlar.includes(idx);
                        const isDepo = r.kaynak_tipi?.toUpperCase().includes('DEPO') || r.kaynak_magaza?.toUpperCase().includes('MERKEZ');
                        const rotaLabel = isDepo ? 'Depodan Outlete' : 'Mağazadan Outlete';
                        const rotaCls   = isDepo ? 'bg-amber-100 text-amber-700' : 'bg-purple-100 text-purple-700';
                        return (
                          <tr key={idx} onClick={() => setOutletSeciliSatirlar(prev => prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx])} className={`transition-colors cursor-pointer group ${secili ? 'bg-rose-50/50' : 'hover:bg-slate-50'}`}>

                            <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle border-r border-slate-100">
                              <div className={`w-4 h-4 mx-auto rounded border-2 transition-all ${secili ? 'bg-[#E62227] border-[#E62227]' : 'border-slate-300 group-hover:border-slate-400'}`}>
                                {secili && <svg className="w-3 h-3 text-white mx-auto mt-[1px]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path></svg>}
                              </div>
                            </td>

                            <td className={`px-2 py-3 whitespace-normal break-normal align-middle border-r border-slate-100 transition-colors ${secili ? 'bg-rose-50' : 'bg-slate-50/50 group-hover:bg-white'}`}>
                              <span className="text-[10px] xl:text-[11px] font-black text-[#E62227] uppercase tracking-tighter whitespace-nowrap">
                                {r.stok_kodu}
                              </span>
                            </td>

                            <td className="px-2 py-3 whitespace-normal break-normal align-middle">
                              <div className="flex flex-col gap-1 w-full max-w-[150px]">
                                {(() => {
                                  const n = parseFloat(r.indirim_orani);
                                  if (!n || n === 0) return null;
                                  const pct = n < 1 ? Math.round(n * 100) : Math.round(n);
                                  return (
                                    <span className="w-fit bg-rose-100 text-[#E62227] text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-rose-200">
                                      %{pct} İNDİRİM
                                    </span>
                                  );
                                })()}
                                <span className="text-[10px] xl:text-xs font-black text-slate-800 uppercase break-normal leading-snug" title={r.stok_adi}>
                                  {r.stok_adi}
                                </span>
                              </div>
                            </td>

                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.marka_adi || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.sezon || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.renk || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.cinsiyet || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.anagrup || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.spor_kategorisi || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.urun_grubu || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.mevsim || '-'}</td>
                            <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal min-w-[80px]">{r.urun_tipi || '-'}</td>

                            <td className="px-2 py-3 whitespace-nowrap text-center align-middle">
                              <span className="text-[10px] xl:text-xs font-black text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 whitespace-nowrap">
                                {r.beden}
                              </span>
                            </td>

                            <td className="px-2 py-3 whitespace-normal text-center align-middle">
                              <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded tracking-widest mb-1 block w-fit mx-auto ${rotaCls}`}>{rotaLabel}</span>
                              <div className="flex flex-col items-center justify-center text-[9px] font-black uppercase text-slate-500 leading-tight">
                                <span className="break-normal">{r.kaynak_magaza}</span>
                                {magazaTipleri?.[r.kaynak_magaza] && <span className="text-[7px] font-bold text-slate-400 normal-case">{magazaTipleri[r.kaynak_magaza]}</span>}
                                <span className="text-slate-300 rotate-90 my-0.5">→</span>
                                <span className="text-[#E62227] break-normal">{r.hedef_magaza}</span>
                                {magazaTipleri?.[r.hedef_magaza] && <span className="text-[7px] font-bold text-rose-400 normal-case">{magazaTipleri[r.hedef_magaza]}</span>}
                              </div>
                            </td>

                            <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle font-black text-base text-[#E62227]">
                              {Math.floor(r.onerilen_miktar)}
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* OUTLET SAYFALAMA */}
              {outletToplam > 100 && (() => {
                const outletTotalSayfa = Math.ceil(outletToplam / 100);
                const oStart = Math.max(1, outletPage - 1);
                const oEnd   = Math.min(outletTotalSayfa, outletPage + 1);
                const oPages = [];
                for (let i = oStart; i <= oEnd; i++) oPages.push(i);
                return (
                  <div className="flex justify-end">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setOutletPage(p => Math.max(1, p - 1))} disabled={outletPage <= 1} className={btnBase}>←</button>
                      {oStart > 1 && (
                        <>
                          <button onClick={() => setOutletPage(1)} className={btnBase}>1</button>
                          {oStart > 2 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                        </>
                      )}
                      {oPages.map(p => (
                        <button key={p} onClick={() => setOutletPage(p)}
                          className={`px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${p === outletPage ? 'bg-slate-900 text-white border border-slate-900' : btnBase}`}>
                          {p}
                        </button>
                      ))}
                      {outletPage < outletTotalSayfa && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                      <button onClick={() => setOutletPage(p => Math.min(outletTotalSayfa, p + 1))} disabled={outletPage >= outletTotalSayfa} className={btnBase}>→</button>
                    </div>
                  </div>
                );
              })()}
            </>
          )}

          {/* OUTLET FİŞ MODALI */}
          {showOutletFisModal && (
            <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4" onClick={() => setShowOutletFisModal(false)}>
              <div className="bg-white rounded-[2rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="bg-slate-900 px-8 py-6 flex justify-between items-center shrink-0">
                  <div className="text-left">
                    <h2 className="text-xl font-black text-white uppercase tracking-widest text-[14px]">Outlet Transfer Fişi</h2>
                    <p className="text-slate-400 text-[10px] font-bold tracking-widest mt-1 uppercase">Outlet Sevk Emri</p>
                  </div>
                  <button onClick={() => setShowOutletFisModal(false)} className="text-slate-400 hover:text-white transition-colors p-1">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>
                <div className="p-8 bg-slate-50 overflow-y-auto flex-1 text-left">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-sm">
                    <div className="text-center border-b border-dashed border-slate-300 pb-6 mb-6">
                      <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest">Sporthink Lojistik</h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-2">{new Date().toLocaleString('tr-TR')}</p>
                    </div>
                    <div className="grid grid-cols-12 gap-4 border-b border-slate-100 pb-2 mb-4 px-2">
                      <div className="col-span-6 text-[9px] font-black text-slate-400 uppercase tracking-widest">Ürün ve Beden</div>
                      <div className="col-span-2 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">Miktar</div>
                      <div className="col-span-4 text-center text-[9px] font-black text-slate-400 uppercase tracking-widest">Transfer Rotası</div>
                    </div>
                    <div className="space-y-3">
                      {outletSeciliSatirlar.map(idx => {
                        const r = outletFiltreli[idx];
                        if (!r) return null;
                        return (
                          <div key={idx} className="grid grid-cols-12 gap-4 items-center border-b border-slate-50 pb-3 px-2">
                            <div className="col-span-6 flex flex-col text-left">
                              <span className="font-bold text-slate-800 uppercase text-[11px] truncate">{r.stok_adi}</span>
                              <div className="flex gap-2 mt-1">
                                <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{r.stok_kodu}</span>
                                <span className="text-[9px] font-black text-[#E62227] border border-red-200 px-1.5 py-0.5 rounded">BDN: {r.beden}</span>
                              </div>
                            </div>
                            <div className="col-span-2 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span className="text-[14px] font-black text-slate-800">{r.onerilen_miktar}</span>
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">ADET</span>
                              </div>
                            </div>
                            <div className="col-span-4 flex items-center justify-center gap-2">
                              <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[9px] font-black uppercase min-w-[50px] text-center">{r.kaynak_magaza}</span>
                              <span className="text-slate-300">→</span>
                              <span className="bg-[#E62227] text-white px-2 py-1 rounded text-[9px] font-black uppercase min-w-[50px] text-center shadow-sm">{r.hedef_magaza}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-8 pt-6 flex justify-between items-end border-t border-dashed border-slate-300">
                      <div className="flex flex-col gap-1 text-left">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Toplam Sevk:</span>
                        <span className="text-[10px] font-bold text-slate-300 uppercase">{outletSeciliSatirlar.length} KALEM</span>
                      </div>
                      <p className="text-3xl font-black text-slate-800">
                        {outletSeciliSatirlar.reduce((s, i) => s + Number(outletFiltreli[i]?.onerilen_miktar || 0), 0)}{' '}
                        <span className="text-sm font-bold text-slate-400 uppercase">ADET</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="px-8 py-5 bg-white border-t flex justify-end gap-4 shrink-0">
                  <button onClick={() => setShowOutletFisModal(false)} className="px-6 py-3 rounded-xl font-black text-xs uppercase text-slate-500 hover:bg-slate-100 transition-colors">İptal</button>
                  <button onClick={handleOutletFisOnayla} disabled={outletFisKaydediliyor} className="px-8 py-3 rounded-xl font-black text-xs uppercase bg-[#E62227] text-white hover:bg-red-700 shadow-lg disabled:opacity-60">{outletFisKaydediliyor ? 'Kaydediliyor...' : 'Onayla ve Kes'}</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ─── İNDİRİM ÖNERİLERİ TAB ─── */}
      {aktifSekme === 'indirim' && (
        <>
          {indirimYukleniyor && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-16 text-center">
              <svg className="w-8 h-8 animate-spin text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hesaplanıyor...</p>
            </div>
          )}

          {indirimHata && (
            <div className="bg-rose-50 p-6 rounded-xl border-2 border-rose-200 text-rose-600 font-bold text-sm">{indirimHata}</div>
          )}

          {!indirimYukleniyor && !indirimHata && indirimVeri !== null && (
            <>
              {/* STATS + İNDİR */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex justify-between items-center flex-wrap gap-4">
                <div className="flex flex-wrap gap-4">
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Toplam Öneri</span>
                    <span className="block text-lg font-black text-slate-800">{indirimToplam.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="bg-slate-100 px-4 py-2 rounded-xl text-center">
                    <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest text-left">Bu Sayfada</span>
                    <span className="block text-lg font-black text-slate-800">{indirimFiltreli.length.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="bg-yellow-50 px-4 py-2 rounded-xl text-center border border-yellow-100">
                    <span className="block text-[9px] font-black text-yellow-600 uppercase tracking-widest text-left">İndirim Uygulanabilir</span>
                    <span className="block text-lg font-black text-yellow-700">
                      {indirimFiltreli.filter(r => r.oneri_turu === 'uygulanabilir').length}
                    </span>
                  </div>
                  <div className="bg-orange-50 px-4 py-2 rounded-xl text-center border border-orange-100">
                    <span className="block text-[9px] font-black text-orange-600 uppercase tracking-widest text-left">İndirim Arttırılabilir</span>
                    <span className="block text-lg font-black text-orange-700">
                      {indirimFiltreli.filter(r => r.oneri_turu === 'arttirabilir').length}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleIndirimIndir}
                  className="px-8 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg bg-slate-900 text-white hover:bg-slate-700"
                >
                  Listeyi İndir
                </button>
              </div>

              {/* İNDİRİM TABLOSU */}
              {indirimFiltreli.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-16 text-center">
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">İndirim önerisi bulunamadı</p>
                  <p className="text-[10px] text-slate-400 mt-2">Son 14 günde 2 ve altında satış yapılan ürün bulunmuyor.</p>
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm w-full overflow-hidden">
                  <div className="w-full">
                    <table className="w-full text-left border-collapse table-fixed">
                      <colgroup>
                        <col style={{width:'7%'}} />
                        <col style={{width:'12%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'4%'}} />
                        <col style={{width:'7%'}} />
                        <col style={{width:'3%'}} />
                        <col style={{width:'5%'}} />
                        <col style={{width:'7%'}} />
                        <col style={{width:'3%'}} />
                        <col style={{width:'8%'}} />
                      </colgroup>
                      <thead>
                        <tr className="bg-slate-900 text-white text-[8px] xl:text-[9px] uppercase tracking-widest leading-tight">
                          <th className="px-2 py-3 whitespace-nowrap font-black border-r border-slate-700/50">Mağaza</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Ürün Adı</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Marka</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Sezon</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Renk</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Cinsiyet</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Anagrup</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Spor</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Grup</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Mevsim</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black">Bölüm</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Beden</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Mevcut İndirim</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Öneri Türü</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black text-center">Satış</th>
                          <th className="px-2 py-3 whitespace-nowrap font-black border-l border-slate-700/50">Ürün Kodu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {indirimFiltreli.map((r, i) => {
                          const n = parseFloat(r.indirim_orani);
                          const pct = n && n > 0 ? (n < 1 ? Math.round(n * 100) : Math.round(n)) : null;
                          const turCls = r.oneri_turu === 'uygulanabilir'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-orange-100 text-orange-700';
                          const [turSatir1, turSatir2] = r.oneri_turu === 'uygulanabilir' ? ['İndirim', 'Uygulanabilir'] : ['İndirim', 'Arttırılabilir'];
                          return (
                            <tr key={i} className="hover:bg-slate-50 transition-colors">
                              <td className={`px-2 py-3 whitespace-normal break-normal align-middle border-r border-slate-100 bg-slate-50/50`}>
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] font-black text-slate-800 uppercase leading-snug">{r.magaza_adi}</span>
                                  {r.magaza_tipi && <span className="text-[7px] font-bold text-slate-400 normal-case">{r.magaza_tipi}</span>}
                                </div>
                              </td>
                              <td className="px-2 py-3 whitespace-normal break-normal align-middle">
                                <span className="text-[10px] xl:text-xs font-black text-slate-800 uppercase break-normal leading-snug" title={r.stok_adi}>
                                  {r.stok_adi}
                                </span>
                              </td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.marka_adi || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.sezon || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.renk || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.cinsiyet || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.anagrup || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.spor_kategorisi || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.urun_grubu || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal">{r.mevsim || '-'}</td>
                              <td className="px-2 py-3 whitespace-normal text-[9px] font-bold text-slate-600 uppercase align-middle break-normal min-w-[80px]">{r.urun_tipi || '-'}</td>
                              <td className="px-2 py-3 whitespace-nowrap text-center align-middle">
                                <span className="text-[10px] xl:text-xs font-black text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 whitespace-nowrap">
                                  {r.beden}
                                </span>
                              </td>
                              <td className="px-2 py-3 whitespace-nowrap text-center align-middle">
                                {pct ? (
                                  <span className="bg-rose-100 text-[#E62227] text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-rose-200">
                                    %{pct}
                                  </span>
                                ) : (
                                  <span className="text-slate-300 text-[9px] font-bold">—</span>
                                )}
                              </td>
                              <td className="px-2 py-3 whitespace-nowrap text-center align-middle">
                                <span className={`inline-flex flex-col items-center text-[8px] font-black uppercase px-2 py-1 rounded tracking-widest ${turCls}`}>
                                  <span>{turSatir1}</span>
                                  <span>{turSatir2}</span>
                                </span>
                              </td>
                              <td className="px-2 py-3 whitespace-normal break-normal text-center align-middle font-black text-base text-slate-700">
                                {r.satis_14_gun ?? 0}
                              </td>
                              <td className="px-2 py-3 whitespace-normal break-normal align-middle border-l border-slate-100">
                                <span className="text-[10px] font-black text-[#E62227] uppercase tracking-tighter whitespace-nowrap">
                                  {r.stok_kodu}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* İNDİRİM SAYFALAMA */}
              {indirimToplam > 100 && (() => {
                const indirimTotalSayfa = Math.ceil(indirimToplam / 100);
                const iStart = Math.max(1, indirimPage - 1);
                const iEnd   = Math.min(indirimTotalSayfa, indirimPage + 1);
                const iPages = [];
                for (let i = iStart; i <= iEnd; i++) iPages.push(i);
                return (
                  <div className="flex justify-end">
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setIndirimPage(p => Math.max(1, p - 1))} disabled={indirimPage <= 1} className={btnBase}>←</button>
                      {iStart > 1 && (
                        <>
                          <button onClick={() => setIndirimPage(1)} className={btnBase}>1</button>
                          {iStart > 2 && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                        </>
                      )}
                      {iPages.map(p => (
                        <button key={p} onClick={() => setIndirimPage(p)}
                          className={`px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${p === indirimPage ? 'bg-slate-900 text-white border border-slate-900' : btnBase}`}>
                          {p}
                        </button>
                      ))}
                      {indirimPage < indirimTotalSayfa && <span className="px-1 text-slate-400 font-black text-xs">...</span>}
                      <button onClick={() => setIndirimPage(p => Math.min(indirimTotalSayfa, p + 1))} disabled={indirimPage >= indirimTotalSayfa} className={btnBase}>→</button>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </>
      )}

      {/* GEÇMİŞ PANELİ */}
      {showGecmisPanel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[80] flex justify-end" onClick={() => setShowGecmisPanel(false)}>
          <div className="bg-white w-full max-w-3xl h-full flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="bg-slate-900 px-8 py-6 flex justify-between items-center shrink-0">
              <div>
                <h2 className="text-[14px] font-black text-white uppercase tracking-widest">Transfer Geçmişi</h2>
                <p className="text-slate-400 text-[10px] font-bold tracking-widest mt-1 uppercase">Kayıtlı Transfer Fişleri</p>
              </div>
              <button onClick={() => setShowGecmisPanel(false)} className="text-slate-400 hover:text-white transition-colors p-1">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {gecmisYukleniyor ? (
                <div className="p-16 text-center text-[11px] font-black text-slate-400 uppercase tracking-widest">Yükleniyor...</div>
              ) : gecmisVeriler.length === 0 ? (
                <div className="p-16 text-center text-[11px] font-black text-slate-400 uppercase tracking-widest">Henüz fiş yok</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {gecmisVeriler.map(fis => {
                    const isAcik = acikFisId === fis.id;
                    const satirDetaylar = fisDetaylar[fis.id];
                    let etiketler;
                    if (satirDetaylar && satirDetaylar.length > 0) {
                      const tm = satirDetaylar.filter(s => s.durum === 'tamamlandi').length;
                      const ip = satirDetaylar.filter(s => s.durum === 'iptal').length;
                      const bk = satirDetaylar.filter(s => s.durum === 'beklemede').length;
                      if (bk === satirDetaylar.length) etiketler = [{ text: 'BEKLEMEDE', cls: 'bg-amber-100 text-amber-700' }];
                      else if (tm === satirDetaylar.length) etiketler = [{ text: 'TAMAMLANDI', cls: 'bg-emerald-100 text-emerald-700' }];
                      else if (ip === satirDetaylar.length) etiketler = [{ text: 'İPTAL', cls: 'bg-rose-100 text-rose-700' }];
                      else {
                        etiketler = [];
                        if (tm) etiketler.push({ text: `${tm} TAMAMLANDI`, cls: 'bg-emerald-100 text-emerald-700' });
                        if (ip) etiketler.push({ text: `${ip} İPTAL`, cls: 'bg-rose-100 text-rose-700' });
                        if (bk) etiketler.push({ text: `${bk} BEKLEMEDE`, cls: 'bg-amber-100 text-amber-700' });
                      }
                    } else {
                      etiketler = [{ text: fis.durum, cls: fis.durum === 'tamamlandi' ? 'bg-emerald-100 text-emerald-700' : fis.durum === 'iptal' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700' }];
                    }
                    return (
                      <div key={fis.id}>
                        <div className="px-6 py-4 hover:bg-slate-50 cursor-pointer transition-colors" onClick={() => fisDetayAc(fis.id)}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">#{fis.id}</span>
                              {etiketler.map((e, i) => (
                                <span key={i} className={`text-[8px] font-black uppercase px-2 py-0.5 rounded tracking-widest ${e.cls}`}>{e.text}</span>
                              ))}
                            </div>
                            <span className="text-[9px] font-bold text-slate-400">{new Date(fis.olusturma).toLocaleString('tr-TR')}</span>
                          </div>
                          <div className="mt-2 text-[11px] font-bold text-slate-700 truncate">{fis.kaynaklar} → {fis.hedefler}</div>
                          <div className="mt-1 flex gap-4">
                            <span className="text-[9px] font-bold text-slate-400">{fis.toplam_kalem} kalem</span>
                            <span className="text-[9px] font-bold text-slate-400">{Math.round(fis.toplam_adet)} adet</span>
                          </div>
                        </div>
                        {isAcik && (
                          <div className="bg-slate-50 px-6 py-4 border-t border-slate-100">
                            {fisDetaylar[fis.id] ? (
                              <div className="space-y-2">
                                {fisDetaylar[fis.id].map(s => {
                                  const satirDurumRenk = s.durum === 'tamamlandi' ? 'bg-emerald-100 text-emerald-700' : s.durum === 'iptal' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700';
                                  return (
                                    <div key={s.id} className="bg-white rounded-xl px-4 py-3 border border-slate-100">
                                      <div className="flex items-center justify-between gap-4">
                                        <div className="flex flex-col gap-0.5 min-w-0">
                                          <span className="text-[11px] font-black text-slate-800 uppercase truncate">{s.stok_adi}</span>
                                          <div className="flex gap-2">
                                            <span className="text-[8px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">{s.stok_kodu}</span>
                                            <span className="text-[8px] font-bold text-[#E62227] border border-red-100 px-1.5 py-0.5 rounded">BDN: {s.beden}</span>
                                            <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded tracking-widest ${satirDurumRenk}`}>{s.durum}</span>
                                          </div>
                                          <span className="text-[9px] font-bold text-slate-500">{s.kaynak_magaza} → {s.hedef_magaza}</span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <span className="text-[16px] font-black text-slate-800">{Math.round(s.onerilen_miktar)} <span className="text-[9px] font-bold text-slate-400">ADET</span></span>
                                        </div>
                                      </div>
                                      <div className="flex gap-1.5 mt-2">
                                        {[['beklemede', 'Beklemede'], ['tamamlandi', 'Tamamlandı'], ['iptal', 'İptal']].map(([val, label]) => (
                                          <button
                                            key={val}
                                            onClick={() => satirDurumGuncelle(fis.id, s.id, val)}
                                            className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${s.durum === val ? (val === 'tamamlandi' ? 'bg-emerald-600 text-white' : val === 'iptal' ? 'bg-rose-600 text-white' : 'bg-slate-700 text-white') : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                                          >
                                            {label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="text-center text-slate-400 text-[10px] py-4 font-bold uppercase tracking-widest">Yükleniyor...</div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
