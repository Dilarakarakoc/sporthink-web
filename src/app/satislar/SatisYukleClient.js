"use client";

import { useActionState, useRef, useState } from 'react';

export default function SatisYukleClient({ action }) {
  const [result, formAction, isPending] = useActionState(action, null);
  const fileRef  = useRef(null);
  const [dosyaAdi, setDosyaAdi] = useState(null);

  return (
    <form action={formAction} className="space-y-6">

      <div className="flex flex-col gap-2">
        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
          Excel Dosyası
        </label>
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-[#E62227] transition-colors cursor-pointer"
        >
          <input
            ref={fileRef}
            type="file"
            name="excel"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => setDosyaAdi(e.target.files?.[0]?.name || null)}
          />
          {dosyaAdi ? (
            <>
              <p className="text-sm font-black text-emerald-600 uppercase">{dosyaAdi}</p>
              <p className="text-[10px] font-bold text-slate-400 mt-1">Değiştirmek için tıkla</p>
            </>
          ) : (
            <>
              <p className="text-sm font-black text-slate-400 uppercase">Dosya Seç veya Sürükle Bırak</p>
              <p className="text-[10px] font-bold text-slate-300 mt-1">.xlsx veya .xls formatında</p>
            </>
          )}
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
        <p className="text-[10px] font-bold text-amber-700">
          Yükleme yapıldığında mevcut tüm satış verileri silinip yenileri eklenir.
        </p>
      </div>

      {result && (
        result.hata ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
            <p className="text-[10px] font-black text-rose-600 uppercase">Hata: {result.hata}</p>
          </div>
        ) : (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 space-y-1">
            <p className="text-[10px] font-black text-emerald-700 uppercase">
              {result.eklenen.toLocaleString('tr-TR')} satır başarıyla yüklendi.
            </p>
            {result.atlanan > 0 && (
              <p className="text-[10px] font-bold text-amber-600">
                {result.atlanan.toLocaleString('tr-TR')} satır atlandı — eşleşmeyen mağaza/barkod veya miktar sıfır.
              </p>
            )}
          </div>
        )
      )}

      <button
        type="submit"
        disabled={isPending || !dosyaAdi}
        className="w-full bg-slate-900 text-white py-5 rounded-xl font-black text-sm uppercase tracking-[0.2em] hover:bg-[#E62227] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {isPending ? 'Yükleniyor...' : 'Excel Dosyasını Yükle'}
      </button>

    </form>
  );
}
