import { Link } from 'react-router-dom'
import Hero from '../components/Hero'
import useScrollReveal from '../hooks/useScrollReveal'
import { useLang } from '../i18n/LanguageContext.jsx'

const CEO_IMAGE = 'images/personalPhoto.png'

// Copy lives in the locale files; only the icon is fixed here.
const pillars = ['handmade', 'custom', 'materials', 'delivery']

function About() {
  const { t } = useLang()
  useScrollReveal()

  const icons = { handmade: 'bag.svg', custom: 'support.svg', materials: 'return.svg', delivery: 'truck.svg' }

  return (
    <>
      <Hero title={t('about.title')} subtitle={t('about.subtitle')} />

      {/* SECTION 1 — the company */}
      <div className="about-intro-section">
        <div className="container">
          <div className="row justify-content-between align-items-center">
            <div className="col-lg-6 mb-5 mb-lg-0 reveal">
              <span className="section-eyebrow">{t('about.whoEyebrow')}</span>
              <h2 className="section-title mb-4">{t('about.whoTitle')}</h2>
              <p>{t('about.whoText1')}</p>
              <p>{t('about.whoText2')}</p>
            </div>
            <div className="col-lg-5 reveal">
              <div className="img-wrap about-img-wrap">
                <img src="images/products/home-workshop-1.png" alt="Hand-tied FOCMA paracord bracelets on the workbench" className="img-fluid" />
              </div>
            </div>
          </div>

          <div className="row g-4 mt-5">
            <div className="col-md-6 reveal">
              <div className="about-card">
                <h3>{t('about.visionTitle')}</h3>
                <p>{t('about.visionText')}</p>
              </div>
            </div>
            <div className="col-md-6 reveal">
              <div className="about-card">
                <h3>{t('about.approachTitle')}</h3>
                <p>{t('about.approachText')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="why-choose-section pt-0">
        <div className="container">
          <div className="row mb-4">
            <div className="col-lg-6 reveal">
              <span className="section-eyebrow">{t('about.whyEyebrow')}</span>
              <h2 className="section-title">{t('about.whyTitle')}</h2>
            </div>
          </div>

          <div className="row">
            {pillars.map((key, i) => (
              <div className="col-6 col-lg-3 mb-4 reveal" style={{ transitionDelay: `${i * 80}ms` }} key={key}>
                <div className="feature">
                  <div className="icon">
                    <img src={`images/${icons[key]}`} alt="" className="imf-fluid" />
                  </div>
                  <h3>{t(`about.pillars.${key}Title`)}</h3>
                  <p>{t(`about.pillars.${key}Text`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2 — the CEO */}
      <div className="ceo-section before-footer-section">
        <div className="container">
          <div className="row align-items-center justify-content-between">
            <div className="col-lg-5 mb-5 mb-lg-0 reveal">
              <div className="ceo-img-wrap">
                <img src={CEO_IMAGE} alt={t('about.ceoName')} className="img-fluid" />
              </div>
            </div>

            <div className="col-lg-6 reveal">
              <span className="section-eyebrow">{t('about.leadershipEyebrow')}</span>
              <h2 className="section-title mb-2">{t('about.ceoName')}</h2>
              <p className="ceo-role">{t('about.ceoRole')}</p>

              <p>{t('about.ceoText')}</p>

              <blockquote className="ceo-quote">
                <p>&ldquo;{t('about.ceoQuote')}&rdquo;</p>
              </blockquote>

              <p className="mb-0">
                <Link to="/contact" className="btn btn-primary">{t('about.getInTouch')}</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default About
