import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="footer-section">
      <div className="container relative">

        <div className="sofa-img">
          <img src="/images/footer-1.png" alt="FOCMA King Cobra Stitch paracord bracelet" className="img-fluid" />
        </div>

        <div className="row">
          <div className="col-lg-8">
            <div className="subscription-form">
              <h3 className="d-flex align-items-center">
                <span className="me-1"><img src="/images/envelope-outline.svg" alt="Image" className="img-fluid" /></span>
                <span>Subscribe to Newsletter</span>
              </h3>

              <form action="#" className="row g-3">
                <div className="col-auto">
                  <input type="text" className="form-control" placeholder="Enter your name" />
                </div>
                <div className="col-auto">
                  <input type="email" className="form-control" placeholder="Enter your email" />
                </div>
                <div className="col-auto">
                  <button className="btn btn-primary">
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
            <p className="mb-4">Handcrafted Egyptian paracord bracelets and accessories &mdash; built to last, made to stand out.</p>

            <ul className="list-unstyled custom-social">
              <li><a href="https://www.facebook.com/share/165QxS217uL/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><span className="fa fa-brands fa-facebook-f"></span></a></li>
              <li><a href="https://www.instagram.com/design.focma" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><span className="fa fa-brands fa-instagram"></span></a></li>
              <li><a href="https://www.tiktok.com/@mr.focma" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><span className="fa fa-brands fa-tiktok"></span></a></li>
              <li><a href="https://wa.me/c/201159800706" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><span className="fa fa-brands fa-whatsapp"></span></a></li>
            </ul>
          </div>

          <div className="col-lg-8">
            <div className="row links-wrap">
              <div className="col-6 col-sm-6 col-md-4">
                <h4 className="footer-col-title">Links</h4>
                <ul className="list-unstyled">
                  <li><Link to="/about">About us</Link></li>
                  <li><Link to="/services">Services</Link></li>
                  <li><Link to="/blog">Blog</Link></li>
                  <li><Link to="/contact">Contact us</Link></li>
                </ul>
              </div>

              <div className="col-6 col-sm-6 col-md-4">
                <h4 className="footer-col-title">Contact</h4>
                <ul className="list-unstyled">
                  <li><a href="tel:+201159800706">+20 115 980 0706</a></li>
                  <li><a href="https://wa.me/201159800706" target="_blank" rel="noopener noreferrer">WhatsApp us</a></li>
                  <li><a href="mailto:support@focmaEG.com">support@focmaEG.com</a></li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="border-top copyright">
          <div className="row pt-4">
            <div className="col-12">
              <p className="mb-2 text-center">
                Copyright &copy;{new Date().getFullYear()}. All Rights Reserved. &mdash; By FOCMA
              </p>
            </div>
          </div>
        </div>

      </div>
    </footer>
  )
}

export default Footer
