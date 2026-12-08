import { Fragment, useCallback, useEffect, useState } from 'react'
import { adminApi } from '../api.js'
import DatePicker from '../DatePicker.jsx'
import Select from '../Select.jsx'
import useIsNarrow from '../useIsNarrow.js'
import { useLang } from '../../i18n/LanguageContext.jsx'

const STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']
const STATUS_CLASS = {
  PENDING: 'is-pending', CONFIRMED: 'is-confirmed', PROCESSING: 'is-processing',
  SHIPPED: 'is-shipped', COMPLETED: 'is-completed', CANCELLED: 'is-cancelled',
}

const emptyFilters = {
  q: '', status: '', from: '', to: '', minTotal: '', maxTotal: '',
  sort: 'newest', includeDeleted: '0', page: 1, pageSize: 20,
}

function OrdersPanel() {
  const narrow = useIsNarrow()
  const { t, price, num, dateTime, date, apiError, isRtl } = useLang()
  // The value is the database enum, which never changes; only the label the
  // admin reads is translated.
  const statusOptions = STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState(emptyFilters)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  // Filtering, sorting and paging all happen server-side.
  const load = useCallback(async (f) => {
    setLoading(true); setError('')
    const query = Object.fromEntries(
      Object.entries(f).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    )
    try {
      setData(await adminApi.orders(query))
    } catch (err) {
      setError(apiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(filters) }, [load, filters])

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value, page: 1 }))
  const reset = () => setFilters(emptyFilters)
  const goPage = (p) => setFilters((f) => ({ ...f, page: p }))

  const changeStatus = async (order, status) => {
    setBusy(true); setError('')
    try {
      await adminApi.setOrderStatus(order.id, status)
      setNotice(t('dashboard.orders.statusChanged', { code: order.code, status: t(`status.${status}`) }))
      await load(filters)
    } catch (err) { setError(apiError(err)) } finally { setBusy(false) }
  }

  const doDelete = async (order) => {
    setBusy(true); setError('')
    try {
      await adminApi.deleteOrder(order.id)
      setNotice(t('dashboard.orders.deletedNotice', { code: order.code }))
      setConfirmDelete(null)
      await load(filters)
    } catch (err) { setError(apiError(err)) } finally { setBusy(false) }
  }

  const doRestore = async (order) => {
    setBusy(true)
    try {
      await adminApi.restoreOrder(order.id)
      setNotice(t('dashboard.orders.restoredNotice', { code: order.code }))
      await load(filters)
    } catch (err) { setError(apiError(err)) } finally { setBusy(false) }
  }

  // Shown on the collapsed mobile filter button so nothing is filtering
  // invisibly.
  const activeFilters = ['q', 'status', 'from', 'to', 'minTotal', 'maxTotal']
    .filter((k) => filters[k] !== emptyFilters[k]).length
    + (filters.sort !== emptyFilters.sort ? 1 : 0)
    + (filters.includeDeleted !== emptyFilters.includeDeleted ? 1 : 0)

  return (
    <>
      <div className="admin-card">
        {narrow && (
          <button className="admin-filter-toggle" type="button" aria-expanded={showFilters}
            onClick={() => setShowFilters((v) => !v)}>
            <span>
              <span className="fa-solid fa-sliders" aria-hidden="true"></span> {t('dashboard.orders.filtersToggle')}
              {activeFilters > 0 && <em className="admin-filter-count">{activeFilters}</em>}
            </span>
            <span className={`fa-solid fa-chevron-${showFilters ? 'up' : 'down'}`} aria-hidden="true"></span>
          </button>
        )}
        <div className={`admin-filters${narrow && !showFilters ? ' is-collapsed' : ''}`}>
          <div className="admin-field admin-field-grow">
            <label>{t('dashboard.orders.search')}</label>
            <input value={filters.q} onChange={set('q')} placeholder={t('dashboard.orders.searchPlaceholder')} />
          </div>
          <div className="admin-field">
            <label>{t('dashboard.orders.status')}</label>
            <Select
              value={filters.status}
              onChange={(v) => setFilters((f) => ({ ...f, status: v, page: 1 }))}
              options={[{ value: '', label: t('common.all') }, ...statusOptions]}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="f_from">{t('dashboard.orders.from')}</label>
            <DatePicker id="f_from" value={filters.from}
              onChange={(v) => setFilters((f) => ({ ...f, from: v, page: 1 }))} />
          </div>
          <div className="admin-field">
            <label htmlFor="f_to">{t('dashboard.orders.to')}</label>
            <DatePicker id="f_to" value={filters.to}
              onChange={(v) => setFilters((f) => ({ ...f, to: v, page: 1 }))} />
          </div>
          <div className="admin-field admin-field-sm">
            <label>{t('dashboard.orders.minTotal')}</label>
            <input type="number" min="0" value={filters.minTotal} onChange={set('minTotal')} />
          </div>
          <div className="admin-field admin-field-sm">
            <label>{t('dashboard.orders.maxTotal')}</label>
            <input type="number" min="0" value={filters.maxTotal} onChange={set('maxTotal')} />
          </div>
          <div className="admin-field">
            <label>{t('dashboard.orders.sort')}</label>
            <Select
              value={filters.sort}
              onChange={(v) => setFilters((f) => ({ ...f, sort: v, page: 1 }))}
              options={[
                { value: 'newest', label: t('dashboard.orders.sortNewest') },
                { value: 'oldest', label: t('dashboard.orders.sortOldest') },
                { value: 'highest', label: t('dashboard.orders.sortHighest') },
                { value: 'lowest', label: t('dashboard.orders.sortLowest') },
              ]}
            />
          </div>
          <div className="admin-field">
            <label>{t('dashboard.orders.deleted')}</label>
            <Select
              value={filters.includeDeleted}
              onChange={(v) => setFilters((f) => ({ ...f, includeDeleted: v, page: 1 }))}
              options={[
                { value: '0', label: t('dashboard.orders.deletedHide') },
                { value: '1', label: t('dashboard.orders.deletedInclude') },
              ]}
            />
          </div>
          <button className="admin-btn admin-btn-ghost" type="button" onClick={reset}>{t('common.reset')}</button>
        </div>
      </div>

      {notice && <p className="admin-success">{notice}</p>}
      {error && <p className="admin-error">{error}</p>}

      <div className="admin-card">
        {loading ? <p className="admin-note">{t('dashboard.loading')}</p>
          : !data || data.orders.length === 0 ? <p className="admin-note">{t('dashboard.orders.empty')}</p> : (
            <>
              {narrow ? (
                /* A six-column table cannot be read on a phone, so each order
                   becomes a card with the same data and the same actions. */
                <ul className="admin-order-cards">
                  {data.orders.map((o) => (
                    <li key={o.code} className={`admin-order-card${o.deletedAt ? ' is-deleted-row' : ''}`}>
                      <div className="admin-order-card-top">
                        <div>
                          {/* An order code is an identifier: never translated,
                              always left to right. */}
                          <code dir="ltr">{o.code}</code>
                          <span className="admin-muted admin-block">{dateTime(o.createdAt)}</span>
                        </div>
                        <div className="admin-order-card-total">
                          <strong>{price(o.total)}</strong>
                          <span className="admin-muted admin-block">{t('dashboard.orders.itemCount', { count: num(o.items.length) })}</span>
                        </div>
                      </div>

                      <div className="admin-order-card-who">
                        <strong>{o.customer.name}</strong>
                        <a className="admin-order-card-phone" href={`tel:${o.customer.phone}`} dir="ltr">
                          <span className="fa-solid fa-phone" aria-hidden="true"></span> {o.customer.phone}
                        </a>
                      </div>

                      {o.deletedAt && <span className="admin-status is-cancelled">{t('dashboard.orders.deletedBadge')}</span>}

                      <div className="admin-order-card-status">
                        <label>{t('dashboard.orders.status')}</label>
                        <Select value={o.status} options={statusOptions}
                          disabled={busy || !!o.deletedAt}
                          onChange={(v) => changeStatus(o, v)} />
                      </div>

                      <div className="admin-order-card-actions">
                        <button className="admin-btn" type="button"
                          onClick={() => setExpanded(expanded === o.code ? null : o.code)}>
                          {expanded === o.code ? t('dashboard.orders.hideDetails') : t('dashboard.orders.details')}
                        </button>
                        {o.deletedAt
                          ? <button className="admin-btn" type="button" onClick={() => doRestore(o)}>{t('common.restore')}</button>
                          : <button className="admin-btn admin-btn-danger" type="button" onClick={() => setConfirmDelete(o)}>{t('common.delete')}</button>}
                      </div>

                      {expanded === o.code && (
                        <div className="admin-order-detail">
                          <div>
                            <h4>{t('dashboard.orders.deliveryHeading')}</h4>
                            <p>{o.customer.name}<br /><span dir="ltr">{o.customer.phone}</span>
                              {o.customer.email ? <><br /><span dir="ltr">{o.customer.email}</span></> : null}
                              <br />{t(`governorates.${o.customer.governorate}`)}<br />{o.customer.address}</p>
                            {o.notes && <><h4>{t('dashboard.orders.notesHeading')}</h4><p>{o.notes}</p></>}
                            <p className="admin-muted">
                              {t('dashboard.orders.payment', {
                                method: t(`payment.${o.paymentMethod}`),
                                status: t(`payment.${o.paymentStatus}`),
                              })}
                            </p>
                          </div>
                          <div>
                            <h4>{t('dashboard.orders.itemsHeading')}</h4>
                            <ul className="admin-item-lines">
                              {o.items.map((it, i) => (
                                <li key={i}>
                                  <span>{it.name} <span className="admin-muted">× {num(it.quantity)}</span></span>
                                  <strong>{price(it.lineTotal)}</strong>
                                </li>
                              ))}
                              <li className="admin-item-lines-total">
                                <span><strong>{t('dashboard.orders.total')}</strong></span>
                                <strong>{price(o.total)}</strong>
                              </li>
                            </ul>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>{t('dashboard.orders.colOrder')}</th>
                        <th>{t('dashboard.orders.colCustomer')}</th>
                        <th>{t('dashboard.orders.colTotal')}</th>
                        <th>{t('dashboard.orders.colStatus')}</th>
                        <th>{t('dashboard.orders.colPlaced')}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.orders.map((o) => (
                        <Fragment key={o.code}>
                          <tr className={o.deletedAt ? 'is-deleted-row' : ''}>
                            <td>
                              <code dir="ltr">{o.code}</code>
                              {o.deletedAt && <span className="admin-status is-cancelled admin-block">{t('dashboard.orders.deletedBadge')}</span>}
                            </td>
                            <td>
                              <strong>{o.customer.name}</strong>
                              <span className="admin-muted admin-block" dir="ltr">{o.customer.phone}</span>
                            </td>
                            <td>
                              {price(o.total)}
                              <span className="admin-muted admin-block">
                                {t('dashboard.orders.itemCount', { count: num(o.items.length) })}
                              </span>
                            </td>
                            <td>
                              <div className="admin-status-select">
                                <Select value={o.status} options={statusOptions}
                                  disabled={busy || !!o.deletedAt}
                                  onChange={(v) => changeStatus(o, v)} />
                              </div>
                            </td>
                            <td className="admin-muted">{dateTime(o.createdAt)}</td>
                            <td className="admin-row-actions">
                              <button className="admin-btn admin-btn-sm" type="button"
                                onClick={() => setExpanded(expanded === o.code ? null : o.code)}>
                                {expanded === o.code ? t('common.hide') : t('dashboard.orders.details')}
                              </button>
                              {o.deletedAt
                                ? <button className="admin-btn admin-btn-sm" type="button" onClick={() => doRestore(o)}>{t('common.restore')}</button>
                                : <button className="admin-btn admin-btn-sm admin-btn-danger" type="button" onClick={() => setConfirmDelete(o)}>{t('common.delete')}</button>}
                            </td>
                          </tr>
                          {expanded === o.code && (
                            <tr className="admin-detail-row">
                              <td colSpan={6}>
                                <div className="admin-order-detail">
                                  <div>
                                    <h4>{t('dashboard.orders.deliveryHeading')}</h4>
                                    <p>{o.customer.name}<br /><span dir="ltr">{o.customer.phone}</span>
                                      {o.customer.email ? <><br /><span dir="ltr">{o.customer.email}</span></> : null}
                                      <br />{t(`governorates.${o.customer.governorate}`)}<br />{o.customer.address}</p>
                                    {o.notes && <><h4>{t('dashboard.orders.notesHeading')}</h4><p>{o.notes}</p></>}
                                    <p className="admin-muted">
                                      {t('dashboard.orders.payment', {
                                        method: t(`payment.${o.paymentMethod}`),
                                        status: t(`payment.${o.paymentStatus}`),
                                      })}
                                    </p>
                                  </div>
                                  <div>
                                    <h4>{t('dashboard.orders.itemsHeading')}</h4>
                                    <table className="admin-table admin-table-plain">
                                      <tbody>
                                        {o.items.map((it, i) => (
                                          <tr key={i}>
                                            <td>{it.name}</td>
                                            <td className="admin-muted">× {num(it.quantity)}</td>
                                            <td>{price(it.unitPrice)}</td>
                                            <td><strong>{price(it.lineTotal)}</strong></td>
                                          </tr>
                                        ))}
                                        <tr>
                                          <td colSpan={3}><strong>{t('dashboard.orders.total')}</strong></td>
                                          <td><strong>{price(o.total)}</strong></td>
                                        </tr>
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="admin-pager">
                <button className="admin-btn admin-btn-sm" type="button"
                  disabled={data.page <= 1} onClick={() => goPage(data.page - 1)}>
                  {t('common.previous')}
                </button>
                <span className="admin-muted">
                  {t('dashboard.orders.pageOf', {
                    page: num(data.page), pages: num(data.totalPages), total: num(data.total),
                  })}
                </span>
                <button className="admin-btn admin-btn-sm" type="button"
                  disabled={data.page >= data.totalPages} onClick={() => goPage(data.page + 1)}>
                  {t('common.next')}
                </button>
              </div>
            </>
          )}
      </div>

      {confirmDelete && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <h3>{t('dashboard.orders.confirmDeleteTitle', { code: confirmDelete.code })}</h3>
            <p>{t('dashboard.orders.confirmDeleteText')}</p>
            <div className="admin-actions">
              <button className="admin-btn admin-btn-danger" type="button" disabled={busy}
                onClick={() => doDelete(confirmDelete)}>
                {busy ? t('dashboard.orders.deleting') : t('dashboard.orders.confirmDeleteCta')}
              </button>
              <button className="admin-btn admin-btn-ghost" type="button" onClick={() => setConfirmDelete(null)}>{t('common.cancel')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default OrdersPanel
