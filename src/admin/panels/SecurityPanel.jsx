import { useEffect, useState } from 'react'
import { adminApi } from '../api.js'
import useIsNarrow from '../useIsNarrow.js'
import { useLang } from '../../i18n/LanguageContext.jsx'

// The audit action string is the stable database value; the readable label for
// each one lives under dashboard.security.actions in the locale files.
const FACTS = ['twoFactor', 'expiry', 'session', 'reauth', 'throttle', 'noSignup']

const isBad = (a) => a.includes('failed') || a.includes('locked')

function SecurityPanel() {
  const narrow = useIsNarrow()
  const { t, dateTime, apiError } = useLang()
  const [entries, setEntries] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    adminApi.auditTrail(100)
      .then((r) => setEntries(r.entries))
      .catch((e) => setError(apiError(e)))
  }, [apiError])

  // The action ids contain dots ('auth.login.success'), which t() would read as
  // a path into nested objects. The map is fetched whole and indexed instead.
  // An action with no label falls back to its raw id, so a newly added one is
  // still readable rather than blank.
  const labels = t('dashboard.security.actions')
  const actionLabel = (action) => labels?.[action] || action

  return (
    <>
      <div className="admin-card">
        <h2>{t('dashboard.security.heading')}</h2>
        <ul className="admin-facts">
          {FACTS.map((key) => (
            <li key={key}>
              <strong>{t(`dashboard.security.facts.${key}Title`)}</strong>{' '}
              {t(`dashboard.security.facts.${key}Text`)}
            </li>
          ))}
        </ul>
      </div>

      <div className="admin-card">
        <h2>{t('dashboard.security.logHeading')}</h2>
        <p className="admin-note">{t('dashboard.security.logLead')}</p>
        {error && <p className="admin-error">{error}</p>}
        {!entries ? <p className="admin-note">{t('dashboard.loading')}</p> : entries.length === 0 ? (
          <p className="admin-note">{t('dashboard.security.logEmpty')}</p>
        ) : (
          narrow ? (
            /* The log is five columns of mostly-narrow values; on a phone it
               reads better as one entry per block. */
            <ul className="admin-log-list">
              {entries.map((e) => (
                <li key={e.id}>
                  <span className={isBad(e.action) ? 'admin-status is-sentence is-cancelled' : 'admin-status is-sentence is-confirmed'}>
                    {actionLabel(e.action)}
                  </span>
                  <span className="admin-muted admin-block">{dateTime(e.createdAt)}</span>
                  {/* The detail payload and the IP are machine values: shown
                      verbatim, left to right. */}
                  {e.detail && <span className="admin-muted admin-block admin-log-detail" dir="ltr">{JSON.stringify(e.detail)}</span>}
                  <span className="admin-muted admin-block" dir="ltr">
                    {e.admin || '—'}{e.resourceId ? ` · ${e.resourceId}` : ''}{e.ip ? ` · ${e.ip}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('dashboard.security.colWhen')}</th>
                    <th>{t('dashboard.security.colAction')}</th>
                    <th>{t('dashboard.security.colWho')}</th>
                    <th>{t('dashboard.security.colResource')}</th>
                    <th>{t('dashboard.security.colIp')}</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id}>
                      <td className="admin-muted admin-nowrap">{dateTime(e.createdAt)}</td>
                      <td>
                        <span className={isBad(e.action) ? 'admin-status is-sentence is-cancelled' : 'admin-status is-sentence is-confirmed'}>
                          {actionLabel(e.action)}
                        </span>
                        {e.detail && <span className="admin-muted admin-block" dir="ltr">{JSON.stringify(e.detail)}</span>}
                      </td>
                      <td className="admin-muted" dir="ltr">{e.admin || '—'}</td>
                      <td className="admin-muted" dir="ltr">{e.resourceId || '—'}</td>
                      <td className="admin-muted admin-nowrap" dir="ltr">{e.ip || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </>
  )
}

export default SecurityPanel
