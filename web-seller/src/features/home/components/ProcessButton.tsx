'use client';

import React from 'react';
import Link from 'next/link';
import { LucideIcon } from 'lucide-react';

interface ProcessButtonProps {
  icon: LucideIcon;
  label: string;
  href: string;
  color: 'blue' | 'purple' | 'emerald' | 'orange' | 'slate';
  outlined?: boolean;
}

const colorMap = {
  blue: 'from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30',
  purple: 'from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/30',
  emerald: 'from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30',
  orange: 'from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/30',
  slate: 'from-slate-100 to-slate-200 text-slate-900 shadow-lg shadow-slate-500/10',
};

const outlinedColorMap = {
  blue: 'border-blue-300 text-blue-700 hover:bg-blue-50/50 hover:border-blue-400',
  purple: 'border-purple-300 text-purple-700 hover:bg-purple-50/50 hover:border-purple-400',
  emerald: 'border-emerald-300 text-emerald-700 hover:bg-emerald-50/50 hover:border-emerald-400',
  orange: 'border-orange-300 text-orange-700 hover:bg-orange-50/50 hover:border-orange-400',
  slate: 'border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400',
};

export function ProcessButton({
  icon: Icon,
  label,
  href,
  color,
  outlined = false,
}: ProcessButtonProps) {
  if (outlined) {
    return (
      <Link
        href={href}
        className={`p-6 rounded-3xl border-2 flex flex-col items-center justify-center gap-3 transition-all active:scale-95 hover:scale-105 duration-300 ${outlinedColorMap[color]}`}
      >
        <Icon className="w-8 h-8" />
        <span className="text-sm font-black text-center leading-tight uppercase tracking-widest">
          {label}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={`p-6 rounded-3xl border-0 flex flex-col items-center justify-center gap-3 transition-all active:scale-95 hover:scale-105 duration-300 bg-gradient-to-br ${colorMap[color]} group relative overflow-hidden`}
    >
      {/* Shine effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-20 bg-gradient-to-r from-white via-transparent to-transparent transition-opacity duration-300"></div>
      
      <div className="relative z-10">
        <Icon className="w-8 h-8" />
      </div>
      <span className="text-sm font-black text-center leading-tight uppercase tracking-widest relative z-10">
        {label}
      </span>
    </Link>
  );
}
