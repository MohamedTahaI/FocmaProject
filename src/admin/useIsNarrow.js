import { useEffect, useState } from 'react'

/**
 * True on phone-sized screens, where the dashboard shows cards instead of
 * tables. The breakpoint matches the one in admin.css, and matchMedia is used
 * rather than a resize listener so orientation changes are picked up too.
 */
export const NARROW_QUERY = '(max-width: 899.98px)'

export default function useIsNarrow() {
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches
  )

  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY)
    const onChange = (e) => setNarrow(e.matches)
    setNarrow(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return narrow
}
