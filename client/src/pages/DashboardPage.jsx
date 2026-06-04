import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import BloodGroupChart from '../components/BloodGroupChart';
import MonthlyChart from '../components/MonthlyChart';
import { 
  Users, 
  Droplet, 
  Calendar, 
  Award, 
  TrendingUp, 
  Activity,
  Heart
} from 'lucide-react';

export default function DashboardPage() {
  const { apiFetch } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await apiFetch('/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        } else {
          throw new Error('Impossible de charger les statistiques.');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
          <span className="text-sm font-semibold text-slate-500">Chargement du tableau de bord...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-red-600 font-semibold">
        Une erreur est survenue : {error}
      </div>
    );
  }

  const currentDateStr = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="space-y-8 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 m-0">Tableau de Bord</h2>
          <p className="text-sm text-slate-500 font-medium">Vue d'ensemble et statistiques de la banque de sang</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-500 border border-slate-100 shadow-sm">
          <Calendar className="h-4 w-4 text-slate-400" />
          <span className="capitalize">{currentDateStr}</span>
        </div>
      </div>

      {/* KPI Stats Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard 
          title="Total Donneurs" 
          value={stats.totalDonors} 
          icon={Users} 
          color="blue"
          subtitle="Donneurs enregistrés"
        />
        <StatCard 
          title="Total Dons" 
          value={stats.totalDonations} 
          icon={Droplet} 
          color="red"
          subtitle="Poches de sang prélevées"
        />
        <StatCard 
          title="Dons du Mois" 
          value={stats.monthDonations} 
          icon={TrendingUp} 
          color="green"
          subtitle="Mois en cours"
        />
        <StatCard 
          title="Dons de l'Année" 
          value={stats.yearDonations} 
          icon={Activity} 
          color="purple"
          subtitle="Année en cours"
        />
        <StatCard 
          title="Nouveaux Donneurs" 
          value={stats.newDonorsThisMonth} 
          icon={Award} 
          color="yellow"
          subtitle="Inscrits ce mois-ci"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Graphique d'évolution des dons */}
        <div className="lg:col-span-2 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <MonthlyChart 
            monthlyData={stats.monthlyChart} 
            yearlyData={stats.yearlyChart} 
          />
        </div>

        {/* Répartition par groupe sanguin */}
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-6">Groupes Sanguins</h3>
          <BloodGroupChart data={stats.bloodGroups} />
        </div>
      </div>

      {/* Info Card / Transfusion rules */}
      <div className="rounded-3xl border border-slate-100 bg-gradient-to-r from-red-600 to-rose-500 p-6 text-white shadow-lg shadow-red-500/10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4 items-start md:items-center">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 backdrop-blur-md">
              <Heart className="h-6 w-6 text-white fill-white" />
            </div>
            <div>
              <h4 className="text-lg font-bold">Chaque don de sang peut sauver jusqu'à trois vies</h4>
              <p className="text-sm text-red-100/90 mt-1 max-w-xl font-medium">
                Vérifiez toujours que le donneur respecte l'intervalle de temps réglementaire de 8 semaines entre deux dons de sang entier.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
