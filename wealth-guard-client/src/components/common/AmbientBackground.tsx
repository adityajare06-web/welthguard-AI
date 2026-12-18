export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      {/* Generated Monochrome Finance & Wealth 3D Artwork */}
      <img
        src="/images/wealth-bg.jpg"
        alt=""
        className="w-full h-full object-cover object-center opacity-25 [.light_&]:opacity-[0.07] scale-[1.02]"
        style={{
          maskImage:
            'radial-gradient(ellipse 95% 85% at 50% 35%, rgba(0,0,0,1) 20%, rgba(0,0,0,0.35) 75%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 95% 85% at 50% 35%, rgba(0,0,0,1) 20%, rgba(0,0,0,0.35) 75%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Soft obsidian vignette overlay for crisp text readability in dark mode */}
      <div
        className="absolute inset-0 [.light_&]:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(5,5,7,0.55) 0%, rgba(5,5,7,0.72) 55%, rgba(5,5,7,0.92) 100%)',
        }}
      />

      {/* Top-center metallic obsidian spotlight */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1100px] h-[540px] rounded-full blur-[120px] opacity-80 dark:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,255,255,0.06) 0%, rgba(161,161,170,0.02) 45%, transparent 75%)',
        }}
      />

      {/* Masked architectural hairline grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse 85% 65% at 50% 10%, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 85% 65% at 50% 10%, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Fine horizon divider line */}
      <div
        className="absolute top-0 inset-x-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 50%, transparent 100%)',
        }}
      />
    </div>
  )
}
