import ProductCard from '../product/ProductCard'
import { ProductCardSkeleton } from '../ui/Feedback'

/**
 * Mobile: horizontal swipe rail with snap. Desktop: grid.
 * `layout="grid"` keeps a 2-column grid on mobile too.
 */
export default function ProductRail({ products, loading, layout = 'rail', skeletons = 4 }) {
  const list = loading ? Array.from({ length: skeletons }) : products
  if (layout === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p, i) => (loading ? <ProductCardSkeleton key={i} /> : <ProductCard key={p.id} product={p} />))}
      </div>
    )
  }
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 lg:grid-cols-4">
      {list.map((p, i) => (
        <div key={loading ? i : p.id} className="w-[64%] shrink-0 snap-start sm:w-[42%] md:w-auto">
          {loading ? <ProductCardSkeleton /> : <ProductCard product={p} eager={i < 2} />}
        </div>
      ))}
    </div>
  )
}
