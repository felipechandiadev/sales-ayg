'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface PerformanceCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  color: 'blue' | 'emerald' | 'amber';
  onClick?: () => void;
}

const colorMap = {
  blue: 'from-blue-500/10 to-blue-600/5 border-blue-200/50',
  emerald: 'from-emerald-500/10 to-emerald-600/5 border-emerald-200/50',
  amber: 'from-amber-500/10 to-amber-600/5 border-amber-200/50',
};

const iconBgMap = {
  blue: 'bg-gradient-to-br from-blue-400 to-blue-600 text-white shadow-lg shadow-blue-500/30',
  emerald: 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-500/30',
  amber: 'bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-lg shadow-amber-500/30',
};

export function PerformanceCard({
  icon: Icon,
  label,
  value,
  color,
  onClick,
}: PerformanceCardProps) {
  return (
    <div 
      onClick={onClick}
      className={`p-6 rounded-3xl border backdrop-blur-sm bg-gradient-to-br ${colorMap[color]} transition-all hover:shadow-lg hover:scale-105 duration-300 elevation-2 group ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-center gap-4">
        <div className={`p-4 rounded-2xl ${iconBgMap[color]} transition-transform duration-300 group-hover:scale-110`}>
          <Icon className="w-7 h-7" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-600 mb-2 group-hover:text-slate-700 transition-colors">
            {label}
          </p>
          <p className="text-3xl font-black bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
