import React from 'react';

export default function MetricCard({ label, value, subLabel, icon, accent, iconBg, iconColor, trend }) {
  return (
    <div
      className="bg-dark-card border border-dark-border rounded-xl p-3 sm:p-5 flex items-center justify-between gap-2 relative overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg group min-w-0"
      style={{ '--accent': accent }}
    >
      {/* Left accent bar */}
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{ backgroundColor: accent }}></div>

      {/* Glow on hover */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at top left, ${accent}12 0%, transparent 60%)` }}
      ></div>

      <div className="relative pl-1 min-w-0 flex-1">
        <span className="text-[10px] sm:text-[11px] text-gray-500 font-bold uppercase tracking-wider block mb-0.5 sm:mb-1 truncate">
          {label}
        </span>
        <div className="text-base sm:text-2xl font-black text-white leading-tight mb-0.5 sm:mb-1 truncate">
          {value}
        </div>
        {subLabel && (
          <span className="text-[10px] sm:text-[11px] text-gray-500 leading-tight block line-clamp-2">
            {subLabel}
          </span>
        )}
        {trend && (
          <span className={`text-[10px] sm:text-[11px] font-bold mt-1 flex items-center gap-1 ${trend.up ? 'text-emerald-400' : 'text-red-400'}`}>
            <i className={`fa-solid ${trend.up ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'} text-[10px]`}></i>
            {trend.value}
          </span>
        )}
      </div>

      <div
        className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-sm sm:text-xl shrink-0 relative transition-transform group-hover:scale-110"
        style={{ backgroundColor: iconBg || 'rgba(237,28,43,0.15)', color: iconColor || '#ed1c2b' }}
      >
        <i className={`fa-solid ${icon}`}></i>
      </div>
    </div>
  );
}
