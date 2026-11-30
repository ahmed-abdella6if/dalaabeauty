import { useLang } from '../context/LanguageContext'
import { useSeo } from '../hooks/useSeo'
import { useAsync } from '../hooks/useAsync'
import { fetchPackages, fetchProducts } from '../lib/api'
import Hero from '../components/home/Hero'
import ClientResults from '../components/home/ClientResults'
import ProductRail from '../components/home/ProductRail'
import { CategoriesSection, WhySection, HammamPromo, Testimonials, SocialSection, ContactSection, ViewAllLink } from '../components/home/Sections'
import { SectionHeading } from '../components/ui/Ornaments'
import { ErrorState } from '../components/ui/Feedback'

export default function Home() {
  const { t } = useLang()
  useSeo({ title: t('seo.homeTitle'), description: t('seo.homeDesc') })
  const { data: products = [], loading, error, reload } = useAsync(() => fetchProducts(), [])

  const { data: packages = [] } = useAsync(() => fetchPackages(), [])
  const featured = products.filter((p) => p.is_featured)

  return (
    <>
      <Hero />

      {(loading || featured.length > 0) && (
        <section className="py-14 sm:py-20">
          <div className="container-page">
            <div className="mb-9 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading align="start" className="max-sm:items-center max-sm:text-center" eyebrow={t('sections.featuredEyebrow')} title={t('sections.featuredTitle')} subtitle={t('sections.featuredSub')} />
              <ViewAllLink />
            </div>
            <ProductRail products={featured.slice(0, 8)} loading={loading} />
          </div>
        </section>
      )}

      {packages.length > 0 && (
        <section id="packages" className="scroll-mt-24 pb-14 sm:pb-20">
          <div className="container-page">
            <div className="relative overflow-hidden rounded-[2.25rem] bg-rose-100/70 px-4 py-10 sm:px-8 lg:px-10">
              <div className="bg-zellige absolute inset-0 opacity-60" aria-hidden="true" />
              <div className="relative">
                <div className="mb-9 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <SectionHeading align="start" className="max-sm:items-center max-sm:text-center" eyebrow={t('packages.eyebrow')} title={t('packages.sectionTitle')} subtitle={t('packages.sectionSub')} />
                  <ViewAllLink to="/packages" />
                </div>
                <ProductRail products={[...packages].sort((a, b) => Number(b.is_featured) - Number(a.is_featured)).slice(0, 4)} />
              </div>
            </div>
          </div>
        </section>
      )}

      <section id="products" className="scroll-mt-24 bg-cream-50 py-14 sm:py-20">
        <div className="container-page">
          <div className="mb-9 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading align="start" className="max-sm:items-center max-sm:text-center" eyebrow={t('sections.allEyebrow')} title={t('sections.allTitle')} subtitle={t('sections.allSub')} />
            <ViewAllLink />
          </div>
          {error ? <ErrorState onRetry={reload} /> : <ProductRail layout="grid" products={products.slice(0, 8)} loading={loading} />}
        </div>
      </section>

      <CategoriesSection products={products} />
      <WhySection />
      <HammamPromo />
      <ClientResults />
      <Testimonials />
      <SocialSection />
      <ContactSection />
    </>
  )
}
