import { useEffect, useState } from 'react'
import { adminApi } from '../api.js'
import { useAdminAuth } from '../AdminAuthContext.jsx'
import { useLang } from '../../i18n/LanguageContext.jsx'
import LanguageSwitcher from '../../components/LanguageSwitcher.jsx'

function AccountPanel() {
  const { refresh } = useAdminAuth()
  const { t, lang, apiError } = useLang()
  const [profile, setProfile] = useState({ name: '', phone: '', email: '' })
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [fields, setFields] = useState({})
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [busy, setBusy] = useState(false)

  // Re-authentication (password + code) before a password change is allowed.
  const [reauth, setReauth] = useState({ open: false, stage: 'password', password: '', challenge: '', code: '', sentTo: '' })

  useEffect(() => {
    adminApi.account()
      .then((r) => setProfile({ name: r.admin.name, phone: r.admin.phone || '', email: r.admin.email }))
      .catch((e) => setMsg({ kind: 'error', text: apiError(e) }))
  }, [apiError])

  const saveProfile = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg({ kind: '', text: '' }); setFields({})
    try {
      await adminApi.updateAccount({ name: profile.name.trim(), phone: profile.phone.trim() })
      await refresh()
      setMsg({ kind: 'success', text: t('dashboard.account.profileSaved') })
    } catch (err) {
      setMsg({ kind: 'error', text: apiError(err) })
      if (err.fields) setFields(err.fields)
    } finally { setBusy(false) }
  }

  const startReauth = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg({ kind: '', text: '' })
    try {
      // The language goes with it so the code arrives in the same language.
      const r = await adminApi.reauthStart(reauth.password, lang)
      setReauth((s) => ({ ...s, stage: 'otp', challenge: r.challenge, sentTo: r.sentTo || '', password: '' }))
    } catch (err) {
      setMsg({ kind: 'error', text: apiError(err) })
    } finally { setBusy(false) }
  }

  const finishReauth = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg({ kind: '', text: '' })
    try {
      await adminApi.reauthVerify(reauth.challenge, reauth.code)
      setReauth({ open: false, stage: 'password', password: '', challenge: '', code: '', sentTo: '' })
      setMsg({ kind: 'success', text: t('dashboard.account.reauthDone') })
    } catch (err) {
      setMsg({ kind: 'error', text: apiError(err) })
    } finally { setBusy(false) }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg({ kind: '', text: '' }); setFields({})
    try {
      await adminApi.changePassword(pwd)
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setMsg({ kind: 'success', text: t('dashboard.account.passwordChanged') })
    } catch (err) {
      // 403 here means the server wants a fresh re-authentication first.
      if (err.status === 403) setReauth((s) => ({ ...s, open: true, stage: 'password' }))
      setMsg({ kind: 'error', text: apiError(err) })
      if (err.fields) setFields(err.fields)
    } finally { setBusy(false) }
  }

  return (
    <>
      {msg.text && <p className={msg.kind === 'success' ? 'admin-success' : 'admin-error'}>{msg.text}</p>}

      <div className="admin-card">
        <h2>{t('dashboard.account.languageHeading')}</h2>
        <p className="admin-note">{t('dashboard.account.languageHint')}</p>
        <LanguageSwitcher variant="admin" />
      </div>

      <form className="admin-card" onSubmit={saveProfile} noValidate>
        <h2>{t('dashboard.account.profileHeading')}</h2>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>{t('dashboard.account.name')}</label>
            <input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required />
            {fields.name && <span className="admin-field-error">{fields.name}</span>}
          </div>
          <div className="admin-field">
            <label>{t('dashboard.account.phone')} <em>{t('dashboard.account.phoneHint')}</em></label>
            {/* A phone number reads left to right in any language. */}
            <input dir="ltr" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} placeholder="01xxxxxxxxx" />
            {fields.phone && <span className="admin-field-error">{fields.phone}</span>}
          </div>
        </div>
        <div className="admin-field">
          <label>{t('dashboard.account.email')} <em>{t('dashboard.account.emailHint')}</em></label>
          <input dir="ltr" value={profile.email} disabled />
        </div>
        <div className="admin-actions">
          <button className="admin-btn admin-btn-primary" type="submit" disabled={busy}>
            {busy ? t('common.saving') : t('dashboard.account.saveProfile')}
          </button>
        </div>
      </form>

      <form className="admin-card" onSubmit={savePassword} noValidate>
        <h2>{t('dashboard.account.passwordHeading')}</h2>
        <p className="admin-note">{t('dashboard.account.passwordRules')}</p>
        <div className="admin-field">
          <label>{t('dashboard.account.currentPassword')}</label>
          <input type="password" dir="ltr" autoComplete="current-password" value={pwd.currentPassword}
            onChange={(e) => setPwd((p) => ({ ...p, currentPassword: e.target.value }))} required />
        </div>
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>{t('dashboard.account.newPassword')}</label>
            <input type="password" dir="ltr" autoComplete="new-password" value={pwd.newPassword}
              onChange={(e) => setPwd((p) => ({ ...p, newPassword: e.target.value }))} required />
            {fields.newPassword && <span className="admin-field-error">{fields.newPassword}</span>}
          </div>
          <div className="admin-field">
            <label>{t('dashboard.account.confirmPassword')}</label>
            <input type="password" dir="ltr" autoComplete="new-password" value={pwd.confirmPassword}
              onChange={(e) => setPwd((p) => ({ ...p, confirmPassword: e.target.value }))} required />
            {fields.confirmPassword && <span className="admin-field-error">{fields.confirmPassword}</span>}
          </div>
        </div>
        <div className="admin-actions">
          <button className="admin-btn admin-btn-primary" type="submit" disabled={busy}>
            {t('dashboard.account.changePassword')}
          </button>
        </div>
      </form>

      {reauth.open && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <h3>{t('dashboard.account.reauthTitle')}</h3>
            {reauth.stage === 'password' ? (
              <form onSubmit={startReauth}>
                <p>{t('dashboard.account.reauthLead')}</p>
                <div className="admin-field">
                  <label>{t('dashboard.account.reauthPassword')}</label>
                  <input type="password" dir="ltr" autoComplete="current-password" value={reauth.password} autoFocus
                    onChange={(e) => setReauth((s) => ({ ...s, password: e.target.value }))} required />
                </div>
                <div className="admin-actions">
                  <button className="admin-btn admin-btn-primary" type="submit" disabled={busy}>
                    {t('dashboard.account.reauthSendCode')}
                  </button>
                  <button className="admin-btn admin-btn-ghost" type="button"
                    onClick={() => setReauth((s) => ({ ...s, open: false }))}>{t('common.cancel')}</button>
                </div>
              </form>
            ) : (
              <form onSubmit={finishReauth}>
                <p>
                  {reauth.sentTo
                    ? <>{t('dashboard.account.reauthSentTo')} <strong dir="ltr">{reauth.sentTo}</strong></>
                    : t('dashboard.account.reauthCodeLead')}
                </p>
                <div className="admin-field">
                  <label>{t('dashboard.account.reauthCode')}</label>
                  <input className="admin-otp-input" dir="ltr" inputMode="numeric" maxLength={6} autoFocus
                    value={reauth.code} onChange={(e) => setReauth((s) => ({ ...s, code: e.target.value.replace(/\D/g, '') }))} required />
                </div>
                <div className="admin-actions">
                  <button className="admin-btn admin-btn-primary" type="submit" disabled={busy || reauth.code.length !== 6}>
                    {t('dashboard.account.reauthVerify')}
                  </button>
                  <button className="admin-btn admin-btn-ghost" type="button"
                    onClick={() => setReauth((s) => ({ ...s, open: false }))}>{t('common.cancel')}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default AccountPanel
