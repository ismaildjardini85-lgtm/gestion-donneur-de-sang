import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  Droplet, 
  Database, 
  LogOut, 
  User as UserIcon,
  Shield
} from 'lucide-react';

export default function Sidebar({ currentPage, setCurrentPage, sidebarOpen, setSidebarOpen }) {
  const { user, logout, isAdmin } = useAuth();

  const menuItems = [
    { id: 'dashboard', name: 'Tableau de Bord', icon: LayoutDashboard },
    { id: 'donors', name: 'Gestion Donneurs', icon: Users },
    { id: 'donations', name: 'Historique des Dons', icon: Droplet },
  ];

  // Ajouter l'administration des sauvegardes si admin
  if (isAdmin) {
    menuItems.push({ id: 'backups', name: 'Sauvegardes DB', icon: Database });
  }

  const handleNavClick = (pageId) => {
    setCurrentPage(pageId);
    setSidebarOpen(false); // Fermer sur mobile après sélection
  };

  return (
    <>
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-900 text-white transition-transform duration-300 ease-in-out lg:static lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Header */}
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 shadow-lg shadow-red-600/30">
              <Droplet className="h-6 w-6 text-white fill-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white m-0">DonneurVie</h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">Banque de Sang</p>
            </div>
          </div>
        </div>

        {/* Menu Navigation */}
        <nav className="flex-1 space-y-1.5 px-4 py-6">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`
                  flex w-full items-center gap-3.5 rounded-xl px-4 py-3.5 text-sm font-medium transition-all duration-200 cursor-pointer
                  ${isActive 
                    ? 'bg-red-600 text-white shadow-md shadow-red-600/20' 
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                  }
                `}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* User Card info & Logout */}
        <div className="border-t border-slate-800 p-4 bg-slate-950/40">
          <div className="flex items-center gap-3 rounded-xl bg-slate-900/60 p-3 border border-slate-800/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800">
              {isAdmin ? <Shield className="h-5 w-5 text-red-500" /> : <UserIcon className="h-5 w-5 text-slate-400" />}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-xs font-semibold text-white">{user?.nom_complet}</p>
              <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wide">
                {user?.role === 'administrateur' ? 'Administrateur' : 'Utilisateur'}
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-red-950/40 hover:text-red-400 hover:border-red-900/50 border border-slate-700/50 px-4 py-3 text-xs font-medium text-slate-300 transition-all cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Se Déconnecter
          </button>
        </div>
      </aside>
    </>
  );
}
