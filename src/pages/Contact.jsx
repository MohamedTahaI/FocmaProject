import Hero from '../components/Hero'
import useScrollReveal from '../hooks/useScrollReveal'
import { useLang } from '../i18n/LanguageContext.jsx'

function Contact() {
  const { t } = useLang()
  useScrollReveal()

  return (
    <>
      <Hero title={t('contact.title')} subtitle={t('contact.subtitle')} />

      <div className="untree_co-section contact-section before-footer-section">
        <div className="container">
          <div className="block">
            <div className="row justify-content-center">
              <div className="col-md-10 col-lg-9 pb-4">

                <div className="row g-4 mb-5">
                  <div className="col-md-4 reveal">
                    <div className="contact-info-card">
                      <div className="service-icon color-1" role="img" aria-label={t('contact.locationLabel')}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-geo-alt-fill" viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10zm0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
                        </svg>
                      </div>
                      <div className="contact-info-body">
                        <p>{t('contact.location')}</p>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4 reveal">
                    <div className="contact-info-card">
                      <div className="service-icon color-1" role="img" aria-label={t('contact.emailLabel')}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-envelope-fill" viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M.05 3.555A2 2 0 0 1 2 2h12a2 2 0 0 1 1.95 1.555L8 8.414.05 3.555zM0 4.697v7.104l5.803-3.558L0 4.697zM6.761 8.83l-6.57 4.027A2 2 0 0 0 2 14h12a2 2 0 0 0 1.808-1.144l-6.57-4.027L8 9.586l-1.239-.757zm3.436-.586L16 11.801V4.697l-5.803 3.546z" />
                        </svg>
                      </div>
                      <div className="contact-info-body">
                        {/* An email address is always read left to right. */}
                        <p><a href="mailto:support@focmaEG.com" dir="ltr">support@focmaEG.com</a></p>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4 reveal">
                    <div className="contact-info-card">
                      <div className="service-icon color-1" role="img" aria-label={t('contact.phoneLabel')}>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-telephone-fill" viewBox="0 0 16 16" aria-hidden="true">
                          <path fillRule="evenodd" d="M1.885.511a1.745 1.745 0 0 1 2.61.163L6.29 2.98c.329.423.445.974.315 1.494l-.547 2.19a.678.678 0 0 0 .178.643l2.457 2.457a.678.678 0 0 0 .644.178l2.189-.547a1.745 1.745 0 0 1 1.494.315l2.306 1.794c.829.645.905 1.87.163 2.611l-1.034 1.034c-.74.74-1.846 1.065-2.877.702a18.634 18.634 0 0 1-7.01-4.42 18.634 18.634 0 0 1-4.42-7.009c-.362-1.03-.037-2.137.703-2.877L1.885.511z" />
                        </svg>
                      </div>
                      <div className="contact-info-body">
                        <p><a href="tel:+201159800706" dir="ltr">+20 115 980 0706</a></p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="contact-form-card reveal">
                  <h2 className="section-title mb-2">{t('contact.formTitle')}</h2>
                  <p className="mb-4">{t('contact.formLead')}</p>

                  <form>
                    <div className="row">
                      <div className="col-12 col-sm-6">
                        <div className="form-group">
                          <label className="text-black" htmlFor="fname">{t('contact.firstName')}</label>
                          <input type="text" className="form-control" id="fname" />
                        </div>
                      </div>
                      <div className="col-12 col-sm-6">
                        <div className="form-group">
                          <label className="text-black" htmlFor="lname">{t('contact.lastName')}</label>
                          <input type="text" className="form-control" id="lname" />
                        </div>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="text-black" htmlFor="email">{t('contact.email')}</label>
                      <input type="email" dir="ltr" className="form-control" id="email" />
                    </div>

                    <div className="form-group mb-4">
                      <label className="text-black" htmlFor="message">{t('contact.message')}</label>
                      <textarea className="form-control" id="message" cols="30" rows="5"></textarea>
                    </div>

                    <button type="submit" className="btn btn-primary">{t('contact.send')}</button>
                  </form>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Contact
