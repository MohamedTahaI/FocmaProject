import Hero from '../components/Hero'

const products = [
  { img: 'product-3.png', title: 'Nordic Chair', price: '$50.00' },
  { img: 'product-1.png', title: 'Nordic Chair', price: '$50.00' },
  { img: 'product-2.png', title: 'Kruzo Aero Chair', price: '$78.00' },
  { img: 'product-3.png', title: 'Ergonomic Chair', price: '$43.00' },
  { img: 'product-3.png', title: 'Nordic Chair', price: '$50.00' },
  { img: 'product-1.png', title: 'Nordic Chair', price: '$50.00' },
  { img: 'product-2.png', title: 'Kruzo Aero Chair', price: '$78.00' },
  { img: 'product-3.png', title: 'Ergonomic Chair', price: '$43.00' },
]

function Shop() {
  return (
    <>
      <Hero title="Shop" />

      <div className="untree_co-section product-section before-footer-section">
        <div className="container">
          <div className="row">
            {products.map((p, i) => (
              <div className="col-12 col-md-4 col-lg-3 mb-5" key={i}>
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
    </>
  )
}

export default Shop
