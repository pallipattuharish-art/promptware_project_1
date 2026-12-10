import React from 'react';

const COLOR_MAP: Record<string, string> = {
  critical: 'bg-red-100 text-[#DC2626] border-red-200',
  high: 'bg-amber-100 text-amber-800 border-amber-200',
  medium: 'bg-blue-100 text-[#2563EB] border-blue-200',
  low: 'bg-emerald-100 text-[#16A34A] border-emerald-200',
  active: 'bg-red-100 text-[#DC2626] border-red-200',
  resolved: 'bg-emerald-100 text-[#16A34A] border-emerald-200',
  delivered: 'bg-emerald-100 text-[#16A34A] border-emerald-200',
  delayed: 'bg-amber-100 text-amber-800 border-amber-200',
  pending_approval: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-blue-100 text-[#2563EB] border-blue-200',
  accepted: 'bg-emerald-100 text-[#16A34A] border-emerald-200',
  rejected: 'bg-red-100 text-[#DC2626] border-red-200',
  available: 'bg-emerald-100 text-[#16A34A] border-emerald-200',
  in_transit: 'bg-blue-100 text-[#2563EB] border-blue-200',
};

export const StatusBadge: React.FC<{ value: string }> = ({ value }) => {
  const key = value.toLowerCase().replace(/\s+/g, '_');
  const style = COLOR_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {value.replace(/_/g, ' ')}
    </span>
  );
};
