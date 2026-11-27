import { useLocation } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'
import { useLang } from '../../context/LanguageContext'
import { whatsappLink } from '../../lib/whatsapp'
import { WhatsAppIcon } from '../ui/BrandIcons'

export default function WhatsAppFloat() {
  const { settings } = useStore() || {}
  const { t } = useLang()
  const { pathname } = useLocation()
  // lift above the sticky add-to-cart bar on product pages (mobile)
  const lifted = pathname.startsWith('/product/') || pathname.startsWith('/package/')
  const number = settings?.whatsapp_number || '01069113801'
  if (settings && settings.whatsapp_float_enabled === false) return null
  // keep the checkout form clear
  if (pathname === '/checkout') return null

  return (
    <a
      href={whatsappLink(number, t('whatsappGreeting'))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('whatsappFloat')}
      className={`group fixed end-4 z-30 flex items-center gap-2 transition-[bottom] sm:end-6 ${lifted ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6'}`}
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <span className="pointer-events-none hidden rounded-full bg-cream-50 px-3.5 py-2 text-sm font-medium text-plum-700 opacity-0 shadow-lg transition duration-300 group-hover:opacity-100 md:block">
        {t('whatsappFloat')}
      </span>
      <span className="relative inline-flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition duration-300 group-hover:scale-105 active:scale-95">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-25 [animation-duration:2.5s]" aria-hidden="true" />
        <WhatsAppIcon className="relative size-7" />
      </span>
    </a>
  )
}
