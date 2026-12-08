import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { isApiConfigured, publicApi } from '../admin/api.js'
import { useLang } from '../i18n/LanguageContext.jsx'

// What the slider shows when no backend is configured, or before its content
// has loaded. Keeping these here means a purely static deployment renders
// exactly as before.
const FALLBACK = {
  title: 'Sanctified',
  titleAr: 'Sanctified',
  description:
    'This season’s hottest trend in handcrafted style — our Sanctified weave delivers bold texture and everyday durability in one design. It’s the look everyone’s wearing right now, and our best-selling piece, hands down.',
  descriptionAr:
    'أبرز صيحة هذا الموسم في الأناقة اليدوية — نسيج Sanctified يمنحك ملمسًا بارزًا ومتانة للاستخدام اليومي في تصميم واحد. إنه الشكل الذي يلبسه الجميع الآن، وقطعتنا الأكثر بيعًا بلا منافس.',
  ctaLabel: 'Shop Now',
  ctaLabelAr: 'تسوّق الآن',
  ctaProductId: 'sanctified',
  images: [
    'images/products/product1-c1.jpeg',
    'images/products/product1-c2.jpeg',
    'images/products/product1-c3.jpeg',
    'images/products/product1-c4.jpeg',
  ],
  autoplayMs: 5200,
}

/** Loads the editable hero content, falling back to the built-in copy. */
function useHeroContent() {
  const [hero, setHero] = useState(FALLBACK)

  useEffect(() => {
    if (!isApiConfigured()) return undefined
    let alive = true
    publicApi.hero()
      .then((r) => {
        if (!alive || !r?.hero) return
        // Merge, so a missing field can never blank out the slider.
        const h = { ...FALLBACK, ...r.hero }
        if (Array.isArray(h.images) && h.images.length) setHero(h)
      })
      .catch(() => { /* keep the fallback */ })
    return () => { alive = false }
  }, [])

  return hero
}

// One atomic state object drives the whole slider: which slide is showing, which
// one is leaving, and the travel direction. Because every slide state is derived
// from it and animated with CSS *transitions* (not keyframes), an interrupted
// change interpolates from wherever the slide currently is — so hammering the
// arrows can never leave two slides fighting or stuck mid-flight.
const initialState = { current: 0, previous: -1, dir: 1, run: 0 }

function ProductHeroSlider() {
  const hero = useHeroContent()
  const { t, localized, isRtl } = useLang()
  const slides = hero.images
  const [{ current, previous, dir, run }, setState] = useState(initialState)
  const sectionRef = useRef(null)

  // The slide count is read inside the state updaters, so it must be current
  // even though those callbacks are created once. A ref keeps them stable
  // without going stale when the content loads and the count changes.
  const countRef = useRef(slides.length)
  countRef.current = slides.length

  // Editing the slider can leave fewer images than before; snap back into range
  // rather than pointing at a slide that no longer exists.
  useEffect(() => {
    setState((s) => (s.current < slides.length
      ? s
      : { current: 0, previous: -1, dir: 1, run: s.run + 1 }))
  }, [slides.length])

  // Jump straight to a slide (progress bar). Direction takes the shortest path.
  const goTo = useCallback((next) => {
    setState((s) => {
      const n = countRef.current
      const target = ((next % n) + n) % n
      if (target === s.current) return s
      const forward = (target - s.current + n) % n
      const backward = (s.current - target + n) % n
      return { current: target, previous: s.current, dir: forward <= backward ? 1 : -1, run: s.run + 1 }
    })
  }, [])

  // Relative move (arrows, autoplay). Derived inside the updater rather than
  // from a captured `current`, so a burst of clicks in one render batch advances
  // once per click instead of collapsing into a single step.
  const step = useCallback((delta) => {
    setState((s) => {
      const n = countRef.current
      return {
        current: (s.current + delta + n) % n,
        previous: s.current,
        dir: delta > 0 ? 1 : -1,
        run: s.run + 1,
      }
    })
  }, [])

  // Autoplay is keyed to `run`, so any manual navigation restarts the clock and
  // the progress bar stays in sync with what is actually on screen.
  useEffect(() => {
    const id = setTimeout(() => step(1), hero.autoplayMs)
    return () => clearTimeout(id)
  }, [run, current, step, hero.autoplayMs])

  // Pointer parallax: writes two unitless vars the CSS multiplies out. Skipped
  // for touch input and for anyone who prefers reduced motion.
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return undefined
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!fine || reduced) return undefined

    let frame = 0
    const set = (x, y) => {
      el.style.setProperty('--px', x.toFixed(3))
      el.style.setProperty('--py', y.toFixed(3))
    }
    const onMove = (e) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => set(x, y))
    }
    const onLeave = () => {
      cancelAnimationFrame(frame)
      set(0, 0)
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const stateFor = (i) => {
    if (i === current) return 'is-active'
    if (i === previous) return 'is-exit'
    return 'is-idle'
  }

  return (
    <div className="product-hero-slider" ref={sectionRef} style={{ '--dir': dir }}>
      <div className="slider-bg-fx" aria-hidden="true">
        <span className="fx-blob fx-blob-1"></span>
        <span className="fx-blob fx-blob-2"></span>
        <span className="fx-ring"></span>
      </div>

      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-5">
            <div className="intro-excerpt">
              <h1 className="hero-anim" style={{ animationDelay: '120ms' }}>{localized(hero, 'title')}</h1>
              {localized(hero, 'description') && (
                <p className="mb-4 hero-anim" style={{ animationDelay: '260ms' }}>{localized(hero, 'description')}</p>
              )}
              <p className="hero-anim" style={{ animationDelay: '400ms' }}>
                {hero.ctaProductId && localized(hero, 'ctaLabel') && (
                  <Link to={`/shop/product/${hero.ctaProductId}`} className="btn btn-shop-now">
                    {localized(hero, 'ctaLabel')}
                  </Link>
                )}
              </p>
            </div>
          </div>
          <div className="col-lg-7">
            <div className="hero-slider-img-wrap hero-anim" style={{ animationDelay: '300ms' }}>
              <span className="hero-slider-frame"></span>

              {slides.map((src, i) => (
                <div key={src} className={`hero-slide ${stateFor(i)}`}>
                  <div className="hero-slide-parallax">
                    <img
                      src={src}
                      className="hero-slide-img"
                      alt={t('slider.slideAlt', { title: localized(hero, 'title'), number: i + 1 })}
                    />
                  </div>
                </div>
              ))}

              <span className="hero-slider-shine"></span>

              <button className="slider-arrow slider-arrow-prev" type="button" onClick={() => step(-1)} aria-label={t('slider.previous')}>
                <span className="slider-arrow-inner"><span className={`fa fa-chevron-${isRtl ? 'right' : 'left'}`}></span></span>
              </button>
              <button className="slider-arrow slider-arrow-next" type="button" onClick={() => step(1)} aria-label={t('slider.next')}>
                <span className="slider-arrow-inner"><span className={`fa fa-chevron-${isRtl ? 'left' : 'right'}`}></span></span>
              </button>

              <span className="hero-slide-count" aria-hidden="true" dir="ltr">
                <b>{String(current + 1).padStart(2, '0')}</b> / {String(slides.length).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>

        <div className="hero-progress">
          {slides.map((src, i) => (
            <button
              key={src}
              type="button"
              className={`hero-progress-item${i === current ? ' is-active' : ''}`}
              aria-label={t('slider.goToSlide', { number: i + 1 })}
              aria-current={i === current}
              onClick={() => goTo(i)}
            >
              {/* Remounted on every change (keyed by run) so the fill restarts
                  in lockstep with the autoplay timer. */}
              {i === current && (
                <span key={run} className="hero-progress-fill" style={{ animationDuration: `${hero.autoplayMs}ms` }} />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ProductHeroSlider
