import { Link } from 'react-router-dom'
import { openCookiePreferences } from './CookieConsentBanner'

export function LegalFooter() {
  return (
    <footer className="border-t border-white/[0.08] py-5 px-4 sm:px-6 lg:px-8 text-xs text-zinc-400">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] text-zinc-300">
            WealthGuard AI · Private Wealth OS · Free, Zero Hidden Fees
          </p>
          <p className="text-[11px] text-zinc-400">
            Operated by Aditya Vijay Jare (Maharashtra, India) · Contact: support@wealthguard.ai
          </p>
        </div>

        <nav aria-label="Legal and compliance links" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
          <Link to="/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-white transition-colors">
            Terms &amp; Conditions
          </Link>
          <Link to="/cookies" className="hover:text-white transition-colors">
            Cookie Policy
          </Link>
          <Link to="/refund-policy" className="hover:text-white transition-colors">
            Refund Policy
          </Link>
          <Link to="/licenses" className="hover:text-white transition-colors">
            Licenses
          </Link>
          <button
            type="button"
            onClick={openCookiePreferences}
            className="hover:text-white transition-colors underline underline-offset-2"
          >
            Cookie Settings
          </button>
          <Link to="/settings" className="hover:text-white transition-colors">
            Data Deletion
          </Link>
        </nav>
      </div>
    </footer>
  )
}
