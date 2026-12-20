import { AlertTriangle, CheckCircle2, WifiOff } from 'lucide-react';
import { DeviceStatus } from '../types/device';

interface StatusIndicatorProps {
  status: DeviceStatus;
  compact?: boolean;
}

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  if (status === 'online') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {!compact && <span>Online</span>}
      </span>
    );
  }
  if (status === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {!compact && <span>Warning</span>}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {!compact && <span>Offline</span>}
    </span>
  );
}

export function BatteryReadout({ level }: { level: number }) {
  const barColor =
    level <= 15
      ? 'bg-red-500'
      : level <= 25
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const textColor =
    level <= 15
      ? 'text-red-700 dark:text-red-400'
      : level <= 25
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-slate-700 dark:text-slate-200';

  return (
    <div className="inline-flex items-center gap-2 whitespace-nowrap">
      <div className="h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.max(4, Math.min(100, level))}%` }}
        />
      </div>
      <span className={`font-mono text-xs tabular-nums ${textColor}`}>{level}%</span>
    </div>
  );
}
