import { useState } from 'react'
import { adminApi, ApiError, setCsrfToken } from './api.js'
import { useAdminAuth } from './AdminAuthContext.jsx'
import { useLang } from '../i18n/LanguageContext.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'

/**
 * Two-step sign in: password, then the code sent over WhatsApp. The first step
 * never creates a session — the server only issues one after the code checks
 * out, so a stolen password on its own is not enough.
 */
function AdminLogin() {
  const { refresh } = useAdminAuth()
  const { t, lang, apiError } = useLang()
  const [stage, setStage] = useState('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [challenge, setChallenge] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [devHint, setDevHint] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submitPassword = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      // The language goes with the request so the WhatsApp code arrives in it.
      const res = await adminApi.login(email.trim(), password, lang)
      setChallenge(res.challenge)
      setSentTo(res.sentTo || '')
      setDevHint(res.devHint || '')
      setStage('otp')
      setPassword('')            // not kept in memory once exchanged
    } catch (err) {
      // apiError prefers the server's stable code over its English sentence, so
      // the message the admin reads is in their own language.
      setError(err instanceof ApiError ? apiError(err) : t('errors.INVALID_CREDENTIALS'))
    } finally {
      setBusy(false)
    }
  }

  const submitOtp = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      const res = await adminApi.verifyOtp(challenge, code.trim())
      setCsrfToken(res.csrfToken)
      await refresh()            // the provider re-reads identity from /auth/me
    } catch (err) {
      setError(err instanceof ApiError ? apiError(err) : t('errors.INVALID_CODE'))
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  const restart = () => {
    setStage('password'); setCode(''); setChallenge(''); setError('')
  }

  return (
    <div className="admin-auth">
      <div className="admin-auth-card">
        <div className="admin-auth-brand">
          <img src="images/logo.png" alt="" />
          <span>FOCMA</span>
        </div>
        <h1>{t('auth.signInTitle')}</h1>

        {stage === 'password' ? (
          <>
            <p className="admin-auth-lead">{t('auth.signInLead')}</p>
            <form onSubmit={submitPassword} noValidate>
              <div className="admin-field">
                <label htmlFor="a_email">{t('auth.email')}</label>
                {/* An email address and a password are read left to right in
                    any language. */}
                <input id="a_email" type="email" dir="ltr" autoComplete="username" value={email}
                  onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="admin-field">
                <label htmlFor="a_pass">{t('auth.password')}</label>
                <input id="a_pass" type="password" dir="ltr" autoComplete="current-password" value={password}
                  onChange={(e) => setPassword(e.target.value)} required />
              </div>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button className="admin-btn admin-btn-primary admin-btn-block" type="submit" disabled={busy}>
                {busy ? t('auth.signingIn') : t('auth.signIn')}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="admin-auth-lead">
              {t('auth.otpLead')}
              {sentTo ? <> <strong dir="ltr">{sentTo}</strong></> : null}
            </p>
            <form onSubmit={submitOtp} noValidate>
              <div className="admin-field">
                <label htmlFor="a_code">{t('auth.otpCode')}</label>
                {/* A six-digit code is a number: always left to right. */}
                <input id="a_code" className="admin-otp-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code"
                  maxLength={6} value={code} placeholder="······"
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required autoFocus />
              </div>
              {devHint && <p className="admin-note">{devHint}</p>}
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button className="admin-btn admin-btn-primary admin-btn-block" type="submit" disabled={busy || code.length !== 6}>
                {busy ? t('auth.verifying') : t('auth.verify')}
              </button>
              <button className="admin-link-btn" type="button" onClick={restart}>{t('auth.startOver')}</button>
            </form>
          </>
        )}

        {/* The admin may well prefer Arabic before they have signed in. */}
        <LanguageSwitcher variant="admin" className="admin-auth-lang" />
      </div>
    </div>
  )
}

export default AdminLogin
