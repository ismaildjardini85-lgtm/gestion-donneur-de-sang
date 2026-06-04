import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Database, 
  Download, 
  Plus, 
  Calendar, 
  HardDrive,
  FileCheck,
  AlertCircle
} from 'lucide-react';

export default function BackupsPage() {
  const { apiFetch } = useAuth();
  
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchBackups = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/backups');
      if (res.ok) {
        const data = await res.json();
        setBackups(data);
      }
    } catch (err) {
      console.error('Erreur chargement sauvegardes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  const handleCreateBackup = async () => {
    setBtnLoading(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      const res = await apiFetch('/backups/create', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(data.message);
        fetchBackups();
      } else {
        setErrorMsg(data.message || 'Erreur lors de la création.');
      }
    } catch (err) {
      setErrorMsg('Erreur de connexion au serveur.');
    } finally {
      setBtnLoading(false);
    }
  };

  // Helper pour convertir la taille du fichier
  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Octets';
    const k = 1024;
    const sizes = ['Octets', 'Ko', 'Mo'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="p-6 lg:p-8 space-y-8 flex-1 flex flex-col">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 m-0">Sauvegardes de la Base de Données</h2>
          <p className="text-sm text-slate-500 font-medium">Gérez la sécurité de vos données, créez et téléchargez des points de restauration SQLite</p>
        </div>

        <button
          onClick={handleCreateBackup}
          disabled={btnLoading}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-md hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none self-start md:self-auto"
        >
          {btnLoading ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Créer une Sauvegarde
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm text-emerald-600 font-medium">
          <FileCheck className="h-5 w-5 shrink-0 text-emerald-500" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-600 font-medium">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Explication backup */}
      <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4 text-xs text-amber-800 font-semibold leading-relaxed">
        <p className="font-bold mb-1">ℹ️ Comment fonctionnent les sauvegardes ?</p>
        Le système génère automatiquement une sauvegarde de sécurité à chaque ajout ou modification de donneur et de don de sang. Seules les 10 dernières sauvegardes sont conservées sur le disque pour optimiser l'espace. Vous pouvez télécharger le fichier de base de données SQLite (.db) à tout moment ci-dessous.
      </div>

      {/* Liste des backups */}
      <div className="flex-1 rounded-3xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-900 border-t-transparent mx-auto mb-2" />
            Récupération des fichiers de sauvegarde...
          </div>
        ) : backups.length === 0 ? (
          <div className="py-20 text-center text-slate-450 italic">
            Aucun fichier de sauvegarde trouvé
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {backups.map((backup) => (
              <div 
                key={backup.filename}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 hover:bg-slate-50/50 transition-colors gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                    <Database className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block text-sm">{backup.filename}</span>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-semibold mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(backup.createdAt).toLocaleString('fr-FR')}
                      </span>
                      <span className="flex items-center gap-1">
                        <HardDrive className="h-3 w-3" />
                        Taille : {formatSize(backup.size)}
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Download Button */}
                <a
                  href={`http://localhost:5000/api/backups/download/${backup.filename}`}
                  download={backup.filename}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer shadow-sm self-start sm:self-auto"
                >
                  <Download className="h-3.5 w-3.5 text-slate-400" />
                  Télécharger (.db)
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
