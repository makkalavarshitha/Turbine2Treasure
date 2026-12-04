import React from 'react';
import { FlaskConical } from 'lucide-react';

interface DemoBadgeProps {
  label?: string;
  tone?: 'cyan' | 'amber' | 'teal' | 'purple' | 'slate';
  compact?: boolean;
}

const TONE_MAP: Record<NonNullable<DemoBadgeProps['tone']>, string> = {
  cyan: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  teal: 'border-teal-500/30 bg-teal-500/10 text-teal-300',
  purple: 'border-purple-500/30 bg-purple-500/10 text-purple-300',
  slate: 'border-slate-600/50 bg-slate-800/70 text-slate-300',
};

export const DemoBadge: React.FC<DemoBadgeProps> = ({
  label = 'Illustrative Prototype Data',
  tone = 'cyan',
  compact = false,
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${TONE_MAP[tone]}`}
    >
      <FlaskConical className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
      <span>{label}</span>
    </span>
  );
};
