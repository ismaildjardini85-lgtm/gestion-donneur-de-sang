import React from 'react';

export default function StatCard({ title, value, icon: Icon, color = 'red', subtitle }) {
  const colorMaps = {
    red: {
      bg: 'bg-red-50 border-red-100',
      iconBg: 'bg-red-500/10 text-red-600',
      text: 'text-red-600'
    },
    blue: {
      bg: 'bg-blue-50 border-blue-100',
      iconBg: 'bg-blue-500/10 text-blue-600',
      text: 'text-blue-600'
    },
    green: {
      bg: 'bg-emerald-50 border-emerald-100',
      iconBg: 'bg-emerald-500/10 text-emerald-600',
      text: 'text-emerald-600'
    },
    yellow: {
      bg: 'bg-amber-50 border-amber-100',
      iconBg: 'bg-amber-500/10 text-amber-600',
      text: 'text-amber-600'
    },
    purple: {
      bg: 'bg-purple-50 border-purple-100',
      iconBg: 'bg-purple-500/10 text-purple-600',
      text: 'text-purple-600'
    }
  };

  const scheme = colorMaps[color] || colorMaps.red;

  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
      <div className="space-y-2">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-bold tracking-tight text-slate-900">{value}</span>
        </div>
        {subtitle && (
          <p className="text-xs text-slate-400 font-medium">{subtitle}</p>
        )}
      </div>
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${scheme.iconBg}`}>
        <Icon className="h-6 w-6" />
      </div>
    </div>
  );
}
