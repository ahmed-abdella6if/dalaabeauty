import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { useSeo } from '../../hooks/useSeo'
import LanguageSwitcher from '../../components/layout/LanguageSwitcher'
import { Spinner } from '../../components/ui/Feedback'

export default function Login() {
  const { session, isAdmin, loading, signIn } = useAuth()
  const { t } = useLang()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useSeo({ title: t('admin.login.title'), noindex: true })

  if (!loading && session && isAdmin) return <Navigate to={location.state?.from || '/admin'} replace />

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email.trim(), password)
      navigate(location.state?.from || '/admin', { replace: true })
    } catch (err) {
      setError(err.code === 'NOT_ADMIN' ? t('admin.login.notAdmin') : t('admin.login.invalid'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-cream-100 px-4 py-10">
      <div className="bg-zellige absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="absolute end-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="relative w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <img src="/logo.png" alt="Dalaa Beauty" className="size-28" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-plum-800">{t('admin.login.title')}</h1>
          <p className="mt-1 text-sm text-plum-400">{t('admin.login.subtitle')}</p>
        </div>
        <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl bg-cream-50 p-6 shadow-[0_20px_60px_-30px_rgba(122,68,80,0.5)] ring-1 ring-rose-200/70">
          <div>
            <label htmlFor="email" className="label">{t('admin.login.email')}</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-plum-300" />
              <input id="email" type="email" autoComplete="username" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className="input ps-11" />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="label">{t('admin.login.password')}</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-plum-300" />
              <input id="password" type="password" autoComplete="current-password" required dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} className="input ps-11" />
            </div>
          </div>
          {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner /> : t('admin.login.submit')}
          </button>
        </form>
      </div>
    </div>
  )
}
