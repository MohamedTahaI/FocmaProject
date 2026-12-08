import { Link, useNavigate } from 'react-router-dom'
import Hero from '../components/Hero'
import useScrollReveal from '../hooks/useScrollReveal'
import { useCart } from '../context/CartContext'
import { useLang } from '../i18n/LanguageContext.jsx'

function Cart() {
  const { items, total, changeQty, removeItem } = useCart()
  const { t, price, num, localized, isRtl } = useLang()
  const navigate = useNavigate()

  useScrollReveal()

  if (items.length === 0) {
    return (
      <>
        <Hero title={t('cart.title')} />
        <div className="untree_co-section before-footer-section">
          <div className="container">
            <div className="cart-empty text-center">
              <h2 className="section-title mb-3">{t('cart.emptyTitle')}</h2>
              <p className="mb-4">{t('cart.emptyText')}</p>
              <Link to="/shop" className="btn btn-primary">{t('cart.browse')}</Link>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Hero title={t('cart.title')} subtitle={t('cart.subtitle')} />

      <div className="untree_co-section cart-section before-footer-section">
        <div className="container">
          <div className="row gx-lg-5">
            <div className="col-lg-8 mb-5 mb-lg-0 reveal">
              <ul className="cart-list list-unstyled">
                {items.map((item) => {
                  // Cart lines carry both names; localized() falls back to the
                  // English one for entries saved before Arabic existed.
                  const name = localized(item, 'name')
                  return (
                    <li className="cart-row" key={item.id}>
                      <Link to={`/shop/product/${item.id}`} className="cart-row-thumb">
                        <img src={item.img} alt={name} />
                      </Link>

                      <div className="cart-row-info">
                        <Link to={`/shop/product/${item.id}`} className="cart-row-name">{name}</Link>
                        <span className="cart-row-unit">{t('cart.each', { price: price(item.price) })}</span>
                      </div>

                      <div className="cart-qty" role="group" aria-label={t('cart.quantityFor', { name })}>
                        <button
                          type="button"
                          className="cart-qty-btn"
                          onClick={() => changeQty(item.id, -1)}
                          aria-label={t('cart.decreaseOf', { name })}
                        >
                          &minus;
                        </button>
                        <span className="cart-qty-value" aria-live="polite">{num(item.qty)}</span>
                        <button
                          type="button"
                          className="cart-qty-btn"
                          onClick={() => changeQty(item.id, 1)}
                          aria-label={t('cart.increaseOf', { name })}
                        >
                          +
                        </button>
                      </div>

                      <span className="cart-row-total">{price(item.price * item.qty)}</span>

                      <button
                        type="button"
                        className="cart-row-remove"
                        onClick={() => removeItem(item.id)}
                        aria-label={t('cart.removeOf', { name })}
                      >
                        <span className="fa-solid fa-xmark" aria-hidden="true"></span>
                      </button>
                    </li>
                  )
                })}
              </ul>

              <Link to="/shop" className="cart-continue">
                {/* "Back" points the way the language came from. */}
                <span className={`fa-solid fa-arrow-${isRtl ? 'right' : 'left'}`} aria-hidden="true"></span>{' '}
                {t('cart.continueShopping')}
              </Link>
            </div>

            <div className="col-lg-4 reveal">
              <div className="cart-summary">
                <h2 className="section-title mb-4">{t('cart.summaryTitle')}</h2>

                <div className="order-total-row">
                  <span>{t('cart.subtotal')}</span>
                  <span>{price(total)}</span>
                </div>
                <div className="order-total-row">
                  <span>{t('cart.delivery')}</span>
                  <span className="order-delivery-note">{t('cart.deliveryNote')}</span>
                </div>
                <div className="order-total-row is-grand">
                  <span>{t('cart.total')}</span>
                  <strong>{price(total)}</strong>
                </div>

                <div className="payment-method">
                  <span className="payment-method-icon fa-solid fa-money-bill-wave" aria-hidden="true"></span>
                  <span>
                    <b>{t('payment.COD')}</b>
                    <small>{t('cart.payInCash')}</small>
                  </span>
                </div>

                <button className="btn btn-primary btn-place-order" onClick={() => navigate('/checkout')}>
                  {t('cart.checkout')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Cart
