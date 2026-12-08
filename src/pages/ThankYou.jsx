import { Link, useLocation } from 'react-router-dom'
import Hero from '../components/Hero'
import { useLang } from '../i18n/LanguageContext.jsx'

function ThankYou() {
  const { t } = useLang()
  // Checkout passes the code through router state when the API accepted the order.
  const code = useLocation().state?.code

  return (
    <>
      <Hero title={t('thankYou.heroTitle')} subtitle={t('thankYou.heroSubtitle')} />

      <div className="untree_co-section before-footer-section">
        <div className="container">
          <div className="row">
            <div className="col-lg-7 mx-auto text-center">
              <span className="thankyou-icon" aria-hidden="true">
                <span className="fa-solid fa-check"></span>
              </span>
              <h2 className="section-title mb-3">{t('thankYou.title')}</h2>
              <p className="mb-4">{t('thankYou.text', { method: t('payment.COD') })}</p>

              {code && (
                <p className="thankyou-code mb-4">
                  <span className="d-block">{t('thankYou.orderCode')}</span>
                  {/* An order code is an identifier: always left to right. */}
                  <code dir="ltr">{code}</code>
                </p>
              )}

              <p className="mb-0">
                <Link to="/shop" className="btn btn-primary">{t('thankYou.backToShop')}</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default ThankYou
