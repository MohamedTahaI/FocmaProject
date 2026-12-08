import { useEffect } from 'react'

/**
 * Fades `.reveal` elements in as they scroll into view.
 *
 * Pass `dep` whenever the revealed content arrives asynchronously (the product
 * catalogue is fetched, so on first mount there is nothing to observe yet).
 * Changing `dep` re-scans for newly rendered `.reveal` nodes; without it those
 * nodes would stay at opacity 0 forever.
 */
function useScrollReveal(dep) {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll('.reveal:not(.is-revealed)'))
    if (!nodes.length) return undefined

    const revealAll = () => nodes.forEach((n) => n.classList.add('is-revealed'))

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || !('IntersectionObserver' in window)) {
      revealAll()
      return undefined
    }

    // Anything already on screen (or scrolled past) is shown immediately, so a
    // late-arriving list is never left invisible waiting for a scroll event.
    const pending = []
    for (const node of nodes) {
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 1.15) node.classList.add('is-revealed')
      else pending.push(node)
    }
    if (!pending.length) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 }
    )

    pending.forEach((node) => observer.observe(node))

    // Last-resort safety net: if the observer never fires for any reason, the
    // content must still become visible rather than staying blank.
    const failsafe = setTimeout(() => {
      pending.forEach((n) => {
        if (n.getBoundingClientRect().top < window.innerHeight * 1.5) n.classList.add('is-revealed')
      })
    }, 1500)

    return () => {
      clearTimeout(failsafe)
      observer.disconnect()
    }
  }, [dep])
}

export default useScrollReveal
