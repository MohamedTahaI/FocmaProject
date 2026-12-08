import { useEffect, useState } from 'react'
import { adminApi } from '../api.js'
import useIsNarrow from '../useIsNarrow.js'
import { useLang } from '../../i18n/LanguageContext.jsx'

const STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']
const STATUS_CLASS = {
  PENDING: 'is-pending', CONFIRMED: 'is-confirmed', PROCESSING: 'is-processing',
  SHIPPED: 'is-shipped', COMPLETED: 'is-completed', CANCELLED: 'is-cancelled',
}

function OverviewPanel() {
  const narrow = useIsNarrow()
  const { t, price, num, dateTime, apiError } = useLang()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    adminApi.overview()
      .then((res) => { if (alive) setData(res) })
      .catch((err) => { if (alive) setError(apiError(err)) })
    return () => { alive = false }
  }, [apiError])

  if (error) return <p className="admin-error">{error}</p>
  if (!data) return <p className="admin-note">{t('dashboard.loading')}</p>

  // Every figure below comes from the database; nothing is hardcoded.
  const tiles = [
    {
      key: 'products',
      label: t('dashboard.overview.tileProducts'),
      value: num(data.products.total),
      sub: t('dashboard.overview.tileProductsSub', { active: num(data.products.active), hidden: num(data.products.hidden) }),
    },
    {
      key: 'orders',
      label: t('dashboard.overview.tileOrders'),
      value: num(data.orders.total),
      sub: t('dashboard.overview.tileOrdersSub', { count: num(data.orders.pending) }),
    },
    {
      key: 'completed',
      label: t('dashboard.overview.tileCompleted'),
      value: num(data.orders.completed),
      sub: t('dashboard.overview.tileCompletedSub', { count: num(data.orders.cancelled) }),
    },
    {
      key: 'revenue',
      label: t('dashboard.overview.tileRevenue'),
      value: price(data.revenue.completed),
      sub: t('dashboard.overview.tileRevenueSub', { amount: price(data.revenue.openPipeline) }),
    },
  ]

  return (
    <>
      <div className="admin-tiles">
        {tiles.map((tile) => (
          <div className="admin-tile" key={tile.key}>
            <span className="admin-tile-label">{tile.label}</span>
            <strong className="admin-tile-value">{tile.value}</strong>
            <span className="admin-tile-sub">{tile.sub}</span>
          </div>
        ))}
      </div>

      <div className="admin-card">
        <h2>{t('dashboard.overview.pipelineHeading')}</h2>
        <div className="admin-pipeline">
          {STATUSES.map((s) => (
            <div className="admin-pipeline-step" key={s}>
              {/* The database value stays PENDING/COMPLETED/…; only the label
                  shown here is translated. */}
              <span className={`admin-status ${STATUS_CLASS[s]}`}>{t(`status.${s}`)}</span>
              <strong>{num(data.orders[s.toLowerCase()] ?? 0)}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="admin-card">
        <h2>{t('dashboard.overview.recentHeading')}</h2>
        {data.recentOrders.length === 0 ? (
          <p className="admin-note">{t('dashboard.overview.noOrders')}</p>
        ) : (
          narrow ? (
            /* A six-column table needs a sideways scroll on a phone, which hid
               the total and the status. Same data, one row per order. */
            <ul className="admin-recent-list">
              {data.recentOrders.map((o) => (
                <li key={o.code}>
                  <div className="admin-recent-head">
                    {/* An order code is an identifier: never translated, always
                        left to right. */}
                    <code dir="ltr">{o.code}</code>
                    <strong>{price(o.total)}</strong>
                  </div>
                  <div className="admin-recent-meta">
                    <span>{o.customer} · {t('dashboard.overview.itemCount', { count: num(o.items) })}</span>
                    <span className={`admin-status ${STATUS_CLASS[o.status]}`}>{t(`status.${o.status}`)}</span>
                  </div>
                  <span className="admin-muted admin-block">{dateTime(o.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('dashboard.overview.colOrder')}</th>
                    <th>{t('dashboard.overview.colCustomer')}</th>
                    <th>{t('dashboard.overview.colItems')}</th>
                    <th>{t('dashboard.overview.colTotal')}</th>
                    <th>{t('dashboard.overview.colStatus')}</th>
                    <th>{t('dashboard.overview.colPlaced')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.code}>
                      <td><code dir="ltr">{o.code}</code></td>
                      <td>{o.customer}</td>
                      <td>{num(o.items)}</td>
                      <td>{price(o.total)}</td>
                      <td><span className={`admin-status ${STATUS_CLASS[o.status]}`}>{t(`status.${o.status}`)}</span></td>
                      <td className="admin-muted">{dateTime(o.createdAt)}</td>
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

export default OverviewPanel
