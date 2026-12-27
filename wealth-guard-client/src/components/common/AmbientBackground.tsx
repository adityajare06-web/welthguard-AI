interface AmbientBackgroundProps {
  variant?: 'landing' | 'app'
}

export function AmbientBackground(_props: AmbientBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      <img
        src="/images/overall-bg.webp"
        alt=""
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover object-center opacity-30 [.light_&]:opacity-[0.08] scale-[1.01]"
      />
    </div>
  )
}
