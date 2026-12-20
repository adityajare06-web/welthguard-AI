export function EcosystemLogo({ id }: { id: string }) {
  switch (id) {
    case 'angelone':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Angel One logo">
          <path d="M18 4 L30 29 H24.5 L15.5 9 Z" fill="#16A34A" />
          <polygon points="14,13 17,18 11,18" fill="#F97316" />
          <polygon points="11,19 14,24 8,24" fill="#F97316" />
          <polygon points="17,19 20,24 14,24" fill="#F97316" />
          <polygon points="8,25 11,30 5,30" fill="#F97316" />
          <polygon points="14,25 17,30 11,30" fill="#F97316" />
          <polygon points="20,25 23,30 17,30" fill="#F97316" />
        </svg>
      )
    case 'zerodha':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Zerodha logo">
          <path d="M7 11 L20 11 L29 25 H14 L7 18 Z" fill="#387ED1" />
          <path d="M7 18 L14 25 H7 Z" fill="#1D4ED8" />
        </svg>
      )
    case 'groww':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Groww logo">
          <defs>
            <clipPath id="growwClip">
              <circle cx="18" cy="18" r="14" />
            </clipPath>
          </defs>
          <circle cx="18" cy="18" r="14" fill="#5367FF" />
          <g clipPath="url(#growwClip)">
            <path d="M3 22 L12 16 L19 20 L33 11 V34 H3 Z" fill="#00D09C" />
            <path d="M3 26 L13 21 L20 24 L33 17 V34 H3 Z" fill="#00B386" />
          </g>
        </svg>
      )
    case 'dhan':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Dhan logo">
          <rect x="4" y="4" width="28" height="28" rx="7" fill="#10B981" />
          <text
            x="18"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            ध
          </text>
        </svg>
      )
    case 'upstox':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Upstox logo">
          <rect x="4" y="4" width="28" height="28" rx="7" fill="#5B21B6" />
          <text
            x="18"
            y="22.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="14"
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            up
          </text>
        </svg>
      )
    case 'hdfc':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="HDFC Bank logo">
          <rect x="5" y="5" width="26" height="26" rx="2" fill="#FFFFFF" />
          <path d="M7 7 H15 V11 H11 V15 H7 Z" fill="#ED232A" />
          <path d="M29 7 H21 V11 H25 V15 H29 Z" fill="#ED232A" />
          <path d="M7 29 H15 V25 H11 V21 H7 Z" fill="#ED232A" />
          <path d="M29 29 H21 V25 H25 V21 H29 Z" fill="#ED232A" />
          <rect x="14" y="14" width="8" height="8" fill="#004C8F" />
        </svg>
      )
    case 'sbi':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="SBI logo">
          <circle cx="18" cy="18" r="14" fill="#00B5EF" />
          <circle cx="18" cy="16" r="4" fill="#FFFFFF" />
          <rect x="16.5" y="19" width="3" height="13" fill="#FFFFFF" />
        </svg>
      )
    case 'icici':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="ICICI Bank logo">
          <ellipse cx="18" cy="18" rx="11" ry="14" fill="#F37E20" transform="rotate(-15 18 18)" />
          <circle cx="20" cy="11" r="2.2" fill="#FFFFFF" />
          <path d="M18.5 15 L15.5 26 H18.5 L21.5 15 Z" fill="#FFFFFF" />
        </svg>
      )
    case 'bitcoin':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Bitcoin logo">
          <circle cx="18" cy="18" r="14" fill="#F7931A" />
          <text
            x="18"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            ₿
          </text>
        </svg>
      )
    case 'ethereum':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Ethereum logo">
          <polygon points="18,4 9,18 18,23" fill="#8C9EFF" />
          <polygon points="18,4 27,18 18,23" fill="#627EEA" />
          <polygon points="18,25 9,20 18,32" fill="#8C9EFF" />
          <polygon points="18,25 27,20 18,32" fill="#627EEA" />
        </svg>
      )
    case 'solana':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Solana logo">
          <defs>
            <linearGradient id="solGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00FFA3" />
              <stop offset="100%" stopColor="#DC1FFF" />
            </linearGradient>
          </defs>
          <polygon points="8,10 29,10 25,14 4,14" fill="url(#solGrad)" />
          <polygon points="4,16 25,16 29,20 8,20" fill="url(#solGrad)" />
          <polygon points="8,22 29,22 25,26 4,26" fill="url(#solGrad)" />
        </svg>
      )
    case 'polygon':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8" aria-label="Polygon logo">
          <path
            d="M23.5 14.5 L19.5 12.2 L15.5 14.5 V19 L19.5 21.3 L23.5 19 Z M12.5 17 L8.5 19.3 V23.8 L12.5 26.1 L16.5 23.8 V21"
            fill="none"
            stroke="#8247E5"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      )
    default:
      return null
  }
}
