import { useCallback, useEffect, useRef, useState } from 'react'

const slides = [
  '/images/products/product1-c1.jpeg',
  '/images/products/product1-c2.jpeg',
  '/images/products/product1-c3.jpeg',
  '/images/products/product1-c4.jpeg',
]

const AUTOPLAY_MS = 2000

// Where a slide sits relative to the active one: drives the slide-in-from-right,
// recede-behind-on-the-left transition.
function getPosition(i, index, length) {
  const mod = ((i - index) % length + length) % length
  if (mod === 0) return 'active'
  if (mod === 1) return 'next'
  if (mod === length - 1) return 'prev'
  return 'far'
}

function ProductHeroSlider() {
  const [index, setIndex] = useState(0)
  const timerRef = useRef(null)

  const goTo = useCallback((next) => {
    setIndex((prev) => (next + slides.length) % slides.length)
  }, [])

  const restartTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, AUTOPLAY_MS)
  }, [])

  useEffect(() => {
    restartTimer()
    return () => clearInterval(timerRef.current)
  }, [restartTimer])

  const handlePrev = () => {
    goTo(index - 1)
    restartTimer()
  }

  const handleNext = () => {
    goTo(index + 1)
    restartTimer()
  }

  return (
    <div className="product-hero-slider">
      <div className="slider-bg-fx" aria-hidden="true">
        <span className="fx-blob fx-blob-1"></span>
        <span className="fx-blob fx-blob-2"></span>
        <span className="fx-ring"></span>
      </div>

      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-5">
            <div className="intro-excerpt">
              <h1>King Cobra Stitch</h1>
              <p className="mb-4">
                This season&rsquo;s hottest trend in handcrafted style &mdash; our King Cobra Stitch weave delivers
                bold texture and everyday durability in one design. It&rsquo;s the look everyone&rsquo;s wearing right
                now, and our best-selling piece, hands down.
              </p>
              <p>
                <a href="#" className="btn btn-shop-now">Shop Now</a>
              </p>
            </div>
          </div>
          <div className="col-lg-7">
            <div className="hero-slider-img-wrap">
              <span className="hero-slider-frame"></span>
              {slides.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  className={`hero-slider-img pos-${getPosition(i, index, slides.length)}`}
                  alt={`King Cobra Stitch bracelet ${i + 1}`}
                />
              ))}
              <span className="hero-slider-shine"></span>

              <button className="slider-arrow slider-arrow-prev" type="button" onClick={handlePrev} aria-label="Previous">
                <span className="fa fa-chevron-left"></span>
              </button>
              <button className="slider-arrow slider-arrow-next" type="button" onClick={handleNext} aria-label="Next">
                <span className="fa fa-chevron-right"></span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="slider-dots">
        {slides.map((src, i) => (
          <button
            key={src}
            type="button"
            className={`slider-dot${i === index ? ' active' : ''}`}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => {
              goTo(i)
              restartTimer()
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default ProductHeroSlider
