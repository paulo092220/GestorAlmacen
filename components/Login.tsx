import React, { useState } from 'react';
import { Lock, User, LogIn, Store } from 'lucide-react';
import { AppConfig } from '../types';

interface LoginProps {
  onLogin: (role: 'admin' | 'ventas') => void;
  config: AppConfig;
}

const Login: React.FC<LoginProps> = ({ onLogin, config }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const adminPass = config?.adminPassword || 'admin';
    const ventasPass = config?.ventasPassword || 'ventas';

    if (username === 'admin' && password === adminPass) {
      onLogin('admin');
    } else if (username === 'ventas' && password === ventasPass) {
      onLogin('ventas');
    } else {
      setError('Credenciales incorrectas');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-gray-100 w-full max-w-md animate-in zoom-in-95 duration-500">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-green-100 p-4 rounded-3xl mb-4">
            <Store className="text-green-600" size={40} />
          </div>
          <h1 className="text-2xl font-black text-gray-800">AlimenTrack Pro</h1>
          <p className="text-gray-500 font-medium">Inicia sesión para continuar</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl mb-6 text-sm font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Usuario</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="text" 
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-4 pl-12 pr-4 font-bold text-gray-700 outline-none focus:border-green-500 focus:bg-white transition-all"
                placeholder="admin o ventas"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-2">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-4 pl-12 pr-4 font-bold text-gray-700 outline-none focus:border-green-500 focus:bg-white transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>
          <button type="submit" className="w-full py-4 bg-green-600 text-white rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 hover:bg-green-700 shadow-xl shadow-green-100 transition-all">
            <LogIn size={18} /> Entrar
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
