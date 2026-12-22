import { Outlet, Navigate, Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@context/AuthContext'
import { BrandLogo } from '@components/common/BrandLogo'

const AUTH_HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260506_081238_406ed0e3-5d83-436e-a512-0bbff7ec5b95.mp4'

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
}

const heroItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
}

export function AuthLayout() {
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  const isRegister = pathname === '/register'

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const steps = isRegister
    ? [
        { number: 1, text: 'Register your identity', active: true },
        { number: 2, text: 'Connect banks & Demat', active: false },
        { number: 3, text: 'Finalize your profile', active: false },
      ]
    : [
        { number: 1, text: 'Verify your credentials', active: true },
        { number: 2, text: 'Unlock AES-256 vault', active: false },
        { number: 3, text: 'Resume live sync', active: false },
      ]

  return (
    <main
      id="main-content"
      className="flex min-h-screen w-full bg-black text-white selection:bg-white/30 p-2 transition-all duration-500 lg:h-screen lg:overflow-hidden lg:p-4"
      style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}
    >
      {/* Left Column — Hero & Pure Background Video */}
      <section className="hidden lg:flex w-[52%] relative flex-col items-center justify-end pb-24 xl:pb-32 px-12 rounded-3xl overflow-hidden shadow-2xl h-full">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src={AUTH_HERO_VIDEO_URL} type="video/mp4" />
        </video>

        {/* Hero Content Container */}
        <motion.div
          key={pathname}
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 w-full max-w-xs space-y-8 text-center"
        >
          {/* Brand / Logo */}
          <motion.div variants={heroItemVariants}>
            <Link
              to="/"
              aria-label="Back to WealthGuard Home"
              className="inline-flex items-center justify-center hover:opacity-90 transition-opacity"
            >
              <BrandLogo size="md" badge="Private" />
            </Link>
          </motion.div>

          {/* Heading Block */}
          <motion.div variants={heroItemVariants} className="space-y-3">
            <h1 className="text-4xl font-medium tracking-tight whitespace-nowrap text-white">
              {isRegister ? 'Join WealthGuard' : 'Welcome Back'}
            </h1>
            <p className="text-white/60 text-sm leading-relaxed px-4">
              {isRegister
                ? 'Follow these 3 quick phases to activate your space.'
                : 'Sign in to access your private wealth and Demat vault.'}
            </p>
          </motion.div>

          {/* Steps */}
          <motion.div variants={heroItemVariants} className="space-y-3 text-left">
            {steps.map((step) => (
              <StepItem
                key={step.number}
                number={step.number}
                text={step.text}
                active={step.active}
              />
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Right Column — Auth Form */}
      <section className="flex-1 flex flex-col items-center justify-start sm:justify-center py-4 sm:py-12 lg:py-6 px-3 sm:px-12 lg:px-16 xl:px-24 overflow-y-auto">
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="w-full max-w-xl space-y-6 lg:space-y-6 sm:space-y-10 pb-8 lg:pb-0"
        >
          {/* Mobile Video Hero Banner */}
          <div className="lg:hidden relative h-36 sm:h-44 rounded-2xl overflow-hidden shadow-xl flex flex-col justify-end p-4">
            <video
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            >
              <source src={AUTH_HERO_VIDEO_URL} type="video/mp4" />
            </video>
            <div className="relative z-10 flex items-center justify-between gap-2">
              <Link to="/" aria-label="Back to WealthGuard Home" className="inline-flex items-center">
                <BrandLogo size="sm" badge="Private" />
              </Link>
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white/90 border border-white/15">
                {isRegister ? 'Create Vault' : 'Vault Sign In'}
              </span>
            </div>
          </div>

          <Outlet />
        </motion.div>
      </section>
    </main>
  )
}

function StepItem({
  number,
  text,
  active = false,
}: {
  number: number
  text: string
  active?: boolean
}) {
  return (
    <div
      className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-colors ${
        active
          ? 'bg-white text-black border border-white'
          : 'bg-brand-gray text-white border-none'
      }`}
    >
      <span
        className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
          active ? 'bg-black text-white' : 'bg-white/10 text-white/40'
        }`}
      >
        {number}
      </span>
      <span className="text-sm font-medium">{text}</span>
    </div>
  )
}
