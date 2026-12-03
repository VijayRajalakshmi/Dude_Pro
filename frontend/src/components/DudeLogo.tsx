"use client";

export function DudeLogo({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id="dpGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill="url(#dpGrad)" />
        {/* Laptop screen */}
        <rect x="8" y="9" width="20" height="13" rx="2" stroke="#FFFFFF" strokeWidth="2" />
        {/* Laptop base */}
        <path d="M5.5 25.5H30.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        {/* Lightning bolt */}
        <path d="M19.5 11.5L15.5 16.5H18.5L16.8 20L21 15H18L19.5 11.5Z" fill="#FFFFFF" />
      </svg>
      <div className="leading-tight">
        <div className="text-base font-extrabold tracking-tight text-[var(--ink)]">
          Dude <span className="text-cyan-500">Pro</span>
        </div>
        {subtitle && (
          <div className="text-[9px] font-bold uppercase tracking-wider text-cyan-500">{subtitle}</div>
        )}
      </div>
    </div>
  );
}
