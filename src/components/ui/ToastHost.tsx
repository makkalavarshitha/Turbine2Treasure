import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useBladeContext } from '../../context/BladeContext';

export const ToastHost: React.FC = () => {
  const { toasts, dismissToast } = useBladeContext();

  return (
    <div className="no-print pointer-events-none fixed bottom-20 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 lg:bottom-5">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'warning'
                ? AlertTriangle
                : Info;
          const accent =
            toast.variant === 'success'
              ? 'border-teal-500/40 text-teal-300'
              : toast.variant === 'warning'
                ? 'border-amber-500/40 text-amber-300'
                : 'border-cyan-500/40 text-cyan-300';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-[#0f1724]/95 p-3.5 shadow-2xl backdrop-blur-md ${accent}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-100">{toast.title}</p>
                {toast.description ? (
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{toast.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-0.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
