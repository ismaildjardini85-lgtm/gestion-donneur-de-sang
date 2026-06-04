import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar 
} from 'recharts';

export default function MonthlyChart({ monthlyData = [], yearlyData = [] }) {
  const [viewType, setViewType] = useState('monthly'); // 'monthly' | 'yearly'

  const activeData = viewType === 'monthly' ? monthlyData : yearlyData;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-xl border border-slate-100 bg-white/95 p-3 shadow-md backdrop-blur-md">
          <p className="text-xs font-bold text-slate-900">{label}</p>
          <p className="text-xs font-semibold text-red-600 mt-1">
            {payload[0].value} {payload[0].value > 1 ? 'dons' : 'don'}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {/* Bouton de bascule */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Évolution des Dons</h3>
        <div className="flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/40">
          <button
            onClick={() => setViewType('monthly')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
              viewType === 'monthly'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Mensuel
          </button>
          <button
            onClick={() => setViewType('yearly')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
              viewType === 'yearly'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Annuel
          </button>
        </div>
      </div>

      {/* Graphique */}
      <div className="h-[280px] w-full">
        {activeData.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm font-medium text-slate-400">
            Aucune donnée disponible pour cette période
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {viewType === 'monthly' ? (
              <AreaChart data={activeData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorDons" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false}
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="dons" 
                  stroke="#dc2626" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorDons)" 
                />
              </AreaChart>
            ) : (
              <BarChart data={activeData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false}
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar 
                  dataKey="dons" 
                  fill="#dc2626" 
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
