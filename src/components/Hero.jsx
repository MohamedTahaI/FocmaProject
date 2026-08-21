function Hero({ title, subtitle, showButtons = false, showImage = false }) {
  return (
    <div className="hero">
      <div className="container">
        <div className="row justify-content-between">
          <div className="col-lg-5">
            <div className="intro-excerpt">
              <h1>{title}</h1>
              {subtitle && <p className="mb-4">{subtitle}</p>}
              {showButtons && (
                <p>
                  <a href="" className="btn btn-secondary me-2">Shop Now</a>
                  <a href="#" className="btn btn-white-outline">Explore</a>
                </p>
              )}
            </div>
          </div>
          <div className="col-lg-7">
            {showImage && (
              <div className="hero-img-wrap">
                <img src="/images/couch.png" className="img-fluid" alt="" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Hero
