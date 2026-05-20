"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hata, setHata] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    // Sporthink Analytics Giriş Kontrolü
    if (email === 'admin@sporthink.com' && password === '123456') {
      router.push('/');
    } else {
      setHata('E-posta veya şifre hatalı. Lütfen tekrar deneyin.');
    }
  };

  return (
    <main 
      className="min-h-screen flex items-center justify-center p-4 font-sans relative overflow-hidden bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/arka.jpeg')" }} // JPEG uzantısına göre ayarlandı
    >
      
      {/* Fotoğrafın üzerine binen siyah yarı saydam katman (Blur eklendi) */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] z-0"></div>
      
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 relative z-10 overflow-hidden">
        
        {/* Üst Kısım: Siyah Arka Plan ve Kırmızı 'o' Harfi */}
        <div className="bg-[#111111] px-8 py-12 text-center">
          <h1 className="text-5xl font-bold tracking-tight text-white leading-none select-none">
            sp<span className="text-[#E62227]">o</span>rthink
          </h1>
          <div className="mt-4">
            <span className="text-[#E62227] text-xl font-black uppercase tracking-[0.25em]">Analytics</span>
          </div>
        </div>

        {/* Giriş Formu */}
        <div className="p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            
            {hata && (
              <div className="bg-rose-50 border border-rose-200 text-rose-600 px-4 py-3 rounded-xl text-xs font-bold text-center">
                {hata}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-Posta Adresi</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm font-bold rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-[#E62227] focus:ring-2 focus:ring-[#E62227]/20 transition-all"
                placeholder="Yönetici E-postası"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Şifre</label>
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm font-bold rounded-xl px-4 py-3 outline-none focus:bg-white focus:border-[#E62227] focus:ring-2 focus:ring-[#E62227]/20 transition-all"
                placeholder="••••••••"
              />
            </div>

            {/* Kırmızı Giriş Butonu */}
            <button 
              type="submit"
              className="w-full bg-[#E62227] hover:bg-[#C51D22] text-white font-black uppercase tracking-wider text-sm py-4 rounded-xl transition-all shadow-lg shadow-red-600/30 mt-4 active:scale-95"
            >
              Sisteme Giriş Yap
            </button>
          </form>
        </div>
        
        {/* Alt Uyarı Metni */}
        <div className="bg-slate-50 px-8 py-4 text-center border-t border-slate-100">
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
            Yetkisiz erişim yasaktır
          </p>
        </div>

      </div>
    </main>
  );
}