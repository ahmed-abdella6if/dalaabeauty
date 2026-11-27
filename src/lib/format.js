export function formatPrice(value, lang = 'ar') {
  const n = Number(value || 0)
  const num = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n)
  return lang === 'ar' ? `${num} ج.م` : `EGP ${num}`
}

export function formatNumber(value, lang = 'ar') {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(Number(value || 0))
}

export function formatDate(value, lang = 'ar', withTime = true) {
  if (!value) return ''
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
    timeZone: 'Africa/Cairo',
  }).format(new Date(value))
}

/** Localized field: loc(product, 'name', 'ar') -> product.name_ar (falls back to the other language). */
export function loc(obj, field, lang) {
  if (!obj) return ''
  const other = lang === 'ar' ? 'en' : 'ar'
  return obj[`${field}_${lang}`] || obj[`${field}_${other}`] || ''
}

export function hasDiscount(p) {
  return p?.discount_price != null && Number(p.discount_price) < Number(p.price)
}

export function effectivePrice(p) {
  return hasDiscount(p) ? Number(p.discount_price) : Number(p?.price || 0)
}

export function discountPercent(p) {
  if (!hasDiscount(p)) return 0
  return Math.round((1 - Number(p.discount_price) / Number(p.price)) * 100)
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'

/** Converts Arabic-Indic digits to Latin digits. */
export function latinDigits(s) {
  return String(s ?? '').replace(/[٠-٩]/g, (c) => String(AR_DIGITS.indexOf(c)))
}

/** Egyptian mobile: accepts 01xxxxxxxxx, +201xxxxxxxxx, 00201xxxxxxxxx. Returns 01xxxxxxxxx or null. */
export function normalizeEgyptPhone(input) {
  let d = latinDigits(input).replace(/\D/g, '')
  if (d.startsWith('0020')) d = '0' + d.slice(4)
  else if (d.startsWith('20') && d.length === 12) d = '0' + d.slice(2)
  else if (d.startsWith('1') && d.length === 10) d = '0' + d
  return /^01[0125]\d{8}$/.test(d) ? d : null
}

/** For wa.me links (international, no +): 01069113801 -> 201069113801 */
export function toWhatsAppNumber(input) {
  const local = normalizeEgyptPhone(input)
  if (local) return '20' + local.slice(1)
  const d = latinDigits(input).replace(/\D/g, '')
  return d.startsWith('00') ? d.slice(2) : d
}
