import React from 'react';

export const SkeletonCard: React.FC<{ lines?: number }> = ({ lines = 2 }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-4 animate-pulse">
    <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div key={idx} className="h-5 w-3/4 bg-slate-200 rounded mb-2 last:mb-0" />
    ))}
  </div>
);
