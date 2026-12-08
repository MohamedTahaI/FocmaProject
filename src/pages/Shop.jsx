import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import useScrollReveal from '../hooks/useScrollReveal'
import { useProducts } from '../context/ProductsContext'
import { useLang } from '../i18n/LanguageContext.jsx'

function Shop() {
  const { products, status, error } = useProducts()
  const { t } = useLang()
  useScrollReveal(products.length)

  return (
    <>
      <Hero title={t('shop.title')} subtitle={t('shop.subtitle')} />

      <div className="untree_co-section product-section before-footer-section">
        <div className="container">
          {status === 'loading' && <p className="catalogue-note">{t('shop.loading')}</p>}
          {status === 'error' && (
            <p className="catalogue-note is-error">{t('shop.loadFailed', { error })}</p>
          )}
          {status === 'ready' && products.length === 0 && (
            <p className="catalogue-note">{t('shop.empty')}</p>
          )}
          <div className="row">
            {products.map((p, i) => (
              <div
                className="col-6 col-md-4 col-lg-3 mb-4 mb-lg-5 reveal"
                style={{ transitionDelay: `${(i % 4) * 80}ms` }}
                key={p.id}
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export default Shop
