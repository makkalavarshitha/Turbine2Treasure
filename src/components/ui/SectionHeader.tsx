import React from 'react';
import { DemoBadge } from './DemoBadge';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  actions?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  badgeText = 'Illustrative Data',
  actions,
}) => {
  return (
    <div className="flex flex-col gap-3.5 border-b border-slate-800/70 pb-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.2em] text-cyan-400">
            {eyebrow}
          </span>
          <span className="h-3 w-px bg-slate-800" />
          <DemoBadge label={badgeText} tone="slate" compact />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white md:text-[1.75rem]">
          {title}
        </h1>
        <p className="max-w-3xl text-[13px] leading-relaxed text-slate-400">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div> : null}
    </div>
  );
};
