import { useCallback, useEffect, useRef, useState } from 'react'
import { adminApi } from '../api.js'
import useIsNarrow from '../useIsNarrow.js'
import { useLang } from '../../i18n/LanguageContext.jsx'

const blank = {
  id: '', name: '', nameAr: '', subtitle: '', subtitleAr: '',
  price: '', oldPrice: '', badge: '', badgeAr: '',
  description: '', descriptionAr: '', details: '', detailsAr: '',
  images: '', featured: false, inStock: true,
}

const toForm = (p) => ({
  id: p.id,
  name: p.name, nameAr: p.nameAr || '',
  subtitle: p.subtitle || '', subtitleAr: p.subtitleAr || '',
  price: String(p.price), oldPrice: p.oldPrice == null ? '' : String(p.oldPrice),
  badge: p.badge || '', badgeAr: p.badgeAr || '',
  description: p.description || '', descriptionAr: p.descriptionAr || '',
  details: (p.details || []).join('\n'),
  detailsAr: (p.detailsAr || []).join('\n'),
  images: (p.images || []).join('\n'),
  featured: !!p.featured, inStock: !!p.inStock,
})

/** Form -> API payload. The server validates all of this again. */
const lines = (value) => value.split('\n').map((s) => s.trim()).filter(Boolean)

const toPayload = (f) => ({
  id: f.id.trim() || undefined,
  name: f.name.trim(),
  nameAr: f.nameAr.trim(),
  subtitle: f.subtitle.trim(),
  subtitleAr: f.subtitleAr.trim(),
  price: Number(f.price),
  oldPrice: f.oldPrice === '' ? null : Number(f.oldPrice),
  badge: f.badge.trim(),
  badgeAr: f.badgeAr.trim(),
  description: f.description.trim(),
  descriptionAr: f.descriptionAr.trim(),
  details: lines(f.details),
  detailsAr: lines(f.detailsAr),
  images: f.images.split('\n').map((s) => s.trim().replace(/^\/+/, '')).filter(Boolean),
  featured: !!f.featured,
  inStock: !!f.inStock,
})

function ProductsPanel() {
  const narrow = useIsNarrow()
  const { t, tn, price: money, num, localized, apiError } = useLang()
  const formRef = useRef(null)
  const [moving, setMoving] = useState(false)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(null)      // null | 'new' | product id
  const [form, setForm] = useState(blank)
  const [fields, setFields] = useState({})
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const res = await adminApi.products()
      setItems(res.products)
    } catch (err) {
      setError(apiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // The form renders above the list, so on a long page — and on any phone —
  // tapping Edit would otherwise change something off screen with no visible
  // feedback. Scroll to it once React has painted it.
  useEffect(() => {
    if (!editing || !formRef.current) return
    formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [editing])

  const startNew = () => { setEditing('new'); setForm(blank); setFields({}); setNotice('') }
  const startEdit = (p) => { setEditing(p.id); setForm(toForm(p)); setFields({}); setNotice('') }
  const cancel = () => { setEditing(null); setFields({}) }

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setError(''); setFields({})
    try {
      const payload = toPayload(form)
      if (editing === 'new') await adminApi.createProduct(payload)
      else await adminApi.updateProduct(editing, payload)
      setNotice(editing === 'new' ? t('dashboard.products.created') : t('dashboard.products.saved'))
      setEditing(null)
      await load()
    } catch (err) {
      setError(apiError(err))
      if (err.fields) setFields(err.fields)
    } finally {
      setBusy(false)
    }
  }

  const doDelete = async (p) => {
    setBusy(true); setError('')
    try {
      await adminApi.deleteProduct(p.id)
      setNotice(t('dashboard.products.archived', { name: localized(p, 'name') }))
      setConfirmDelete(null)
      await load()
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  /**
   * Moves one product and writes the new order.
   *
   * The list is reordered locally first so the card visibly moves straight
   * away, then the full id list goes to the server, which is the only place
   * the position is actually stored. A failure reloads, so what is on screen
   * always matches the database.
   */
  const move = async (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= items.length || moving) return

    const next = items.slice()
    ;[next[index], next[target]] = [next[target], next[index]]
    setItems(next)
    setMoving(true); setError(''); setNotice('')
    try {
      const res = await adminApi.reorderProducts(next.map((x) => x.id))
      setItems(res.products)
      setNotice(t('dashboard.products.orderSaved'))
    } catch (err) {
      setError(apiError(err))
      await load()
    } finally {
      setMoving(false)
    }
  }

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [k]: v }))
  }

  return (
    <>
      <div className="admin-bar">
        <p className="admin-muted">
          {tn('dashboard.products.count', items.length, { count: num(items.length) })}
          <span className="admin-block">{t('dashboard.products.orderHint')}</span>
        </p>
        <button className="admin-btn admin-btn-primary" type="button" onClick={startNew}>
          <span className="fa-solid fa-plus" aria-hidden="true"></span> {t('dashboard.products.newProduct')}
        </button>
      </div>

      {notice && <p className="admin-success">{notice}</p>}
      {error && !editing && <p className="admin-error">{error}</p>}

      {editing && (
        <form className="admin-card" onSubmit={save} noValidate ref={formRef}>
          <h2>
            {editing === 'new'
              ? t('dashboard.products.newHeading')
              : t('dashboard.products.editHeading', { name: form.name })}
          </h2>
          <p className="admin-note">{t('dashboard.products.arabicNote')}</p>

          <div className="admin-grid-2">
            <div className="admin-field">
              <label>{t('dashboard.products.fields.name')}</label>
              <input dir="ltr" value={form.name} onChange={set('name')} required />
              {fields.name && <span className="admin-field-error">{fields.name}</span>}
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.nameAr')}</label>
              {/* Explicit dir on each pair, so the field always matches the
                  language it holds rather than the dashboard's language. */}
              <input dir="rtl" lang="ar" value={form.nameAr} onChange={set('nameAr')} />
              {fields.nameAr && <span className="admin-field-error">{fields.nameAr}</span>}
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.subtitle')}</label>
              <input dir="ltr" value={form.subtitle} onChange={set('subtitle')} />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.subtitleAr')}</label>
              <input dir="rtl" lang="ar" value={form.subtitleAr} onChange={set('subtitleAr')} />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.badge')}</label>
              <input dir="ltr" value={form.badge} onChange={set('badge')} placeholder="Best Seller" />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.badgeAr')}</label>
              <input dir="rtl" lang="ar" value={form.badgeAr} onChange={set('badgeAr')} />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.id')} {editing === 'new' && <em>{t('dashboard.products.fields.idHint')}</em>}</label>
              {/* A slug is part of a URL: always left to right. */}
              <input dir="ltr" value={form.id} onChange={set('id')} disabled={editing !== 'new'}
                placeholder="cobra-stitch" />
              {fields.id && <span className="admin-field-error">{fields.id}</span>}
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.price')}</label>
              <input type="number" dir="ltr" min="0" step="1" value={form.price} onChange={set('price')} required />
              {fields.price && <span className="admin-field-error">{fields.price}</span>}
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.oldPrice')} <em>{t('dashboard.products.fields.oldPriceHint')}</em></label>
              <input type="number" dir="ltr" min="0" step="1" value={form.oldPrice} onChange={set('oldPrice')} />
            </div>
          </div>

          <div className="admin-grid-2">
            <div className="admin-field">
              <label>{t('dashboard.products.fields.description')}</label>
              <textarea dir="ltr" rows="3" value={form.description} onChange={set('description')} />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.descriptionAr')}</label>
              <textarea dir="rtl" lang="ar" rows="3" value={form.descriptionAr} onChange={set('descriptionAr')} />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.details')} <em>{t('dashboard.products.fields.detailsHint')}</em></label>
              <textarea dir="ltr" rows="4" value={form.details} onChange={set('details')} />
            </div>
            <div className="admin-field">
              <label>{t('dashboard.products.fields.detailsAr')} <em>{t('dashboard.products.fields.detailsHint')}</em></label>
              <textarea dir="rtl" lang="ar" rows="4" value={form.detailsAr} onChange={set('detailsAr')} />
            </div>
          </div>

          <div className="admin-field">
            <label>{t('dashboard.products.fields.images')} <em>{t('dashboard.products.fields.imagesHint')}</em></label>
            {/* File paths are not prose: left to right. */}
            <textarea dir="ltr" rows="4" value={form.images} onChange={set('images')}
              placeholder="images/products/p4-cobra/nobg-1.png" required />
            {fields.images && <span className="admin-field-error">{fields.images}</span>}
          </div>

          <div className="admin-checks">
            <label><input type="checkbox" checked={form.featured} onChange={set('featured')} /> {t('dashboard.products.fields.featured')}</label>
            <label><input type="checkbox" checked={form.inStock} onChange={set('inStock')} /> {t('dashboard.products.fields.inStock')}</label>
          </div>

          {error && <p className="admin-error">{error}</p>}

          <div className="admin-actions">
            <button className="admin-btn admin-btn-primary" type="submit" disabled={busy}>
              {busy ? t('common.saving') : t('dashboard.products.saveProduct')}
            </button>
            <button className="admin-btn admin-btn-ghost" type="button" onClick={cancel}>{t('common.cancel')}</button>
          </div>
        </form>
      )}

      <div className="admin-card">
        {loading ? <p className="admin-note">{t('dashboard.loading')}</p> : items.length === 0 ? (
          <p className="admin-note">{t('dashboard.products.empty')}</p>
        ) : (
          narrow ? (
            /* Card per product on a phone: the table needs 620px to be legible
               and forced a sideways scroll that hid the price and the buttons.
               The image runs the full height of the name/id/price block, with
               the live and home badges in the top right corner. */
            <ul className="admin-product-cards">
              {items.map((p, i) => (
                <li key={p.id} className="admin-product-card">
                  <span className="admin-product-card-flags">
                    {p.inStock
                      ? <span className="admin-status is-confirmed">{t('dashboard.products.live')}</span>
                      : <span className="admin-status is-cancelled">{t('dashboard.products.hidden')}</span>}
                    {p.featured && <span className="admin-status is-completed">{t('dashboard.products.onHome')}</span>}
                  </span>

                  <img className="admin-thumb" src={p.images[0]} alt="" />

                  <div className="admin-product-card-body">
                    <strong>{localized(p, 'name')}</strong>
                    {/* A slug is part of a URL: left to right. */}
                    <span className="admin-muted admin-block"><code dir="ltr">{p.id}</code></span>
                    <p className="admin-product-card-price">
                      {money(p.price)}
                      {p.oldPrice ? <span className="admin-muted"> <s>{money(p.oldPrice)}</s></span> : null}
                    </p>
                  </div>

                  <div className="admin-product-card-actions">
                    <span className="admin-reorder" role="group"
                      aria-label={t('dashboard.products.moveInShop', { name: localized(p, 'name') })}>
                      <button className="admin-btn admin-btn-icon" type="button" disabled={moving || i === 0}
                        title={t('dashboard.products.moveUp')}
                        aria-label={t('dashboard.products.moveUpOf', { name: localized(p, 'name') })}
                        onClick={() => move(i, -1)}>
                        <span className="fa-solid fa-arrow-up" aria-hidden="true"></span>
                      </button>
                      {/* The position is a number, not prose: left to right. */}
                      <span className="admin-reorder-pos" aria-hidden="true" dir="ltr">{num(i + 1)}</span>
                      <button className="admin-btn admin-btn-icon" type="button" disabled={moving || i === items.length - 1}
                        title={t('dashboard.products.moveDown')}
                        aria-label={t('dashboard.products.moveDownOf', { name: localized(p, 'name') })}
                        onClick={() => move(i, 1)}>
                        <span className="fa-solid fa-arrow-down" aria-hidden="true"></span>
                      </button>
                    </span>
                    <button className="admin-btn" type="button" onClick={() => startEdit(p)}>{t('common.edit')}</button>
                    <button className="admin-btn admin-btn-danger" type="button" onClick={() => setConfirmDelete(p)}>{t('dashboard.products.archive')}</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('dashboard.products.colOrder')}</th>
                    <th></th>
                    <th>{t('dashboard.products.colName')}</th>
                    <th>{t('dashboard.products.colPrice')}</th>
                    <th>{t('dashboard.products.colHome')}</th>
                    <th>{t('dashboard.products.colVisible')}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p, i) => (
                    <tr key={p.id}>
                      <td>
                        <span className="admin-reorder" role="group"
                          aria-label={t('dashboard.products.moveInShop', { name: localized(p, 'name') })}>
                          <button className="admin-btn admin-btn-icon" type="button" disabled={moving || i === 0}
                            title={t('dashboard.products.moveUp')}
                            aria-label={t('dashboard.products.moveUpOf', { name: localized(p, 'name') })}
                            onClick={() => move(i, -1)}>
                            <span className="fa-solid fa-arrow-up" aria-hidden="true"></span>
                          </button>
                          {/* The position is a number, not prose: left to right. */}
                          <span className="admin-reorder-pos" aria-hidden="true" dir="ltr">{num(i + 1)}</span>
                          <button className="admin-btn admin-btn-icon" type="button" disabled={moving || i === items.length - 1}
                            title={t('dashboard.products.moveDown')}
                            aria-label={t('dashboard.products.moveDownOf', { name: localized(p, 'name') })}
                            onClick={() => move(i, 1)}>
                            <span className="fa-solid fa-arrow-down" aria-hidden="true"></span>
                          </button>
                        </span>
                      </td>
                      <td className="admin-thumb-cell">
                        <img className="admin-thumb" src={p.images[0]} alt="" />
                      </td>
                      <td>
                        <strong>{localized(p, 'name')}</strong>
                        {/* A slug is part of a URL: left to right. */}
                        <span className="admin-muted admin-block"><code dir="ltr">{p.id}</code></span>
                      </td>
                      <td>
                        {money(p.price)}
                        {p.oldPrice ? <span className="admin-muted admin-block"><s>{money(p.oldPrice)}</s></span> : null}
                      </td>
                      <td>
                        {p.featured
                          ? <span className="admin-status is-completed">{t('dashboard.products.yes')}</span>
                          : <span className="admin-muted">{t('dashboard.products.no')}</span>}
                      </td>
                      <td>
                        {p.inStock
                          ? <span className="admin-status is-confirmed">{t('dashboard.products.live')}</span>
                          : <span className="admin-status is-cancelled">{t('dashboard.products.hidden')}</span>}
                      </td>
                      <td className="admin-row-actions">
                        <button className="admin-btn admin-btn-sm" type="button" onClick={() => startEdit(p)}>{t('common.edit')}</button>
                        <button className="admin-btn admin-btn-sm admin-btn-danger" type="button" onClick={() => setConfirmDelete(p)}>{t('dashboard.products.archive')}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {confirmDelete && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <h3>{t('dashboard.products.confirmArchiveTitle', { name: localized(confirmDelete, 'name') })}</h3>
            <p>{t('dashboard.products.confirmArchiveText')}</p>
            <div className="admin-actions">
              <button className="admin-btn admin-btn-danger" type="button" disabled={busy}
                onClick={() => doDelete(confirmDelete)}>
                {busy ? t('dashboard.products.archiving') : t('dashboard.products.confirmArchiveCta')}
              </button>
              <button className="admin-btn admin-btn-ghost" type="button" onClick={() => setConfirmDelete(null)}>{t('common.cancel')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ProductsPanel
