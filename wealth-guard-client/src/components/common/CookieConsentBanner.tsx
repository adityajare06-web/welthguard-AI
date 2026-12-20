import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cookie, SlidersHorizontal, X } from 'lucide-react'

const CONSENT_KEY = 'wg_cookie_consent_v1'
const OPEN_EVENT = 'wg_open_cookie_prefs'

export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

interface ConsentState {
  essential: boolean
  preferences: boolean
  savedAt: string
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [preferencesAllowed, setPreferencesAllowed] = useState(true)

  useEffect(() => {
    try {
      const existing = localStorage.getItem(CONSENT_KEY)
      if (!existing) {
        setVisible(true)
      }
    } catch {
      setVisible(true)
    }

    const handleOpen = () => {
      setShowDetails(true)
      setVisible(true)
    }
    window.addEventListener(OPEN_EVENT, handleOpen)
    return () => window.removeEventListener(OPEN_EVENT, handleOpen)
  }, [])

  const saveConsent = (prefs: boolean) => {
    const state: ConsentState = {
      essential: true,
      preferences: prefs,
      savedAt: new Date().toISOString(),
    }
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage errors
    }
    setVisible(false)
    setShowDetails(false)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Cookie and Privacy Preferences"
      className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-50 card p-4 sm:p-5 bg-[#0C0C0F]/95 border border-white/[0.14] shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cookie className="w-4 h-4 text-zinc-200 shrink-0" />
          <h3 className="text-xs font-semibold text-white">Cookie &amp; Privacy Notice</h3>
        </div>
        <button
          type="button"
          onClick={() => saveConsent(false)}
          aria-label="Close and use essential cookies only"
          className="text-zinc-400 hover:text-white p-1 rounded-lg"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
        We use essential storage to keep your vault signed in and optional preference storage for theme and layout. No ad trackers. Read our{' '}
        <Link to="/cookies" className="text-white underline hover:text-zinc-200">
          Cookie Policy
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-white underline hover:text-zinc-200">
          Privacy Policy
        </Link>
        .
      </p>

      {showDetails && (
        <div className="mt-3 p-3 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-white">Essential Storage</p>
              <p className="text-[11px] text-zinc-400">Required for login &amp; security.</p>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">Always On</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-white/[0.06]">
            <div>
              <p className="font-medium text-white">UI Preferences</p>
              <p className="text-[11px] text-zinc-400">Saves theme and chart presets.</p>
            </div>
            <input
              type="checkbox"
              checked={preferencesAllowed}
              onChange={(e) => setPreferencesAllowed(e.target.checked)}
              className="rounded border-white/20 bg-transparent"
            />
          </label>
        </div>
      )}

      {/* Equal-prominence actions (no dark patterns) */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => saveConsent(false)}
          className="btn-secondary text-xs py-1.5 px-3 flex-1"
        >
          Essential Only
        </button>
        {showDetails ? (
          <button
            type="button"
            onClick={() => saveConsent(preferencesAllowed)}
            className="btn-primary text-xs py-1.5 px-3 flex-1"
          >
            Save Choices
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setShowDetails(true)}
              className="btn-secondary text-xs py-1.5 px-2.5"
              aria-label="Customize cookie preferences"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => saveConsent(true)}
              className="btn-primary text-xs py-1.5 px-3 flex-1"
            >
              Accept All
            </button>
          </>
        )}
      </div>
    </div>
  )
}
