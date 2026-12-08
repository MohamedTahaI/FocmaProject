import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Hero from '../components/Hero'
import useScrollReveal from '../hooks/useScrollReveal'
import { useCart } from '../context/CartContext'
import { useLang } from '../i18n/LanguageContext.jsx'
import { ORDERS_ENDPOINT, PAYMENT_METHOD, WHATSAPP_NUMBER } from '../config'
import { isApiConfigured, publicApi } from '../admin/api.js'

// Delivery is nationwide, so the address is free text and this only drives the
// dropdown used for routing the order. The values are the stable keys stored
// with the order; the label shown to the customer is translated.
const governorates = [
  'Cairo', 'Giza', 'Alexandria', 'Qalyubia', 'Port Said', 'Suez', 'Dakahlia',
  'Sharqia', 'Gharbia', 'Monufia', 'Beheira', 'Kafr El Sheikh', 'Damietta',
  'Ismailia', 'Fayoum', 'Beni Suef', 'Minya', 'Asyut', 'Sohag', 'Qena',
  'Luxor', 'Aswan', 'Red Sea', 'New Valley', 'Matrouh', 'North Sinai', 'South Sinai',
]

const emptyForm = { name: '', phone: '', email: '', governorate: '', address: '', notes: '' }

function Checkout() {
  const { items, total, clear } = useCart()
  const { t, price, num, localized } = useLang()
  const navigate = useNavigate()
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [failed, setFailed] = useState('')

  useScrollReveal()

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = t('checkout.errors.name')
    // Egyptian mobile numbers: 11 digits starting 01, optionally +20 prefixed.
    const digits = form.phone.replace(/[^0-9]/g, '')
    if (!digits) next.phone = t('checkout.errors.phone')
    else if (!/^(20)?01[0-9]{9}$/.test(digits)) next.phone = t('checkout.errors.phoneFormat')
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = t('checkout.errors.email')
    if (!form.governorate) next.governorate = t('checkout.errors.governorate')
    if (!form.address.trim()) next.address = t('checkout.errors.address')
    setErrors(next)
    return Object.keys(next).length === 0
  }

  // The sheet and WhatsApp fallbacks are read by the workshop, so they stay in
  // the stable English field names with the raw governorate key.
  const buildOrder = () => ({
    placedAt: new Date().toISOString(),
    name: form.name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    governorate: form.governorate,
    address: form.address.trim(),
    notes: form.notes.trim(),
    items: items.map((i) => `${i.name} x${i.qty} = EGP ${(i.price * i.qty).toFixed(2)}`).join('; '),
    total: total.toFixed(2),
    payment: PAYMENT_METHOD,
  })

  const whatsappFallback = (order) => {
    const w = (key) => t(`checkout.whatsapp.${key}`)
    const lines = [
      w('heading'),
      `${w('name')}: ${order.name}`,
      `${w('phone')}: ${order.phone}`,
      order.email ? `${w('email')}: ${order.email}` : null,
      `${w('governorate')}: ${t(`governorates.${order.governorate}`)}`,
      `${w('address')}: ${order.address}`,
      order.notes ? `${w('notes')}: ${order.notes}` : null,
      '',
      ...items.map((i) => `${localized(i, 'name')} x${i.qty} — ${price(i.price * i.qty)}`),
      `${w('total')}: ${price(total)}`,
      `${w('payment')}: ${t('payment.COD')}`,
    ].filter(Boolean)
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || !validate()) return

    const order = buildOrder()
    setSubmitting(true)
    setFailed('')

    // Preferred path: store the order in the database. Only ids and quantities
    // are sent — the server prices the order itself, so the total cannot be
    // tampered with from here.
    if (isApiConfigured()) {
      try {
        const res = await publicApi.createOrder({
          customer: {
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            governorate: form.governorate,
            address: form.address.trim(),
          },
          notes: form.notes.trim(),
          items: items.map((i) => ({ productId: i.id, quantity: i.qty })),
        })
        clear()
        navigate('/thankyou', { state: { code: res.order?.code } })
        return
      } catch (err) {
        // Fall through to the other channels rather than losing the order.
        setFailed(err.message || t('checkout.failedGeneric'))
        setSubmitting(false)
        return
      }
    }

    if (!ORDERS_ENDPOINT) {
      // No sheet configured yet — send the order over WhatsApp instead so the
      // customer is never left without a way to place it.
      whatsappFallback(order)
      clear()
      setSubmitting(false)
      navigate('/thankyou')
      return
    }

    try {
      // Apps Script web apps do not return CORS headers, so the response is
      // opaque; a resolved fetch is our success signal.
      await fetch(ORDERS_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(order),
      })
      clear()
      navigate('/thankyou')
    } catch {
      setFailed(t('checkout.failedSend'))
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <>
        <Hero title={t('checkout.title')} />
        <div className="untree_co-section before-footer-section">
          <div className="container text-center">
            <h2 className="section-title mb-3">{t('checkout.emptyTitle')}</h2>
            <p className="mb-4">{t('checkout.emptyText')}</p>
            <Link to="/shop" className="btn btn-primary">{t('checkout.browse')}</Link>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Hero title={t('checkout.title')} subtitle={t('checkout.subtitle')} />

      <div className="untree_co-section checkout-section before-footer-section">
        <div className="container">
          <form onSubmit={handleSubmit} noValidate>
            <div className="row gx-lg-5">
              <div className="col-lg-7 mb-5 mb-lg-0 reveal">
                <div className="checkout-card">
                  <h2 className="section-title mb-1">{t('checkout.detailsTitle')}</h2>
                  <p className="mb-4">{t('checkout.detailsLead')}</p>

                  <div className="form-group">
                    <label className="text-black" htmlFor="c_name">{t('checkout.name')} <span className="text-danger">*</span></label>
                    <input type="text" className={`form-control${errors.name ? ' is-invalid' : ''}`} id="c_name" value={form.name} onChange={update('name')} autoComplete="name" />
                    {errors.name && <span className="field-error">{errors.name}</span>}
                  </div>

                  <div className="row">
                    <div className="col-12 col-sm-6">
                      <div className="form-group">
                        <label className="text-black" htmlFor="c_phone">{t('checkout.phone')} <span className="text-danger">*</span></label>
                        {/* A phone number reads left to right in any language. */}
                        <input type="tel" dir="ltr" className={`form-control${errors.phone ? ' is-invalid' : ''}`} id="c_phone" value={form.phone} onChange={update('phone')} placeholder={t('checkout.phonePlaceholder')} autoComplete="tel" />
                        {errors.phone && <span className="field-error">{errors.phone}</span>}
                      </div>
                    </div>
                    <div className="col-12 col-sm-6">
                      <div className="form-group">
                        <label className="text-black" htmlFor="c_email">{t('checkout.email')} <span className="text-muted-optional">{t('checkout.optional')}</span></label>
                        <input type="email" dir="ltr" className={`form-control${errors.email ? ' is-invalid' : ''}`} id="c_email" value={form.email} onChange={update('email')} autoComplete="email" />
                        {errors.email && <span className="field-error">{errors.email}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="text-black" htmlFor="c_gov">{t('checkout.governorate')} <span className="text-danger">*</span></label>
                    <select id="c_gov" className={`form-control${errors.governorate ? ' is-invalid' : ''}`} value={form.governorate} onChange={update('governorate')}>
                      <option value="">{t('checkout.chooseGovernorate')}</option>
                      {governorates.map((g) => <option value={g} key={g}>{t(`governorates.${g}`)}</option>)}
                    </select>
                    {errors.governorate && <span className="field-error">{errors.governorate}</span>}
                  </div>

                  <div className="form-group">
                    <label className="text-black" htmlFor="c_address">{t('checkout.address')} <span className="text-danger">*</span></label>
                    <textarea className={`form-control${errors.address ? ' is-invalid' : ''}`} id="c_address" rows="3" value={form.address} onChange={update('address')} placeholder={t('checkout.addressPlaceholder')} />
                    {errors.address && <span className="field-error">{errors.address}</span>}
                  </div>

                  <div className="form-group mb-0">
                    <label className="text-black" htmlFor="c_notes">{t('checkout.notes')} <span className="text-muted-optional">{t('checkout.optional')}</span></label>
                    <textarea className="form-control" id="c_notes" rows="3" value={form.notes} onChange={update('notes')} placeholder={t('checkout.notesPlaceholder')} />
                  </div>
                </div>
              </div>

              <div className="col-lg-5 reveal">
                <div className="checkout-card checkout-summary">
                  <h2 className="section-title mb-4">{t('checkout.orderTitle')}</h2>

                  <ul className="order-lines list-unstyled">
                    {items.map((item) => (
                      <li key={item.id}>
                        <span className="order-line-name">
                          <img src={item.img} alt="" />
                          <span>{localized(item, 'name')} <b>&times;{num(item.qty)}</b></span>
                        </span>
                        <span className="order-line-total">{price(item.price * item.qty)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="order-total-row">
                    <span>{t('checkout.subtotal')}</span>
                    <span>{price(total)}</span>
                  </div>
                  <div className="order-total-row">
                    <span>{t('checkout.delivery')}</span>
                    <span className="order-delivery-note">{t('checkout.deliveryNote')}</span>
                  </div>
                  <div className="order-total-row is-grand">
                    <span>{t('checkout.total')}</span>
                    <strong>{price(total)}</strong>
                  </div>

                  <div className="payment-method">
                    <span className="payment-method-icon fa-solid fa-money-bill-wave" aria-hidden="true"></span>
                    <span>
                      <b>{t('payment.COD')}</b>
                      <small>{t('checkout.paymentNote')}</small>
                    </span>
                  </div>

                  {failed && <p className="checkout-error" role="alert">{failed}</p>}

                  <button type="submit" className="btn btn-primary btn-place-order" disabled={submitting}>
                    {submitting ? t('checkout.placing') : t('checkout.placeOrder')}
                  </button>
                  <Link to="/cart" className="checkout-back">{t('checkout.backToCart')}</Link>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

export default Checkout
