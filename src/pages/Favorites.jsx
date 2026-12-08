import { Link } from 'react-router-dom'
import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import useScrollReveal from '../hooks/useScrollReveal'
import { useFavorites } from '../context/FavoritesContext'
import { useProducts } from '../context/ProductsContext'
import { useLang } from '../i18n/LanguageContext.jsx'

function Favorites() {
  const { ids } = useFavorites()
  const { products } = useProducts()
  const { t } = useLang()
  // Keep the shop's ordering rather than the order things were hearted in.
  const saved = products.filter((p) => ids.includes(p.id))

  // Declared after `saved` — the catalogue arrives asynchronously, so the
  // reveal pass has to re-run once the list actually has items.
  useScrollReveal(saved.length)

  return (
    <>
      <Hero title={t('favorites.title')} subtitle={t('favorites.subtitle')} />

      <div className="untree_co-section product-section before-footer-section">
        <div className="container">
          {saved.length === 0 ? (
            <div className="favorites-empty text-center">
              <span className="favorites-empty-icon fa fa-heart" aria-hidden="true"></span>
              <h2 className="section-title mb-3">{t('favorites.emptyTitle')}</h2>
              <p className="mb-4">{t('favorites.emptyText')}</p>
              <Link to="/shop" className="btn btn-primary">{t('favorites.browse')}</Link>
            </div>
          ) : (
            <div className="row">
              {saved.map((p, i) => (
                <div
                  className="col-6 col-md-4 col-lg-3 mb-4 mb-lg-5 reveal"
                  style={{ transitionDelay: `${(i % 4) * 80}ms` }}
                  key={p.id}
                >
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default Favorites
