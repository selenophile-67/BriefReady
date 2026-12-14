import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';

interface StatusIndicatorProps {
  status: 'confirmed' | 'unclear' | 'missing';
  label?: string;
}

export function StatusIndicator({ status, label }: StatusIndicatorProps) {
  if (status === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <span>{label || 'Confirmed'}</span>
      </span>
    );
  }

  if (status === 'unclear') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <span>{label || 'Unclear'}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800 whitespace-nowrap shrink-0 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300">
      <HelpCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
      <span>{label || 'Missing'}</span>
    </span>
  );
}
