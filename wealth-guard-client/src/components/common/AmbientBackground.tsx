interface AmbientBackgroundProps {
  variant?: 'landing' | 'app'
}

export function AmbientBackground({ variant = 'app' }: AmbientBackgroundProps) {
  const src = variant === 'landing' ? '/images/landing-bg.jpg' : '/images/app-bg.jpg'

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      <img
        src={src}
        alt=""
        className="w-full h-full object-cover object-center opacity-[0.22] [.light_&]:opacity-[0.07] scale-[1.01]"
      />
    </div>
  )
}
