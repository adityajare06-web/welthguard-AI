import type { ReactNode } from 'react'
import { API_BASE_URL } from '@services/api'
import { Chrome, Github } from 'lucide-react'

export function SocialButton({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-12 bg-black border border-white/10 rounded-xl hover:bg-white/5 text-white text-sm font-medium flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

export function OAuthButtons({ disabled = false }: { disabled?: boolean }) {
  const startOAuth = (provider: 'google' | 'github') => {
    window.location.href = `${API_BASE_URL}/api/v1/auth/oauth/${provider}`
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      <SocialButton
        icon={<Chrome className="w-4 h-4 text-white" />}
        label="Google"
        disabled={disabled}
        onClick={() => startOAuth('google')}
      />
      <SocialButton
        icon={<Github className="w-4 h-4 text-white" />}
        label="GitHub"
        disabled={disabled}
        onClick={() => startOAuth('github')}
      />
    </div>
  )
}
