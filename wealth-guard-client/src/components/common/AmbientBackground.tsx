const CANDLES = [
  { x: 40, open: 390, close: 350, high: 335, low: 410 },
  { x: 85, open: 350, close: 375, high: 340, low: 395 },
  { x: 130, open: 375, close: 320, high: 305, low: 385 },
  { x: 175, open: 320, close: 285, high: 270, low: 335 },
  { x: 220, open: 285, close: 310, high: 275, low: 330 },
  { x: 265, open: 310, close: 265, high: 248, low: 322 },
  { x: 310, open: 265, close: 235, high: 220, low: 280 },
  { x: 355, open: 235, close: 260, high: 225, low: 278 },
  { x: 400, open: 260, close: 280, high: 248, low: 298 },
  { x: 445, open: 280, close: 240, high: 224, low: 292 },
  { x: 490, open: 240, close: 205, high: 188, low: 255 },
  { x: 535, open: 205, close: 228, high: 196, low: 245 },
  { x: 580, open: 228, close: 190, high: 175, low: 240 },
  { x: 625, open: 190, close: 162, high: 148, low: 204 },
  { x: 670, open: 162, close: 188, high: 152, low: 205 },
  { x: 715, open: 188, close: 210, high: 176, low: 228 },
  { x: 760, open: 210, close: 172, high: 158, low: 222 },
  { x: 805, open: 172, close: 140, high: 126, low: 186 },
  { x: 850, open: 140, close: 165, high: 132, low: 182 },
  { x: 895, open: 165, close: 128, high: 112, low: 178 },
  { x: 940, open: 128, close: 102, high: 88, low: 142 },
  { x: 985, open: 102, close: 125, high: 95, low: 144 },
  { x: 1030, open: 125, close: 92, high: 78, low: 138 },
  { x: 1075, open: 92, close: 72, high: 58, low: 108 },
  { x: 1120, open: 72, close: 94, high: 64, low: 110 },
  { x: 1165, open: 94, close: 62, high: 48, low: 105 },
]

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      {/* Subtle Architectural Chart Grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Green & Red Candlestick Market Chart Backdrop (no extra dark overlays) */}
      <svg
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-[0.22] [.light_&]:opacity-[0.16]"
      >
        {/* Horizontal Price Levels */}
        {[100, 180, 260, 340, 420].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="1200"
            y2={y}
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeDasharray="4 6"
            strokeWidth="1"
          />
        ))}

        {/* Moving Average Trend Line */}
        <polyline
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          points={CANDLES.map((c) => `${c.x},${Math.round((c.open + c.close) / 2)}`).join(' ')}
        />

        {/* Candlesticks + Volume Bars */}
        {CANDLES.map((c) => {
          const isBull = c.close <= c.open
          const color = isBull ? '#10B981' : '#EF4444'
          const bodyTop = Math.min(c.open, c.close)
          const bodyHeight = Math.max(6, Math.abs(c.close - c.open))
          const volHeight = 16 + ((c.x * 7) % 36)

          return (
            <g key={c.x}>
              {/* Wick */}
              <line
                x1={c.x}
                y1={c.high}
                x2={c.x}
                y2={c.low}
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Candle Body */}
              <rect
                x={c.x - 7}
                y={bodyTop}
                width="14"
                height={bodyHeight}
                rx="2"
                fill={color}
                fillOpacity="0.88"
              />
              {/* Volume Bar */}
              <rect
                x={c.x - 6}
                y={490 - volHeight}
                width="12"
                height={volHeight}
                rx="1.5"
                fill={color}
                fillOpacity="0.25"
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
