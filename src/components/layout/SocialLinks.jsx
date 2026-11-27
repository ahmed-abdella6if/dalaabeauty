import { useStore } from '../../context/StoreContext'
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from '../ui/BrandIcons'
import { whatsappLink } from '../../lib/whatsapp'
import { useLang } from '../../context/LanguageContext'

function validUrl(u) {
  return typeof u === 'string' && /^https?:\/\/\S+\.\S+/i.test(u.trim())
}

/** Returns only the social links that are filled in (empty ones are hidden). */
export function useSocialLinks() {
  const { settings } = useStore() || {}
  const { t } = useLang()
  if (!settings) return []
  const links = []
  if (validUrl(settings.facebook_url)) links.push({ key: 'facebook', label: 'Facebook', href: settings.facebook_url.trim(), Icon: FacebookIcon })
  if (validUrl(settings.instagram_url)) links.push({ key: 'instagram', label: 'Instagram', href: settings.instagram_url.trim(), Icon: InstagramIcon })
  if (validUrl(settings.tiktok_url)) links.push({ key: 'tiktok', label: 'TikTok', href: settings.tiktok_url.trim(), Icon: TikTokIcon })
  if (settings.whatsapp_number?.replace(/\D/g, '').length >= 10)
    links.push({ key: 'whatsapp', label: 'WhatsApp', href: whatsappLink(settings.whatsapp_number, t('whatsappGreeting')), Icon: WhatsAppIcon })
  return links
}

export default function SocialLinks({ variant = 'light', className = '' }) {
  const links = useSocialLinks()
  if (!links.length) return null
  const cls =
    variant === 'dark'
      ? 'bg-cream-50/10 text-cream-100 hover:bg-rose-400 hover:text-plum-900'
      : 'bg-rose-100 text-plum-600 hover:bg-plum-600 hover:text-cream-50'
  return (
    <ul className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {links.map(({ key, label, href, Icon }) => (
        <li key={key}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title={label}
            className={`inline-flex size-11 items-center justify-center rounded-full transition duration-300 hover:-translate-y-0.5 ${cls}`}
          >
            <Icon className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  )
}
