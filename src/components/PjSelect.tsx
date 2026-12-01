import React from 'react';
import { PJ_OPTIONS } from '../data/instruments';

interface PjSelectProps {
  value: string;
  ariaLabel: string;
  compact?: boolean;
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLSelectElement>;
  onChange: (nextValue: string) => void;
}

export const PjSelect: React.FC<PjSelectProps> = ({
  value,
  ariaLabel,
  compact = false,
  disabled = false,
  onClick,
  onChange,
}) => {
  const isOfficial = (PJ_OPTIONS as readonly string[]).includes(value);

  return (
    <select
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onClick={onClick}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold focus:border-brand-700 focus:outline-none cursor-pointer disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed ${
        compact ? 'px-2 py-1.5 text-[11px]' : 'px-2.5 py-1.5 text-xs'
      }`}
    >
      {!isOfficial && value && <option value={value}>{value}</option>}
      {PJ_OPTIONS.map((pj) => (
        <option key={pj} value={pj}>
          {pj}
        </option>
      ))}
    </select>
  );
};
