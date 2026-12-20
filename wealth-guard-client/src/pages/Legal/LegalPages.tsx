import { Link } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, Cookie, FileText, Receipt, Scale } from 'lucide-react'
import { openCookiePreferences } from '@components/common/CookieConsentBanner'

function LegalShell({
  badge,
  title,
  updated,
  icon: Icon,
  children,
}: {
  badge: string
  title: string
  updated: string
  icon: any
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-zinc-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to WealthGuard</span>
          </Link>
          <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400">
            {badge}
          </span>
        </div>

        <article className="card p-6 sm:p-8 space-y-6">
          <header className="border-b border-white/[0.08] pb-5 space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-mono text-zinc-300">
              <Icon className="w-3.5 h-3.5" />
              <span>{badge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-xs font-mono text-zinc-400">Last updated: {updated}</p>
          </header>

          <div className="space-y-5 text-sm text-zinc-300 leading-relaxed">{children}</div>
        </article>
      </div>
    </div>
  )
}

export function PrivacyPolicy() {
  return (
    <LegalShell badge="Legal / 01" title="Privacy Policy" updated="December 20, 2026" icon={ShieldCheck}>
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">1. Data Minimization (Only What Is Needed)</h2>
        <p>
          WealthGuard AI collects only the minimum information required to operate your personal wealth workspace: your name, email address, optional phone number, and financial entries you explicitly add or import. Broker PINs, TOTP codes, and read-only broker access tokens are used once per sync and are never stored in our database.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">2. Third-Party SDKs &amp; Integrations</h2>
        <ul className="list-disc pl-5 space-y-1 text-zinc-300">
          <li><strong>Authentication:</strong> Google OAuth 2.0 and GitHub OAuth 2.0 (only when you choose social sign-in).</li>
          <li><strong>AI Financial Analyst:</strong> Groq &amp; Google Gemini APIs (processes chat prompts/screenshots you submit).</li>
          <li><strong>Market &amp; Broker Sync:</strong> Yahoo Finance (`yfinance`), CoinGecko, public blockchain RPCs, and Angel One SmartAPI / Dhan / Upstox (only when triggered by you).</li>
          <li><strong>Fonts &amp; Hosting:</strong> Google Fonts (Geist / Geist Mono), Vercel (frontend), and Render (API).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">3. Age Eligibility (18+)</h2>
        <p>
          WealthGuard AI is intended for individuals aged 18 years or older. We do not knowingly collect personal data from children under 18. If you believe a minor has registered, contact us for immediate removal.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">4. Data Export, Unsubscribe &amp; Deletion</h2>
        <p>
          You can export your financial records as CSV, unsubscribe from non-essential emails, or submit a permanent account &amp; data deletion request anytime in{' '}
          <Link to="/settings" className="text-white underline hover:text-zinc-200">
            Profile &amp; Settings
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">5. Business &amp; Contact Details</h2>
        <p className="text-xs font-mono text-zinc-300">
          Operator: WealthGuard AI (Independent Fintech Project by Aditya Vijay Jare, Maharashtra, India) · Contact: support@wealthguard.ai
        </p>
      </section>
    </LegalShell>
  )
}

export function TermsPage() {
  return (
    <LegalShell badge="Legal / 02" title="Terms & Conditions" updated="December 20, 2026" icon={FileText}>
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">1. Acceptance &amp; Eligibility</h2>
        <p>
          By creating an account or using WealthGuard AI, you confirm that you are at least 18 years old and agree to these Terms. You are responsible for safeguarding your login credentials and authenticator device.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">2. Informational Purpose Only</h2>
        <p>
          WealthGuard AI is a personal portfolio tracking and analytical tool. AI Analyst responses, FD/SIP/stock summaries, and net worth projections are for informational purposes only and do not constitute SEBI-registered investment, tax, or legal advice.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">3. Zero Hidden Fees</h2>
        <p>
          WealthGuard AI is free to use. There are no hidden charges, surprise subscriptions, or undisclosed platform fees.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">4. Account Termination</h2>
        <p>
          You may stop using the service and request permanent deletion of your data at any time from{' '}
          <Link to="/settings" className="text-white underline">
            Profile &amp; Settings
          </Link>
          .
        </p>
      </section>
    </LegalShell>
  )
}

export function CookiePolicyPage() {
  return (
    <LegalShell badge="Legal / 03" title="Cookie Policy" updated="December 20, 2026" icon={Cookie}>
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">1. How We Use Storage &amp; Cookies</h2>
        <p>
          WealthGuard AI uses essential browser storage (`localStorage`) for authentication tokens, theme preference (dark/light), and your cookie consent choice. We do not use invasive cross-site advertising trackers.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">2. Categories</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Essential:</strong> Required for login sessions, security, and saving your consent preference.</li>
          <li><strong>Preferences &amp; Diagnostics (Optional):</strong> Remembers UI layout and non-identifying performance preferences.</li>
        </ul>
      </section>

      <div className="pt-2">
        <button
          type="button"
          onClick={openCookiePreferences}
          className="btn-primary text-xs py-2 px-4"
        >
          Manage Cookie Preferences
        </button>
      </div>
    </LegalShell>
  )
}

export function RefundPolicyPage() {
  return (
    <LegalShell badge="Legal / 04" title="Refund & Pricing Policy" updated="December 20, 2026" icon={Receipt}>
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">1. Free Access &amp; No Hidden Fees</h2>
        <p>
          WealthGuard AI is currently 100% free to use with no hidden fees, setup charges, or automatic billing.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">2. Future Paid Plans &amp; Refunds</h2>
        <p>
          If optional paid tiers are introduced in the future, all pricing will be displayed transparently upfront before checkout. Any paid subscription will include a 14-day full refund window and 1-click cancellation with no dark patterns.
        </p>
      </section>
    </LegalShell>
  )
}

export function LicensesPage() {
  return (
    <LegalShell badge="Legal / 05" title="Fonts, Media & Open-Source Licenses" updated="December 20, 2026" icon={Scale}>
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">1. Typography &amp; Icons</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Geist &amp; Geist Mono:</strong> Licensed under the SIL Open Font License (OFL 1.1) via Google Fonts / Vercel.</li>
          <li><strong>Lucide Icons:</strong> Licensed under the ISC Open Source License.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-white">2. Visual Assets</h2>
        <p>
          All vector charts, SVG candlestick backdrops, and custom brand marks in WealthGuard AI are authored directly for this project.
        </p>
      </section>
    </LegalShell>
  )
}
