// Animacije pri skrolanju. Skripta samo postavlja data-atribute (React ih ne dira),
// a sav izgled animacija je u styles/theme.css. Ako preglednik ne podržava
// IntersectionObserver ili korisnik traži manje pokreta, ne radi ništa i sve je odmah vidljivo.
const REVEAL: Array<[string, 'text' | 'up' | 'img']> = [
  ['.catalog-heading h2, .recommendation-heading h2, .auction-heading h2, .page-heading h1, .community-banner h2', 'text'],
  ['.item-detail-image', 'img'],
  [
    '.catalog-toolbar, .product-card, .recommendation-item, .auction-filters, .auction-card, .order-card, .cart-line, .order-summary, ' +
      '.dashboard-metrics article, .dashboard-panel, .sales-chart-panel, .item-detail-content, .community-banner .button-light, .empty-panel',
    'up',
  ],
]
const GLITCH = '.product-title, .auction-title-link, .main-nav a, .main-nav button'

export function initMotion() {
  if (typeof window === 'undefined') return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm || !('IntersectionObserver' in window)) return

  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-in', '')
        seen.unobserve(entry.target)
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  )

  const scan = () => {
    for (const [selector, kind] of REVEAL) {
      document.querySelectorAll(selector).forEach((el) => {
        if (el.hasAttribute('data-reveal')) return
        const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((s) => s.matches(selector)) : [el]
        const index = Math.max(0, siblings.indexOf(el))
        ;(el as HTMLElement).style.setProperty('--rd', `${(index % 6) * 0.09}s`)
        el.setAttribute('data-reveal', kind)
        seen.observe(el)
      })
    }
    document.querySelectorAll(GLITCH).forEach((el) => {
      const text = (el.textContent ?? '').trim()
      if (el.getAttribute('data-glitch') !== text) el.setAttribute('data-glitch', text)
    })
  }

  let queued = false
  const schedule = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      scan()
    })
  }

  scan()
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true })
}
