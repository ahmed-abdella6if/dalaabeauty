import { supabase } from './supabase'
import { effectivePrice } from './format'

export const PRODUCT_SELECT =
  '*, category:categories(id, slug, name_ar, name_en), images:product_images(id, url, storage_path, sort_order)'

function sortImages(p) {
  if (p?.images) p.images = [...p.images].sort((a, b) => a.sort_order - b.sort_order)
  return p
}

function must({ data, error }) {
  if (error) throw error
  return data
}

export const PACKAGE_SELECT =
  '*, items:package_items(quantity, product:products(id, slug, name_ar, name_en, price, discount_price, stock, is_active, sort_order, images:product_images(id, url, sort_order)))'

/**
 * Turns a package row into the same shape as a product so cards, prices and the
 * cart can treat both alike. Display only — the server recomputes everything.
 *  - price / discount_price: "was" value (compare price or sum of items) and the package price
 *  - stock: how many full packages can be made from current product stock
 */
export function toPackageView(pkg) {
  if (!pkg) return null
  const components = (pkg.items || [])
    .filter((i) => i.product)
    .map((i) => ({ ...i, product: sortImages({ ...i.product }) }))
    .sort((a, b) => (a.product.sort_order ?? 0) - (b.product.sort_order ?? 0))
  const allActive = components.length > 0 && components.every((i) => i.product.is_active)
  const stock = allActive ? Math.max(0, Math.min(...components.map((i) => Math.floor(i.product.stock / i.quantity)))) : 0
  const itemsValue = components.reduce((sum, i) => sum + effectivePrice(i.product) * i.quantity, 0)
  const packagePrice = Number(pkg.price)
  const compare = pkg.compare_at_price != null ? Number(pkg.compare_at_price) : itemsValue
  const images = [
    ...(pkg.image_url ? [{ id: 'package', url: pkg.image_url }] : []),
    ...components.map((i) => i.product.images?.[0]).filter(Boolean),
  ]
  return {
    ...pkg,
    kind: 'package',
    components,
    items_value: itemsValue,
    package_price: packagePrice,
    price: compare > packagePrice ? compare : packagePrice,
    discount_price: compare > packagePrice ? packagePrice : null,
    stock,
    images,
  }
}

// ---------------------------------------------------------------- public
export async function fetchSettings() {
  return must(await supabase.from('store_settings').select('*').eq('id', 1).maybeSingle())
}

export async function fetchGovernorates({ includeInactive = false } = {}) {
  let q = supabase.from('governorates').select('*').order('sort_order')
  if (!includeInactive) q = q.eq('is_active', true)
  return must(await q)
}

export async function fetchCategories() {
  return must(await supabase.from('categories').select('*').order('sort_order').order('created_at'))
}

export async function fetchProducts({ featured, categoryId, limit } = {}) {
  let q = supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_active', true)
    .order('sort_order')
    .order('created_at', { ascending: false })
  if (featured) q = q.eq('is_featured', true)
  if (categoryId) q = q.eq('category_id', categoryId)
  if (limit) q = q.limit(limit)
  return must(await q).map(sortImages)
}

export async function fetchProductBySlug(slug) {
  const data = must(await supabase.from('products').select(PRODUCT_SELECT).eq('slug', slug).eq('is_active', true).maybeSingle())
  return data ? sortImages(data) : null
}

export async function fetchProductsByIds(ids) {
  if (!ids.length) return []
  return must(await supabase.from('products').select(PRODUCT_SELECT).in('id', ids)).map(sortImages)
}

export async function fetchPackages({ featured, limit } = {}) {
  let q = supabase.from('packages').select(PACKAGE_SELECT).eq('is_active', true).order('sort_order').order('created_at', { ascending: false })
  if (featured) q = q.eq('is_featured', true)
  if (limit) q = q.limit(limit)
  return must(await q).map(toPackageView)
}

export async function fetchPackageBySlug(slug) {
  return toPackageView(must(await supabase.from('packages').select(PACKAGE_SELECT).eq('slug', slug).eq('is_active', true).maybeSingle()))
}

export async function fetchPackagesByIds(ids) {
  if (!ids.length) return []
  return must(await supabase.from('packages').select(PACKAGE_SELECT).in('id', ids)).map(toPackageView)
}

/** Creates the order through the secure database function (prices & shipping computed server-side). */
export async function placeOrder(customer, items, language) {
  const { data, error } = await supabase.rpc('place_order', {
    p_customer: customer,
    p_items: items.map((i) =>
      i.kind === 'package' ? { package_id: i.id, quantity: i.quantity } : { product_id: i.id, quantity: i.quantity },
    ),
    p_language: language,
  })
  if (error) throw error
  return data
}

export async function fetchClientResults() {
  return must(await supabase.from('client_results').select('*').eq('is_active', true).order('sort_order').order('created_at', { ascending: false }))
}

// ---------------------------------------------------------------- admin
export async function checkIsAdmin() {
  const { data, error } = await supabase.rpc('is_admin')
  if (error) return false
  return data === true
}

export async function fetchDashboardStats() {
  return must(await supabase.rpc('admin_dashboard_stats'))
}

export async function fetchAdminProducts() {
  return must(
    await supabase.from('products').select(PRODUCT_SELECT).order('sort_order').order('created_at', { ascending: false }),
  ).map(sortImages)
}

export async function fetchAdminProduct(id) {
  const data = must(await supabase.from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle())
  return data ? sortImages(data) : null
}

export async function fetchAdminPackages() {
  return must(await supabase.from('packages').select(PACKAGE_SELECT).order('sort_order').order('created_at', { ascending: false })).map(toPackageView)
}

export async function fetchAdminPackage(id) {
  return must(await supabase.from('packages').select(PACKAGE_SELECT).eq('id', id).maybeSingle())
}

export async function fetchAdminClientResults() {
  return must(await supabase.from('client_results').select('*').order('sort_order').order('created_at', { ascending: false }))
}

export async function fetchOrders({ status, phone, from, to, page = 0, pageSize = 20 } = {}) {
  let q = supabase
    .from('orders')
    .select('*, items:order_items(*)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * pageSize, page * pageSize + pageSize - 1)
  if (status) q = q.eq('status', status)
  if (phone) {
    const term = phone.replace(/[^\w-]/g, '')
    if (term) q = q.or(`phone.ilike.*${term}*,phone2.ilike.*${term}*,order_number.ilike.*${term}*`)
  }
  if (from) q = q.gte('created_at', new Date(from + 'T00:00:00+02:00').toISOString())
  if (to) q = q.lte('created_at', new Date(to + 'T23:59:59+02:00').toISOString())
  const { data, error, count } = await q
  if (error) throw error
  return { rows: data, count }
}

export async function fetchOrder(id) {
  return must(await supabase.from('orders').select('*, items:order_items(*)').eq('id', id).maybeSingle())
}

export async function updateOrder(id, patch) {
  return must(await supabase.from('orders').update(patch).eq('id', id).select('*, items:order_items(*)').single())
}
