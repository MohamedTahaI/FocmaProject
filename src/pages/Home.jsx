import { Link } from 'react-router-dom'
import ProductHeroSlider from '../components/ProductHeroSlider'
import ProductCard from '../components/ProductCard'
import useScrollReveal from '../hooks/useScrollReveal'
import { useProducts } from '../context/ProductsContext'
import { useLang } from '../i18n/LanguageContext.jsx'

// Copy lives in the locale files; only the icon is fixed here.
const features = [
  { icon: 'truck.svg', key: 'delivery' },
  { icon: 'bag.svg', key: 'order' },
  { icon: 'support.svg', key: 'support' },
  { icon: 'return.svg', key: 'returns' },
]

const designPoints = ['colors', 'clasp', 'size', 'handmade']

function Home() {
  const { products, featured } = useProducts()
  const { t, isRtl } = useLang()
  useScrollReveal(products.length)

  // Desktop shows three highlights; mobile shows a fourth so the 2-column grid
  // fills two even rows (see `.home-product-grid` in style.css). Products marked
  // "featured": true in products.json come first; otherwise just take the first few.
  const highlights = (featured.length >= 4 ? featured : products).slice(0, 4)

  return (
    <>
      <ProductHeroSlider />

      <div className="product-section">
        <div className="container">
          <div className="row">
            <div className="col-md-12 col-lg-4 mb-5 mb-lg-0 reveal">
              <h2 className="mb-4 section-title">{t('home.introTitle')}</h2>
              <p className="mb-4">{t('home.introText')}</p>
              <p><Link to="/shop" className="btn">{t('home.explore')}</Link></p>
            </div>

            <div className="col-lg-8">
              <div className="row home-product-grid">
                {highlights.map((p, i) => (
                  <div
                    className={`col-6 col-md-4 mb-4 mb-md-0 reveal${i === 3 ? ' home-product-mobile-only' : ''}`}
                    style={{ transitionDelay: `${i * 80}ms` }}
                    key={p.id}
                  >
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>

              {/* Mobile only: the left column's "Explore" link sits above the
                  grid on small screens, so repeat the route out to the shop
                  underneath the four products. */}
              <div className="home-shop-more">
                <Link to="/shop" className="btn btn-primary">
                  {t('home.shopMore')}{' '}
                  {/* The arrow points the way the language reads. */}
                  <span className={`fa-solid fa-arrow-${isRtl ? 'left' : 'right'}`} aria-hidden="true"></span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="why-choose-section">
        <div className="container">
          <div className="row justify-content-between">
            <div className="col-lg-6 reveal">
              <h2 className="section-title">{t('home.whyTitle')}</h2>
              <p>{t('home.whyText')}</p>

              <div className="row my-5">
                {features.map((f) => (
                  <div className="col-6 col-md-6" key={f.key}>
                    <div className="feature">
                      <div className="icon">
                        <img src={`images/${f.icon}`} alt="" className="imf-fluid" />
                      </div>
                      <h3>{t(`home.features.${f.key}Title`)}</h3>
                      <p>{t(`home.features.${f.key}Text`)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5 reveal">
              <div className="img-wrap">
                <img src="images/why-choose-us-img.jpg" alt="FOCMA tactical paracord watch band" className="img-fluid" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="we-help-section">
        <div className="container">
          <div className="row justify-content-between">
            <div className="col-lg-7 mb-5 mb-lg-0 reveal">
              <div className="imgs-grid">
                <div className="grid grid-1"><img src="images/products/home-workshop-1.png" alt="Hand-tied FOCMA paracord bracelets on the workbench" /></div>
                <div className="grid grid-2"><img src="images/products/home-workshop-3.png" alt="FOCMA paracord Egypt brand tag" /></div>
                <div className="grid grid-3"><img src="images/products/home-workshop-2.png" alt="Custom name-beaded FOCMA keychain and bracelets" /></div>
              </div>
            </div>
            <div className="col-lg-5 ps-lg-5 reveal">
              <h2 className="section-title mb-4">{t('home.designTitle')}</h2>
              <p>{t('home.designText')}</p>

              <ul className="list-unstyled custom-list my-4">
                {designPoints.map((point) => (
                  <li key={point}>{t(`home.designList.${point}`)}</li>
                ))}
              </ul>
              <p>
                <a href="https://wa.me/c/201159800706" target="_blank" rel="noopener noreferrer" className="btn">
                  {t('home.designCta')}
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>

    </>
  )
}

export default Home
