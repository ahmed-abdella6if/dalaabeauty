/**
 * Display-only shipping estimate. The final, authoritative fee is computed
 * by the `place_order` database function — the client value is never trusted.
 */
export function calcShipping({ governorate, settings, subtotal }) {
  if (!settings) return null
  if (settings.free_shipping_enabled) {
    const min = settings.free_shipping_min
    if (min == null || Number(subtotal) >= Number(min)) return 0
  }
  if (!governorate) return null
  return Number(governorate.shipping_fee ?? settings.default_shipping_fee ?? 0)
}

/** Amount left to reach free shipping, or null when there is no threshold. */
export function freeShippingRemaining(settings, subtotal) {
  if (!settings?.free_shipping_enabled || settings.free_shipping_min == null) return null
  return Math.max(0, Number(settings.free_shipping_min) - Number(subtotal))
}
