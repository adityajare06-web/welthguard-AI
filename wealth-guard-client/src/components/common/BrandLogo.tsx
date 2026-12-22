interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  badge?: string
}

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  badge,
}: BrandLogoProps) {
  const iconSizes = {
    xs: 'w-5 h-5 rounded-md',
    sm: 'w-7 h-7 rounded-xl',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-11 h-11 rounded-xl',
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSizes[size]} bg-[#11141B] border border-white/[0.12] flex items-center justify-center shrink-0 shadow-sm`}
      >
        <svg className="w-[72%] h-[72%]" viewBox="0 0 64 64" fill="none">
          <path
            d="M32 8L52 17V31.5C52 44.2 43.5 54.4 32 58C20.5 54.4 12 44.2 12 31.5V17L32 8Z"
            fill="#0A0C10"
            stroke="#10B981"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M21.5 38V30.5M28.5 38V24.5M35.5 38V28M42.5 38V20"
            stroke="#F4F4F5"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="42.5" cy="20" r="2.6" fill="#10B981" />
        </svg>
      </div>
      {showWordmark && (
        <div className="flex items-baseline gap-1.5">
          <span className="font-semibold text-[15px] tracking-tight text-white">
            WealthGuard
          </span>
          {badge && (
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400/90">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
