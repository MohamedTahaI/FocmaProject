import { useEffect, useState } from 'react'
import { adminApi } from '../api.js'
import Select from '../Select.jsx'
import { useLang } from '../../i18n/LanguageContext.jsx'

const toForm = (h) => ({
  title: h.title || '',
  titleAr: h.titleAr || '',
  description: h.description || '',
  descriptionAr: h.descriptionAr || '',
  ctaLabel: h.ctaLabel || '',
  ctaLabelAr: h.ctaLabelAr || '',
  ctaProductId: h.ctaProductId || '',
  images: (h.images || []).join('\n'),
  autoplaySeconds: String(Math.round((h.autoplayMs ?? 5200) / 100) / 10),
})

const toPayload = (f) => ({
  title: f.title.trim(),
  titleAr: f.titleAr.trim(),
  description: f.description.trim(),
  descriptionAr: f.descriptionAr.trim(),
  ctaLabel: f.ctaLabel.trim(),
  ctaLabelAr: f.ctaLabelAr.trim(),
  ctaProductId: f.ctaProductId,
  images: f.images.split('\n').map((s) => s.trim().replace(/^\/+/, '')).filter(Boolean),
  autoplayMs: Math.round(Number(f.autoplaySeconds) * 1000),
})

/** Edits the big slider at the top of the home page, in both languages. */
function HeroPanel() {
  const { t, num, localized, apiError } = useLang()
  const [form, setForm] = useState(null)
  const [products, setProducts] = useState([])
  const [fields, setFields] = useState({})
  const [msg, setMsg] = useState({ kind: '', text: '' })
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const load = () => adminApi.heroContent()
    .then((r) => { setForm(toForm(r.hero)); setProducts(r.products) })
    .catch((e) => setMsg({ kind: 'error', text: apiError(e) }))

  useEffect(() => { load() }, [])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg({ kind: '', text: '' }); setFields({})
    try {
      const r = await adminApi.updateHero(toPayload(form))
      setForm(toForm(r.hero))
      setMsg({ kind: 'success', text: t('dashboard.hero.saved') })
    } catch (err) {
      setMsg({ kind: 'error', text: apiError(err) })
      if (err.fields) setFields(err.fields)
    } finally { setBusy(false) }
  }

  const reset = async () => {
    setBusy(true)
    try {
      const r = await adminApi.resetHero()
      setForm(toForm(r.hero))
      setConfirmReset(false)
      setMsg({ kind: 'success', text: t('dashboard.hero.restored') })
    } catch (err) {
      setMsg({ kind: 'error', text: apiError(err) })
    } finally { setBusy(false) }
  }

  if (!form) return <p className="admin-note">{t('dashboard.loading')}</p>

  const imageList = form.images.split('\n').map((s) => s.trim()).filter(Boolean)

  return (
    <>
      {msg.text && <p className={msg.kind === 'success' ? 'admin-success' : 'admin-error'}>{msg.text}</p>}

      <form className="admin-card" onSubmit={save} noValidate>
        <h2>{t('dashboard.hero.heading')}</h2>
        <p className="admin-note">{t('dashboard.hero.lead')}</p>
        <p className="admin-note">{t('dashboard.products.arabicNote')}</p>

        {/* Each pair sets its own dir, so a field always matches the language it
            holds rather than the dashboard's current language. */}
        <div className="admin-grid-2">
          <div className="admin-field">
            <label>{t('dashboard.hero.headline')}</label>
            <input dir="ltr" value={form.title} onChange={set('title')} required />
            {fields.title && <span className="admin-field-error">{fields.title}</span>}
          </div>
          <div className="admin-field">
            <label>{t('dashboard.hero.headlineAr')}</label>
            <input dir="rtl" lang="ar" value={form.titleAr} onChange={set('titleAr')} />
            {fields.titleAr && <span className="admin-field-error">{fields.titleAr}</span>}
          </div>
          <div className="admin-field">
            <label>{t('dashboard.hero.buttonText')}</label>
            <input dir="ltr" value={form.ctaLabel} onChange={set('ctaLabel')} placeholder="Shop Now" />
          </div>
          <div className="admin-field">
            <label>{t('dashboard.hero.buttonTextAr')}</label>
            <input dir="rtl" lang="ar" value={form.ctaLabelAr} onChange={set('ctaLabelAr')} />
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label>{t('dashboard.hero.paragraph')}</label>
            <textarea dir="ltr" rows="4" value={form.description} onChange={set('description')} />
            {fields.description && <span className="admin-field-error">{fields.description}</span>}
          </div>
          <div className="admin-field">
            <label>{t('dashboard.hero.paragraphAr')}</label>
            <textarea dir="rtl" lang="ar" rows="4" value={form.descriptionAr} onChange={set('descriptionAr')} />
            {fields.descriptionAr && <span className="admin-field-error">{fields.descriptionAr}</span>}
          </div>
        </div>

        <div className="admin-grid-2">
          <div className="admin-field">
            <label>{t('dashboard.hero.buttonGoesTo')}</label>
            <Select
              value={form.ctaProductId}
              onChange={(v) => setForm((f) => ({ ...f, ctaProductId: v }))}
              options={[
                { value: '', label: t('dashboard.hero.noButton') },
                ...products.map((p) => ({ value: p.id, label: localized(p, 'name') })),
              ]}
            />
            {fields.ctaProductId && <span className="admin-field-error">{fields.ctaProductId}</span>}
          </div>
          <div className="admin-field">
            <label>{t('dashboard.hero.seconds')}</label>
            <input type="number" dir="ltr" min="2" max="20" step="0.1"
              value={form.autoplaySeconds} onChange={set('autoplaySeconds')} />
            {fields.autoplayMs && <span className="admin-field-error">{fields.autoplayMs}</span>}
          </div>
        </div>

        <div className="admin-field">
          <label>{t('dashboard.hero.images')} <em>{t('dashboard.hero.imagesHint')}</em></label>
          {/* File paths are not prose: left to right. */}
          <textarea dir="ltr" rows="5" value={form.images} onChange={set('images')}
            placeholder="images/products/product1-c1.jpeg" required />
          {fields.images && <span className="admin-field-error">{fields.images}</span>}
        </div>

        {imageList.length > 0 && (
          <div className="admin-hero-preview">
            {imageList.map((src, i) => (
              <figure key={src + i}>
                <img src={src} alt="" onError={(e) => { e.currentTarget.classList.add('is-broken') }} />
                <figcaption dir="ltr">{num(i + 1)}</figcaption>
              </figure>
            ))}
          </div>
        )}

        <div className="admin-actions">
          <button className="admin-btn admin-btn-primary" type="submit" disabled={busy}>
            {busy ? t('common.saving') : t('dashboard.hero.save')}
          </button>
          <button className="admin-btn admin-btn-ghost" type="button" onClick={() => setConfirmReset(true)}>
            {t('dashboard.hero.restore')}
          </button>
        </div>
      </form>

      {confirmReset && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <h3>{t('dashboard.hero.confirmRestoreTitle')}</h3>
            <p>{t('dashboard.hero.confirmRestoreText')}</p>
            <div className="admin-actions">
              <button className="admin-btn admin-btn-danger" type="button" disabled={busy} onClick={reset}>
                {busy ? t('dashboard.hero.restoring') : t('dashboard.hero.confirmRestoreCta')}
              </button>
              <button className="admin-btn admin-btn-ghost" type="button" onClick={() => setConfirmReset(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default HeroPanel
