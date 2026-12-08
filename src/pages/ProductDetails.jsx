import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import useScrollReveal from '../hooks/useScrollReveal'
import { useProducts } from '../context/ProductsContext'
import { useLang } from '../i18n/LanguageContext.jsx'

function ProductDetails() {
  const { id } = useParams()
  const { products, status, getProductById } = useProducts()
  const product = getProductById(id)
  const [active, setActive] = useState(0)
  const [added, setAdded] = useState(false)
  const { addItem } = useCart()
  const { isFavorite, toggle } = useFavorites()
  const { t, price, num, localized, badge: badgeText, isRtl } = useLang()

  useScrollReveal(product ? product.id : status)

  // The catalogue is fetched, so on a direct page load it is briefly absent —
  // show a placeholder rather than flashing "not found".
  if (status === 'loading') {
    return (
      <div className="untree_co-section before-footer-section">
        <div className="container">
          <p className="catalogue-note">{t('product.loading')}</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <>
        <Hero title={t('product.notFoundTitle')} />
        <div className="untree_co-section before-footer-section">
          <div className="container text-center">
            <p className="mb-4">{t('product.notFoundText')}</p>
            <Link to="/shop" className="btn">{t('product.backToShop')}</Link>
          </div>
        </div>
      </>
    )
  }

  const { images } = product
  const title = localized(product, 'title')
  const subtitle = localized(product, 'subtitle')
  const badge = badgeText(product)
  const description = localized(product, 'description')
  const details = localized(product, 'details') || []
  const favorite = isFavorite(product.id)

  const go = (next) => setActive((next + images.length) % images.length)

  const handleAdd = () => {
    addItem(product)
    setAdded(true)
  }

  const related = products.filter((p) => p.id !== product.id).slice(0, 4)

  return (
    <>
      <div className="untree_co-section product-detail-section before-footer-section">
        <div className="container">
          <nav className="product-breadcrumb" aria-label={t('product.breadcrumb')}>
            <Link to="/">{t('nav.home')}</Link>
            <span aria-hidden="true">/</span>
            <Link to="/shop">{t('nav.shop')}</Link>
            <span aria-hidden="true">/</span>
            <span className="current">{title}</span>
          </nav>

          <div className="row gx-lg-5 align-items-start">
            {/* LEFT: gallery */}
            <div className="col-lg-7 mb-5 mb-lg-0 reveal">
              <div className="product-gallery">
                <div className="product-gallery-main">
                  {images.map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      className={`product-gallery-img${i === active ? ' is-active' : ''}`}
                      alt={t('product.viewNumber', { name: title, number: num(i + 1) })}
                    />
                  ))}

                  {images.length > 1 && (
                    <>
                      {/* Previous/next follow the reading direction: in Arabic
                          the previous image is the one to the right. */}
                      <button
                        className="gallery-arrow gallery-arrow-prev"
                        type="button"
                        onClick={() => go(active - 1)}
                        aria-label={t('product.previousImage')}
                      >
                        <span className={`fa fa-chevron-${isRtl ? 'right' : 'left'}`}></span>
                      </button>
                      <button
                        className="gallery-arrow gallery-arrow-next"
                        type="button"
                        onClick={() => go(active + 1)}
                        aria-label={t('product.nextImage')}
                      >
                        <span className={`fa fa-chevron-${isRtl ? 'left' : 'right'}`}></span>
                      </button>
                      <span className="gallery-counter" dir="ltr">
                        {t('product.counter', { current: num(active + 1), total: num(images.length) })}
                      </span>
                    </>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="product-gallery-thumbs">
                    {images.map((src, i) => (
                      <button
                        key={src}
                        type="button"
                        className={`gallery-thumb${i === active ? ' is-active' : ''}`}
                        onClick={() => setActive(i)}
                        aria-label={t('product.showImage', { number: num(i + 1) })}
                      >
                        <img src={src} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: info */}
            <div className="col-lg-5 reveal">
              <div className="product-detail-info">
                {badge && <span className="product-detail-badge">{badge}</span>}
                <h1 className="product-detail-title">{title}</h1>
                <p className="product-detail-subtitle">{subtitle}</p>

                <div className="product-detail-price">
                  {product.oldPriceNumber && <s>{price(product.oldPriceNumber)}</s>}
                  <strong>{price(product.priceNumber)}</strong>
                </div>

                <p className="product-detail-desc">{description}</p>

                {details.length > 0 && (
                  <ul className="list-unstyled custom-list product-detail-list">
                    {details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                )}

                <div className="product-detail-actions">
                  <button type="button" className="btn btn-primary" onClick={handleAdd}>
                    {t('product.addToCart')}
                  </button>
                  <Link to="/cart" className="btn btn-outline-dark-soft">{t('product.viewCart')}</Link>
                  <button
                    type="button"
                    className={`detail-fav-btn${favorite ? ' is-active' : ''}`}
                    onClick={() => toggle(product.id)}
                    aria-pressed={favorite}
                    aria-label={favorite ? t('product.removeFromFavorites') : t('product.addToFavorites')}
                  >
                    <span className={`${favorite ? 'fa-solid' : 'fa-regular'} fa-heart`} aria-hidden="true"></span>
                    <span>{favorite ? t('product.saved') : t('product.save')}</span>
                  </button>
                </div>

                {added && (
                  <p className="product-added-note" role="status">
                    {t('product.addedNote')} <Link to="/cart">{t('product.goToCart')}</Link>
                  </p>
                )}
              </div>
            </div>
          </div>

          {related.length > 0 && (
            <div className="product-related product-section pt-0 pb-0">
              <h2 className="section-title mb-4">{t('product.related')}</h2>
              <div className="row">
                {related.map((p, i) => (
                  <div className="col-6 col-md-4 col-lg-3 mb-4 reveal" style={{ transitionDelay: `${i * 80}ms` }} key={p.id}>
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default ProductDetails
