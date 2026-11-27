/**
 * Analytics-ready event layer. Pushes to window.dataLayer (GTM / GA4 compatible)
 * and Meta Pixel if present. Add your GTM / GA / Pixel snippet to index.html and
 * every event below flows through automatically.
 *
 * Events: view_item, add_to_cart, remove_from_cart, begin_checkout, purchase, search
 */
export function track(event, params = {}) {
  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event, ...params })
    if (typeof window.fbq === 'function') window.fbq('trackCustom', event, params)
    if (import.meta.env.DEV) console.debug('[analytics]', event, params)
  } catch {
    /* analytics must never break the UI */
  }
}
