import { Link } from 'react-router-dom'
import { useLang } from '../context/LanguageContext'
import { useSeo } from '../hooks/useSeo'
import { Bow, Spark } from '../components/ui/Ornaments'

export default function NotFound() {
  const { t } = useLang()
  useSeo({ title: t('notFound.title'), noindex: true })
  return (
    <div className="container-page flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <div className="relative">
        <div className="arch flex h-44 w-36 items-center justify-center bg-rose-100 ring-1 ring-rose-200">
          <span className="font-display text-6xl font-bold text-rose-400" dir="ltr">404</span>
        </div>
        <Bow className="absolute -bottom-4 -start-10 w-20 text-plum-500" />
        <Spark className="absolute -end-5 top-2 size-7 text-rose-400 animate-float" />
      </div>
      <h1 className="mt-10 font-display text-3xl font-semibold text-plum-800 sm:text-4xl">{t('notFound.title')}</h1>
      <p className="mt-3 max-w-md text-plum-500">{t('notFound.text')}</p>
      <Link to="/" className="btn-primary mt-7">
        {t('notFound.home')}
      </Link>
    </div>
  )
}
