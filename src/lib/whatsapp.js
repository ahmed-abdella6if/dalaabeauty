import { formatPrice, toWhatsAppNumber } from './format'

export const TEMPLATE_PLACEHOLDERS = [
  'customer_name', 'order_number', 'items', 'subtotal', 'shipping', 'total',
  'phone', 'governorate', 'city', 'address', 'landmark', 'notes',
]

// The Arabic bracket placeholders from the original template are accepted too.
const ARABIC_ALIASES = {
  '[اسم العميل]': '{customer_name}',
  '[رقم الطلب]': '{order_number}',
  '[تفاصيل المنتجات]': '{items}',
  '[الإجمالي]': '{subtotal}',
  '[مصاريف الشحن]': '{shipping}',
  '[الإجمالي النهائي]': '{total}',
}

export function buildOrderMessage(template, order, items) {
  const l = order?.language === 'en' ? 'en' : 'ar'
  const itemLines = (items || [])
    .map((it) => {
      const name = l === 'en' ? it.product_name_en || it.product_name_ar : it.product_name_ar || it.product_name_en
      let line = `• ${name} × ${it.quantity} = ${formatPrice(it.line_total, l)}`
      if (Array.isArray(it.components) && it.components.length) {
        const parts = it.components.map((c) => `${l === 'en' ? c.name_en || c.name_ar : c.name_ar || c.name_en} ×${c.quantity}`)
        line += `\n   (${parts.join('، ')})`
      }
      return line
    })
    .join('\n')

  const values = {
    customer_name: order.customer_name,
    order_number: order.order_number,
    items: itemLines,
    subtotal: formatPrice(order.subtotal, l),
    shipping: Number(order.shipping_fee) === 0 ? (l === 'en' ? 'Free' : 'مجاني') : formatPrice(order.shipping_fee, l),
    total: formatPrice(order.total, l),
    phone: order.phone,
    governorate: l === 'en' ? order.governorate_name_en : order.governorate_name_ar,
    city: order.city,
    address: order.address,
    landmark: order.landmark || '',
    notes: order.notes || '',
  }

  // tolerate templates saved with a literal "\n" instead of a real line break
  let text = (template || '').replace(/\\n/g, '\n')
  for (const [ar, key] of Object.entries(ARABIC_ALIASES)) text = text.split(ar).join(key)
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] ?? '' : m))
}

/** Opens WhatsApp (app or web) with the number and a pre-filled message. Nothing is sent automatically. */
export function whatsappLink(phone, message = '') {
  const num = toWhatsAppNumber(phone)
  const q = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${num}${q}`
}
