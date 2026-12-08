import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { useLang } from '../i18n/LanguageContext.jsx'

// Shared listing card used by Home, Shop and Favorites. Always shows the
// product's first image; the whole card links through to the details page,
// while the heart and Add to Cart act without leaving the listing.
function ProductCard({ product }) {
  const { addItem } = useCart()
  const { isFavorite, toggle } = useFavorites()
  const { t, localized, price, badge: badgeText } = useLang()
  const favorite = isFavorite(product.id)

  // The catalogue carries an Arabic variant per product; localized() falls back
  // to the English text for any product that has none yet.
  const title = localized(product, 'title')
  const badge = badgeText(product)

  const handleAdd = (e) => {
    e.preventDefault()
    e.stopPropagation()
    addItem(product)
  }

  const handleFavorite = (e) => {
    e.preventDefault()
    e.stopPropagation()
    toggle(product.id)
  }

  return (
    <Link className="product-item" to={`/shop/product/${product.id}`}>
      {badge && <span className="product-badge">{badge}</span>}

      <button
        type="button"
        className={`product-fav-btn${favorite ? ' is-active' : ''}`}
        onClick={handleFavorite}
        aria-pressed={favorite}
        aria-label={`${favorite ? t('product.removeFromFavorites') : t('product.addToFavorites')} — ${title}`}
      >
        <span className={`${favorite ? 'fa-solid' : 'fa-regular'} fa-heart`} aria-hidden="true"></span>
      </button>

      <img src={product.images[0]} className="img-fluid product-thumbnail" alt={title} loading="lazy" />
      <h3 className="product-title">{title}</h3>
      <span className="product-price-wrap">
        {product.oldPriceNumber && <s className="product-price-old">{price(product.oldPriceNumber)}</s>}
        <strong className="product-price">{price(product.priceNumber)}</strong>
      </span>
      <span className="add-to-cart-btn" role="button" tabIndex={-1} onClick={handleAdd}>
        <img src="images/cart.svg" className="img-fluid" alt="" />
        {t('product.addToCart')}
      </span>
    </Link>
  )
}

export default ProductCard
