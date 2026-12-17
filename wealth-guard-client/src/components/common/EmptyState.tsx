import { Search, ArrowRight } from 'lucide-react'
import { clsx } from 'clsx'

export function EmptyState({
  title,
  description,
  button,
  icon,
  className,
}: {
  title: string
  description?: string
  button?: {
    label: string
    onClick: () => void
  }
  icon?: React.ReactNode
  className?: string
}) {
  return (
    <div className={clsx('empty-state flex flex-col items-center justify-center py-12 px-4 text-center', className)}>
      <div className="empty-state-icon mb-4">
        {icon || <Search className="w-12 h-12 text-slate-600" />}
      </div>
      <h4 className="empty-state-title text-lg font-medium text-white mb-2">
        {title}
      </h4>
      {description && (
        <p className="empty-state-description text-sm text-slate-400 mb-6 max-w-xs">
          {description}
        </p>
      )}
      {button && (
        <button className="btn btn-primary mt-4" onClick={button.onClick}>
          {button.label}
          <ArrowRight className="w-4 h-4 ml-2" />
        </button>
      )}
    </div>
  )
}