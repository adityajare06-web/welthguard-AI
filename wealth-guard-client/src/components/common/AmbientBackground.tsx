export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      {/* Top-center metallic obsidian spotlight */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[1100px] h-[540px] rounded-full blur-[120px] opacity-80 dark:opacity-100"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,255,255,0.07) 0%, rgba(161,161,170,0.025) 45%, transparent 75%)',
        }}
      />

      {/* Sculptural lower-right silver horizon glow */}
      <div
        className="absolute -bottom-48 -right-32 w-[720px] h-[520px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(212,212,216,0.045) 0%, transparent 70%)',
        }}
      />

      {/* Masked architectural hairline grid */}
      <div
        className="absolute inset-0 opacity-[0.045] dark:opacity-[0.04]"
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
