import { ReactNode, isValidElement } from 'react'
import { Link } from 'react-router-dom'
import { Inbox, LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon?: ReactNode | LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  const renderIcon = () => {
    if (!icon) return <Inbox className="w-5 h-5" />
    if (isValidElement(icon)) return icon
    const IconComp = icon as LucideIcon
    return <IconComp className="w-5 h-5" />
  }

  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center">
      <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-400 mb-3">
        {renderIcon()}
      </div>
      <h4 className="text-sm font-semibold text-zinc-200">{title}</h4>
      <p className="text-xs text-zinc-500 mt-1 max-w-sm leading-relaxed">{description}</p>
      {actionLabel && actionHref && (
        <Link to={actionHref} className="btn-secondary mt-4 text-xs py-2 px-4">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionHref && (
        <button type="button" onClick={onAction} className="btn-secondary mt-4 text-xs py-2 px-4">
          {actionLabel}
        </button>
      )}
    </div>
  )
}
