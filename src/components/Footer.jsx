import { Link } from 'react-router-dom'
import { useLang } from '../i18n/LanguageContext.jsx'
import LanguageSwitcher from './LanguageSwitcher.jsx'

function Footer() {
  const { t } = useLang()

  return (
    <footer className="footer-section">
      <div className="container relative">

        <div className="sofa-img">
          <img src="images/footer-1.png" alt="FOCMA King Cobra Stitch paracord bracelet" className="img-fluid" />
        </div>

        <div className="row">
          <div className="col-lg-8">
            <div className="subscription-form">
              <h3 className="d-flex align-items-center">
                <span className="me-1"><img src="images/envelope-outline.svg" alt="" className="img-fluid" /></span>
                <span>{t('footer.newsletter')}</span>
              </h3>

              <form action="#" className="row g-3">
                <div className="col-auto">
                  <input type="text" className="form-control" placeholder={t('footer.namePlaceholder')} aria-label={t('contact.name')} />
                </div>
                <div className="col-auto">
                  {/* An email address is always read left to right, whatever the
                      surrounding language. */}
                  <input type="email" dir="ltr" className="form-control" placeholder={t('footer.emailPlaceholder')} aria-label={t('contact.emailField')} />
                </div>
                <div className="col-auto">
                  <button className="btn btn-primary" aria-label={t('footer.subscribe')}>
                    <span className="fa fa-paper-plane"></span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="row g-5 mb-5">
          <div className="col-lg-4">
            <div className="mb-4 footer-logo-wrap"><a href="#" className="footer-logo">FOCMA<span>.</span></a></div>
            <p className="mb-4">{t('footer.tagline')}</p>

            <ul className="list-unstyled custom-social">
              <li><a href="https://www.facebook.com/profile.php?id=61550963135242" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><span className="fa fa-brands fa-facebook-f"></span></a></li>
              <li><a href="https://www.instagram.com/design.focma" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><span className="fa fa-brands fa-instagram"></span></a></li>
              <li><a href="https://www.tiktok.com/@mr.focma" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><span className="fa fa-brands fa-tiktok"></span></a></li>
              <li><a href="https://wa.me/c/201159800706" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><span className="fa fa-brands fa-whatsapp"></span></a></li>
            </ul>

            <LanguageSwitcher variant="footer" className="mt-4" />
          </div>

          <div className="col-lg-8">
            <div className="row links-wrap">
              <div className="col-6 col-sm-6 col-md-4">
                <h4 className="footer-col-title">{t('footer.linksHeading')}</h4>
                <ul className="list-unstyled">
                  <li><Link to="/shop">{t('nav.shop')}</Link></li>
                  <li><Link to="/about">{t('nav.about')}</Link></li>
                  <li><Link to="/services">{t('nav.services')}</Link></li>
                  <li><Link to="/contact">{t('nav.contact')}</Link></li>
                </ul>
              </div>

              <div className="col-6 col-sm-6 col-md-4">
                <h4 className="footer-col-title">{t('footer.contactHeading')}</h4>
                <ul className="list-unstyled">
                  {/* Phone numbers, emails and URLs stay left-to-right so they
                      remain readable and safe to copy. */}
                  <li><a href="tel:+201159800706" dir="ltr">+20 115 980 0706</a></li>
                  <li><a href="https://wa.me/201159800706" target="_blank" rel="noopener noreferrer">{t('footer.whatsappUs')}</a></li>
                  <li><a href="mailto:support@focmaEG.com" dir="ltr">support@focmaEG.com</a></li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="border-top copyright">
          <div className="row pt-4">
            <div className="col-12">
              <p className="mb-2 text-center">
                {/* A year is not a quantity: no thousands separator. */}
                {t('footer.copyright', { year: new Date().getFullYear() })}
              </p>
            </div>
          </div>
        </div>

      </div>
    </footer>
  )
}

export default Footer
