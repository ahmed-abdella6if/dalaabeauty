import { RotateCcw } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../hooks/useSeo'
import { loc } from '../lib/format'
import { whatsappLink } from '../lib/whatsapp'
import { WhatsAppIcon } from '../components/ui/BrandIcons'
import { Spark } from '../components/ui/Ornaments'

/** Returns & exchange policy. Text is edited in Dashboard → Settings → Returns. */
export function useReturnsPolicy() {
  const { lang, t } = useLang()
  const { settings } = useStore() || {}
  return loc(settings, 'returns_policy', lang) || t('returns.text')
}

export default function Returns() {
  const { t } = useLang()
  const { settings } = useStore() || {}
  const text = useReturnsPolicy()
  useSeo({ title: t('returns.title'), description: text.slice(0, 155) })
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

  return (
    <div className="pb-20">
      <div className="relative overflow-hidden border-b border-rose-200/60 bg-rose-50">
        <div className="bg-zellige absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="container-page relative py-10 text-center sm:py-14">
          <span className="eyebrow">
            <Spark className="size-3.5" /> Dalaa Beauty
          </span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-plum-800 sm:text-5xl">{t('returns.title')}</h1>
        </div>
      </div>
      <div className="container-page max-w-2xl pt-10">
        <div className="card p-6 sm:p-8">
          <RotateCcw className="size-7 text-rose-500" strokeWidth={1.6} />
          <div className="mt-4 space-y-4 text-[15.5px] leading-loose text-plum-700">
            {paragraphs.map((p) => (
              <p key={p} className="whitespace-pre-line">{p}</p>
            ))}
          </div>
          {settings?.whatsapp_number && (
            <a
              href={whatsappLink(settings.whatsapp_number, t('returns.title'))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn mt-7 w-full bg-[#25D366] text-white hover:bg-[#1fb956] sm:w-auto"
            >
              <WhatsAppIcon className="size-5" /> {t('returns.contact')}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
