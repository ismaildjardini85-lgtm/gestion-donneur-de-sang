import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Droplet, Lock, User, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errMessage, setErrMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setErrMessage('Veuillez remplir tous les champs.');
      return;
    }

    setErrMessage('');
    setLoading(true);

    try {
      await login(username, password);
    } catch (err) {
      setErrMessage(err.message || 'Échec de la connexion. Vérifiez vos identifiants.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      {/* Visual background details */}
      <div className="absolute top-0 left-0 -z-10 h-96 w-96 rounded-full bg-red-100/40 blur-3xl" />
      <div className="absolute bottom-0 right-0 -z-10 h-96 w-96 rounded-full bg-slate-100/60 blur-3xl" />

      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600 shadow-xl shadow-red-600/30">
            <Droplet className="h-8 w-8 text-white fill-white animate-pulse" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900">
            Gestion de Banque de Sang
          </h2>
          <p className="mt-2 text-sm text-slate-500 font-medium">
            Connectez-vous pour accéder au système de transfusion
          </p>
        </div>

        {/* Card Panel */}
        <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-xl shadow-slate-100/60">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {errMessage && (
              <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600 font-medium">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{errMessage}</span>
              </div>
            )}

            {/* Username Input */}
            <div className="space-y-2">
              <label htmlFor="username" className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                Nom d'utilisateur
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <User className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 focus:outline-none transition-all"
                  placeholder="Ex: admin"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <label htmlFor="password" className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                Mot de passe
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 focus:outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full justify-center rounded-xl bg-red-600 px-4 py-4 text-sm font-semibold text-white shadow-lg shadow-red-600/20 hover:bg-red-700 hover:shadow-red-700/30 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                'Se Connecter'
              )}
            </button>
          </form>
        </div>

        {/* Credentials Info Help (For convenience in assessment) */}
        <div className="rounded-2xl border border-slate-200 bg-slate-100/50 p-4 text-center">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Comptes d'essai :</p>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="bg-white rounded-xl p-2.5 border border-slate-200/60 shadow-sm">
              <span className="font-bold text-red-600 block mb-0.5">Administrateur</span>
              <span className="text-slate-500">User: <b>admin</b></span><br/>
              <span className="text-slate-500">Pass: <b>admin123</b></span>
            </div>
            <div className="bg-white rounded-xl p-2.5 border border-slate-200/60 shadow-sm">
              <span className="font-bold text-slate-700 block mb-0.5">Utilisateur Simple</span>
              <span className="text-slate-500">User: <b>user</b></span><br/>
              <span className="text-slate-500">Pass: <b>user123</b></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
