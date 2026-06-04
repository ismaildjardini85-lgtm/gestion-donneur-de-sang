import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

export default function BloodGroupChart({ data = {} }) {
  // Convertir l'objet de données en tableau pour Recharts
  const chartData = Object.entries(data).map(([group, count]) => ({
    name: group,
    value: count
  })).filter(item => item.value > 0);

  // Palette de couleurs chaudes médicales haut de gamme
  const COLORS = {
    'O+': '#dc2626', // Rouge vif
    'A+': '#e11d48', // Rose rouge
    'B+': '#f43f5e', // Rose
    'O-': '#b91c1c', // Rouge foncé
    'A-': '#991b1b', // Rouge vin
    'B-': '#ea580c', // Orange
    'AB+': '#8b5cf6', // Violet
    'AB-': '#a855f7'  // Violet clair
  };

  const DEFAULT_COLORS = ['#dc2626', '#e11d48', '#f43f5e', '#b91c1c', '#991b1b', '#ea580c', '#8b5cf6', '#a855f7'];

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm font-medium text-slate-400">
        Aucune donnée disponible pour le moment
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-xl border border-slate-100 bg-white/95 p-3 shadow-md backdrop-blur-md">
          <p className="text-xs font-bold text-slate-900">Groupe {payload[0].name}</p>
          <p className="text-xs font-semibold text-red-600 mt-1">
            {payload[0].value} {payload[0].value > 1 ? 'donneurs' : 'donneur'}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={90}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={COLORS[entry.name] || DEFAULT_COLORS[index % DEFAULT_COLORS.length]} 
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="bottom" 
            height={36} 
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '12px', fontWeight: 500, color: '#64748b' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
