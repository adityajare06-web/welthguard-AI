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
      className="h-11 rounded-full bg-white/[0.04] border border-[rgba(150,175,230,0.22)] hover:bg-white/[0.09] hover:-translate-y-0.5 text-[#f3f6ff] text-sm font-semibold flex items-center justify-center gap-2.5 backdrop-blur-md transition-all disabled:opacity-50"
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
    <div className="grid grid-cols-2 gap-3">
      <SocialButton
        icon={<Chrome className="w-4 h-4 text-[#5df0a8]" />}
        label="Google"
        disabled={disabled}
        onClick={() => startOAuth('google')}
      />
      <SocialButton
        icon={<Github className="w-4 h-4 text-[#f3f6ff]" />}
        label="GitHub"
        disabled={disabled}
        onClick={() => startOAuth('github')}
      />
    </div>
  )
}
