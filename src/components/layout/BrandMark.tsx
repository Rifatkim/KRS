export function BrandEmblem({ className = 'h-8 w-8 shrink-0' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="9" fill="#8C1515" />
      <rect
        x="4.5"
        y="4.5"
        width="31"
        height="31"
        rx="6.5"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <path
        d="M10.5 13C10.5 11.8954 11.3954 11 12.5 11H18.5V28.5H12.5C11.3954 28.5 10.5 27.6046 10.5 26.5V13Z"
        fill="#FFFFFF"
      />
      <rect x="21.5" y="11" width="8" height="7" rx="1.5" fill="#5EEAD4" />
      <rect x="21.5" y="20" width="8" height="8.5" rx="1.5" fill="#FFFFFF" fillOpacity="0.92" />
      <line x1="13" y1="15.5" x2="16.5" y2="15.5" stroke="#8C1515" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="13" y1="19.5" x2="16.5" y2="19.5" stroke="#8C1515" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="13" y1="23.5" x2="15.5" y2="23.5" stroke="#8C1515" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function BrandWordmark({ subtitle = 'KRS' }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <BrandEmblem />
      <div className="flex items-baseline gap-1.5">
        <span className="font-serif-brand text-lg font-bold tracking-tight text-[#8C1515]">
          Kampus
        </span>
        <span className="text-zinc-300 font-light">|</span>
        <span className="text-sm font-medium text-[#8C1515]">{subtitle}</span>
      </div>
    </div>
  );
}
