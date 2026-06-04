import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DonorsPage from './pages/DonorsPage';
import DonationsPage from './pages/DonationsPage';
import BackupsPage from './pages/BackupsPage';
import { Menu, Droplet } from 'lucide-react';
import './App.css';

function MainAppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Spinner de chargement global de la session
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
          <span className="text-sm font-semibold text-slate-500">Vérification de session...</span>
        </div>
      </div>
    );
  }

  // Si pas d'utilisateur connecté -> Page de connexion
  if (!user) {
    return <LoginPage />;
  }

  // Déterminer la page à afficher
  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'donors':
        return <DonorsPage />;
      case 'donations':
        return <DonationsPage />;
      case 'backups':
        return <BackupsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      {/* Sidebar de navigation */}
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage} 
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Zone de contenu principal */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header mobile */}
        <header className="flex h-16 items-center justify-between border-b border-slate-100 bg-white px-6 lg:hidden shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex items-center gap-2">
            <Droplet className="h-5 w-5 text-red-600 fill-red-600" />
            <span className="text-sm font-bold text-slate-900">DonneurVie</span>
          </div>

          <div className="w-6" /> {/* Espaceur pour équilibrer */}
        </header>

        {/* Corps de la page active */}
        <main className="flex-1 overflow-y-auto bg-slate-50/50 flex flex-col">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
