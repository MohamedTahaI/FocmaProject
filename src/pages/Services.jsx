import Hero from '../components/Hero'
import TestimonialSlider from '../components/TestimonialSlider'

const features = [
  { icon: 'truck.svg', title: 'Fast & Free Shipping' },
  { icon: 'bag.svg', title: 'Easy to Shop' },
  { icon: 'support.svg', title: '24/7 Support' },
  { icon: 'return.svg', title: 'Hassle Free Returns' },
]

const products = [
  { img: 'product-1.png', title: 'Nordic Chair', price: '$50.00' },
  { img: 'product-2.png', title: 'Kruzo Aero Chair', price: '$78.00' },
  { img: 'product-3.png', title: 'Ergonomic Chair', price: '$43.00' },
]

function Services() {
  return (
    <>
      <Hero
        title="Services"
        subtitle="Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate velit imperdiet dolor tempor tristique."
        showButtons
        showImage
      />

      <div className="why-choose-section">
        <div className="container">
          <div className="row my-5">
            {[...features, ...features].map((f, i) => (
              <div className="col-6 col-md-6 col-lg-3 mb-4" key={i}>
                <div className="feature">
                  <div className="icon">
                    <img src={`/images/${f.icon}`} alt="Image" className="imf-fluid" />
                  </div>
                  <h3>{f.title}</h3>
                  <p>Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate.</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="product-section pt-0">
        <div className="container">
          <div className="row">
            <div className="col-md-12 col-lg-3 mb-5 mb-lg-0">
              <h2 className="mb-4 section-title">Crafted with excellent material.</h2>
              <p className="mb-4">Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate velit imperdiet dolor tempor tristique. </p>
              <p><a href="#" className="btn">Explore</a></p>
            </div>

            {products.map((p) => (
              <div className="col-12 col-md-4 col-lg-3 mb-5 mb-md-0" key={p.title}>
                <a className="product-item" href="#">
                  <img src={`/images/${p.img}`} className="img-fluid product-thumbnail" alt={p.title} />
                  <h3 className="product-title">{p.title}</h3>
                  <strong className="product-price">{p.price}</strong>
                  <span className="icon-cross">
                    <img src="/images/cross.svg" className="img-fluid" alt="" />
                  </span>
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      <TestimonialSlider beforeFooter />
    </>
  )
}

export default Services
