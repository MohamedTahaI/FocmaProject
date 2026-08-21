import { Link } from 'react-router-dom'
import ProductHeroSlider from '../components/ProductHeroSlider'

const products = [
  { img: 'products/p3-zinc-olly-norm.png', title: 'Zinc Olly', subtitle: 'Wrap Paracord Bracelet', price: 'EGP 450', originalPrice: 'EGP 550' },
  { img: 'products/p4-cobra-norm.png', title: 'Cobra', subtitle: 'Paracord Bracelet', price: 'EGP 350', originalPrice: 'EGP 420' },
  { img: 'products/p5-cobra-stitch-norm.png', title: 'Cobra Stitch', subtitle: 'Paracord Bracelet', price: 'EGP 400', originalPrice: 'EGP 480' },
]

const features = [
  { icon: 'truck.svg', title: 'Fast & Free Delivery', text: 'Free, tracked delivery to your doorstep anywhere in Egypt.' },
  { icon: 'bag.svg', title: 'Easy to Order', text: 'Browse and order in seconds, right from Instagram or WhatsApp.' },
  { icon: 'support.svg', title: '24/7 Support', text: 'Got a question? We’re one message away, every day of the week.' },
  { icon: 'return.svg', title: 'Hassle-Free Returns', text: 'Not the right fit? Easy exchanges, no complications.' },
]

function Home() {
  return (
    <>
      <ProductHeroSlider />

      <div className="product-section">
        <div className="container">
          <div className="row">
            <div className="col-md-12 col-lg-4 mb-5 mb-lg-0">
              <h2 className="mb-4 section-title">Woven to Last, Built to Stand Out.</h2>
              <p className="mb-4">Every FOCMA bracelet is hand-tied from military-grade 550 paracord, knot by knot, right here in Egypt. No shortcuts, no machines &mdash; just solid craftsmanship made to handle everyday life and look sharp doing it.</p>
              <p><Link to="/shop" className="btn">Explore</Link></p>
            </div>

            <div className="col-lg-8">
              <div className="row">
                {products.map((p) => (
                  <div className="col-12 col-md-4 mb-5 mb-md-0" key={p.title}>
                    <Link className="product-item" to="/cart">
                      <img src={`/images/${p.img}`} className="img-fluid product-thumbnail" alt={p.title} />
                      <h3 className="product-title">{p.title}</h3>
                      <span className="product-price-wrap">
                        <s className="product-price-old">{p.originalPrice}</s>
                        <strong className="product-price">{p.price}</strong>
                      </span>
                      <span className="add-to-cart-btn">
                        <img src="/images/cart.svg" className="img-fluid" alt="" />
                        Add to Cart
                      </span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="why-choose-section">
        <div className="container">
          <div className="row justify-content-between">
            <div className="col-lg-6">
              <h2 className="section-title">Why Choose Us</h2>
              <p>Every FOCMA piece is hand-tied to order, not mass-produced &mdash; so you get real craftsmanship, fast delivery, and support that actually answers.</p>

              <div className="row my-5">
                {features.map((f) => (
                  <div className="col-6 col-md-6" key={f.title}>
                    <div className="feature">
                      <div className="icon">
                        <img src={`/images/${f.icon}`} alt="Image" className="imf-fluid" />
                      </div>
                      <h3>{f.title}</h3>
                      <p>{f.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5">
              <div className="img-wrap">
                <img src="/images/why-choose-us-img.jpg" alt="FOCMA tactical paracord watch band" className="img-fluid" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="we-help-section">
        <div className="container">
          <div className="row justify-content-between">
            <div className="col-lg-7 mb-5 mb-lg-0">
              <div className="imgs-grid">
                <div className="grid grid-1"><img src="/images/products/home-workshop-1.png" alt="Hand-tied FOCMA paracord bracelets on the workbench" /></div>
                <div className="grid grid-2"><img src="/images/products/home-workshop-3.png" alt="FOCMA paracord Egypt brand tag" /></div>
                <div className="grid grid-3"><img src="/images/products/home-workshop-2.png" alt="Custom name-beaded FOCMA keychain and bracelets" /></div>
              </div>
            </div>
            <div className="col-lg-5 ps-lg-5">
              <h2 className="section-title mb-4">Design It Your Way</h2>
              <p>Pick your paracord colors, clasp style, and wrist size &mdash; every FOCMA piece is made to order, exactly how you want it. No two bracelets are ever quite the same.</p>

              <ul className="list-unstyled custom-list my-4">
                <li>Choose your color combination</li>
                <li>Pick your clasp: buckle, hook, or adjustable</li>
                <li>Sized to your exact wrist</li>
                <li>100% hand-tied, zero mass production</li>
              </ul>
              <p><a href="https://wa.me/c/201159800706" target="_blank" rel="noopener noreferrer" className="btn">Start Your Design</a></p>
            </div>
          </div>
        </div>
      </div>

    </>
  )
}

export default Home
