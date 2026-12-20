import { Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { MainLayout } from '@components/layout/MainLayout'
import { AuthLayout } from '@components/layout/AuthLayout'
import { ProtectedRoute } from '@components/common/ProtectedRoute'
import { PageSkeleton } from '@components/common/LoadingSpinner'
import { CookieConsentBanner } from '@components/common/CookieConsentBanner'
import { useAuth } from '@context/AuthContext'
import {
  PrivacyPolicy,
  TermsPage,
  CookiePolicyPage,
  RefundPolicyPage,
  LicensesPage,
} from '@pages/Legal/LegalPages'

// Lazy load pages - simplified approach without explicit imports
const Landing = lazy(() => import('@pages/Landing/Landing'))
const Dashboard = lazy(() => import('@pages/Dashboard/Dashboard'))
const Accounts = lazy(() => import('@pages/Accounts/Accounts'))
const Transactions = lazy(() => import('@pages/Transactions/Transactions'))
const Portfolio = lazy(() => import('@pages/Portfolio/Portfolio'))
const NetWorth = lazy(() => import('@pages/NetWorth/NetWorth'))
const Investments = lazy(() => import('@pages/Investments/Investments'))
const Security = lazy(() => import('@pages/Security/Security'))
const Chat = lazy(() => import('@pages/Chat/Chat'))
const Settings = lazy(() => import('@pages/Settings/Settings'))

const Login = lazy(() => import('@pages/Auth/Login'))
const Register = lazy(() => import('@pages/Auth/Register'))
const ForgotPassword = lazy(() => import('@pages/Auth/ForgotPassword'))
const ResetPassword = lazy(() => import('@pages/Auth/ResetPassword'))
const MFASetup = lazy(() => import('@pages/Auth/MFASetup'))
const OAuthCallback = lazy(() => import('@pages/Auth/OAuthCallback'))

function HomeRoute() {
  const { isAuthenticated, isInitialized } = useAuth()
  if (!isInitialized) return <PageSkeleton />
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Landing />
}

function App() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CookieConsentBanner />
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/home" element={<Landing />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/cookies" element={<CookiePolicyPage />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/licenses" element={<LicensesPage />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/mfa-setup" element={<MFASetup />} />
        </Route>
        <Route path="/oauth/callback" element={<OAuthCallback />} />

        <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/networth" element={<NetWorth />} />
          <Route path="/investments" element={<Investments />} />
          <Route path="/security" element={<Security />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App