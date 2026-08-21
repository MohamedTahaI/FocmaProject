import { useEffect, useRef } from 'react'

const testimonial = {
  quote: '“Donec facilisis quam ut purus rutrum lobortis. Donec vitae odio quis nisl dapibus malesuada. Nullam ac aliquet velit. Aliquam vulputate velit imperdiet dolor tempor tristique. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Integer convallis volutpat dui quis scelerisque.”',
  name: 'Maria Jones',
  position: 'CEO, Co-Founder, XYZ Inc.',
}

function TestimonialSlider({ beforeFooter = false }) {
  const sliderRef = useRef(null)
  const navRef = useRef(null)
  const instanceRef = useRef(null)

  useEffect(() => {
    if (!window.tns || !sliderRef.current || !navRef.current || instanceRef.current) {
      return undefined
    }

    try {
      instanceRef.current = window.tns({
        container: sliderRef.current,
        items: 1,
        axis: 'horizontal',
        controlsContainer: navRef.current,
        swipeAngle: false,
        speed: 700,
        nav: true,
        controls: true,
        autoplay: true,
        autoplayHoverPause: true,
        autoplayTimeout: 3500,
        autoplayButtonOutput: false,
      })
    } catch {
      instanceRef.current = null
    }

    return () => {
      try {
        instanceRef.current?.destroy?.()
      } catch {
        // tiny-slider can throw while tearing down an already-detached DOM;
        // it's safe to ignore since the container is being unmounted anyway.
      }
      instanceRef.current = null
    }
  }, [])

  return (
    <div className={`testimonial-section${beforeFooter ? ' before-footer-section' : ''}`}>
      <div className="container">
        <div className="row">
          <div className="col-lg-7 mx-auto text-center">
            <h2 className="section-title">Testimonials</h2>
          </div>
        </div>

        <div className="row justify-content-center">
          <div className="col-lg-12">
            <div className="testimonial-slider-wrap text-center">

              <div id="testimonial-nav" ref={navRef}>
                <span className="prev" data-controls="prev"><span className="fa fa-chevron-left"></span></span>
                <span className="next" data-controls="next"><span className="fa fa-chevron-right"></span></span>
              </div>

              <div className="testimonial-slider" ref={sliderRef}>
                {[0, 1, 2].map((i) => (
                  <div className="item" key={i}>
                    <div className="row justify-content-center">
                      <div className="col-lg-8 mx-auto">
                        <div className="testimonial-block text-center">
                          <blockquote className="mb-5">
                            <p>{testimonial.quote}</p>
                          </blockquote>

                          <div className="author-info">
                            <div className="author-pic">
                              <img src="/images/person-1.png" alt={testimonial.name} className="img-fluid" />
                            </div>
                            <h3 className="font-weight-bold">{testimonial.name}</h3>
                            <span className="position d-block mb-3">{testimonial.position}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TestimonialSlider
