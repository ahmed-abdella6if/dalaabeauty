import { Gift } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { useSeo } from '../hooks/useSeo'
import { useAsync } from '../hooks/useAsync'
import { fetchPackages } from '../lib/api'
import ProductRail from '../components/home/ProductRail'
import { EmptyState, ErrorState } from '../components/ui/Feedback'
import { Spark } from '../components/ui/Ornaments'

export default function Packages() {
  const { t } = useLang()
  useSeo({ title: t('packages.title'), description: t('packages.sectionSub') })
  const { data: packages = [], loading, error, reload } = useAsync(() => fetchPackages(), [])

  return (
    <div className="pb-20">
      <div className="relative overflow-hidden border-b border-rose-200/60 bg-rose-50">
        <div className="bg-zellige absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="container-page relative py-10 text-center sm:py-14">
          <span className="eyebrow">
            <Spark className="size-3.5" /> {t('packages.eyebrow')}
          </span>
          <h1 className="mt-2 font-display text-4xl font-semibold text-plum-800 sm:text-5xl">{t('packages.title')}</h1>
          <p className="mx-auto mt-3 max-w-lg text-plum-500">{t('packages.sectionSub')}</p>
        </div>
      </div>
      <div className="container-page pt-8">
        {error ? (
          <ErrorState onRetry={reload} />
        ) : !loading && packages.length === 0 ? (
          <EmptyState icon={Gift} title={t('packages.empty')} text={t('packages.emptySub')} />
        ) : (
          <ProductRail layout="grid" products={packages} loading={loading} />
        )}
      </div>
    </div>
  )
}
