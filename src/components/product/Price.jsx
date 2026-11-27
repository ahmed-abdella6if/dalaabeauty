import { useLang } from '../../context/LanguageContext'
import { formatPrice, hasDiscount } from '../../lib/format'

export default function Price({ product, size = 'md', className = '' }) {
  const { lang } = useLang()
  const discounted = hasDiscount(product)
  const main = discounted ? product.discount_price : product.price
  const sizes = {
    sm: 'text-[15px]',
    md: 'text-lg',
    lg: 'text-2xl sm:text-3xl',
  }
  return (
    <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${className}`}>
      <span className={`font-semibold text-plum-700 ${sizes[size]}`}>{formatPrice(main, lang)}</span>
      {discounted && (
        <span className={`text-plum-300 line-through ${size === 'lg' ? 'text-lg' : 'text-sm'}`}>
          {formatPrice(product.price, lang)}
        </span>
      )}
    </div>
  )
}
