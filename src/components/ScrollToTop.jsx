import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Every route change starts the new page at the top instead of inheriting the
// previous page's scroll offset. Renders nothing, so no extra re-renders.
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  return null
}

export default ScrollToTop
