interface BrandLogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export function BrandLogo({ compact = false, inverted = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 shrink-0 select-none">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" opacity="0.45" />
          <path
            d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="12" r="2.6" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <span
          className={`text-lg font-bold tracking-tight whitespace-nowrap ${
            inverted ? 'text-white' : 'text-slate-900 dark:text-slate-50'
          }`}
        >
          DeviceTrack
        </span>
      )}
    </div>
  );
}
