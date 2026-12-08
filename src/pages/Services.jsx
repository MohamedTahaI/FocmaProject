import { Link } from 'react-router-dom'
import useScrollReveal from '../hooks/useScrollReveal'
import { useLang } from '../i18n/LanguageContext.jsx'

// Hand-made paracord work only. Every image is FOCMA's own workshop or product
// photography already in this project — nothing sourced from anywhere else.
// The copy for each card lives in the locale files under services.items.
const services = [
  { key: 'customBracelets', img: 'images/products/home-workshop-1.png' },
  { key: 'kingCobra', img: 'images/products/product1-c3.jpeg' },
  { key: 'sharkJaw', img: 'images/products/p6-shark-jaw/1.png' },
  { key: 'fishtail', img: 'images/products/p7-fishtail/1.png' },
  { key: 'wrap', img: 'images/products/p3-zinc-olly/1.png' },
  { key: 'watchBands', img: 'images/products/p2-paracord/3.png' },
  { key: 'measure', img: 'images/products/home-workshop-2.png' },
  { key: 'survival', img: 'images/products/p5-cobra-stitch/1.png' },
  { key: 'colours', img: 'images/services/cord-colours.jpg' },
  { key: 'sets', img: 'images/products/product1-c4.jpeg' },
  { key: 'bulk', img: 'images/products/p4-cobra/1.png' },
  { key: 'clasp', img: 'images/products/p3-zinc-olly/3.png' },
  { key: 'tags', img: 'images/products/home-workshop-3.png' },
]

const steps = [
  { n: '01', key: 'weave' },
  { n: '02', key: 'colors' },
  { n: '03', key: 'confirm' },
  { n: '04', key: 'deliver' },
]

function Services() {
  const { t, isRtl } = useLang()
  useScrollReveal()

  return (
    <>
      {/* HERO */}
      <div className="services-hero">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6 reveal">
              <span className="section-eyebrow light">{t('services.heroEyebrow')}</span>
              <h1>{t('services.heroTitle')}</h1>
              <p className="mb-4">{t('services.heroText')}</p>
              <p className="services-hero-actions">
                <Link to="/contact" className="btn btn-secondary me-2">{t('services.requestDesign')}</Link>
                <Link to="/shop" className="btn btn-white-outline">{t('services.seeWork')}</Link>
              </p>
            </div>
            <div className="col-lg-6">
              <div className="services-hero-img reveal">
                <img src="images/products/product1-c1.jpeg" alt="Hand-tied FOCMA King Cobra Stitch paracord bracelet" className="img-fluid" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PROCESS */}
      <div className="services-process">
        <div className="container">
          <div className="row mb-5">
            <div className="col-lg-6 reveal">
              <span className="section-eyebrow">{t('services.processEyebrow')}</span>
              <h2 className="section-title mb-0">{t('services.processTitle')}</h2>
            </div>
          </div>
          <div className="row">
            {steps.map((s, i) => (
              <div className="col-6 col-lg-3 mb-4 reveal" style={{ transitionDelay: `${i * 80}ms` }} key={s.n}>
                <div className="process-step">
                  {/* Step numbers stay in Western digits and left-to-right so
                      "01 → 04" reads as a sequence in both languages. */}
                  <span className="process-num" dir="ltr">{s.n}</span>
                  <h3>{t(`services.steps.${s.key}Title`)}</h3>
                  <p className="mb-0">{t(`services.steps.${s.key}Text`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SERVICES GRID */}
      <div className="services-section">
        <div className="container">
          <div className="row mb-5">
            <div className="col-lg-7 reveal">
              <span className="section-eyebrow">{t('services.gridEyebrow')}</span>
              <h2 className="section-title">{t('services.gridTitle')}</h2>
              <p className="mb-0">{t('services.gridText')}</p>
            </div>
          </div>

          <div className="row g-4">
            {services.map((s, i) => {
              const title = t(`services.items.${s.key}Title`)
              return (
                <div className="col-6 col-lg-4 reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }} key={s.key}>
                  <div className="service-card">
                    <div className="service-card-img">
                      <img src={s.img} alt={title} loading="lazy" />
                    </div>
                    <div className="service-card-body">
                      <h3>{title}</h3>
                      <p>{t(`services.items.${s.key}Text`)}</p>
                      <Link to="/contact" className="service-card-link">
                        {t('services.requestDesign')}{' '}
                        {/* The arrow follows the reading direction. */}
                        <span className={`fa fa-arrow-${isRtl ? 'left' : 'right'}`}></span>
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* CUSTOM IDEA CTA */}
      <div className="custom-idea-section before-footer-section">
        <div className="container">
          <div className="custom-idea-inner reveal">
            <span className="section-eyebrow light">{t('services.ctaEyebrow')}</span>
            <h2>{t('services.ctaTitle')}</h2>
            <p>{t('services.ctaText')}</p>
            <p className="mb-0">
              <Link to="/contact" className="btn btn-secondary">{t('services.ctaButton')}</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  )
}

export default Services
