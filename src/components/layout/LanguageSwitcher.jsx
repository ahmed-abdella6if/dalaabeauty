import { useLang } from '../../context/LanguageContext'

export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useLang()
  return (
    <div
      className={`relative inline-flex h-9 items-center rounded-full border border-rose-200 bg-cream-50 p-0.5 text-xs font-semibold ${className}`}
      role="group"
      aria-label={t('common.language')}
      dir="ltr"
    >
      <span
        className={`absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-full bg-plum-600 transition-all duration-300 ${
          lang === 'ar' ? 'left-0.5' : 'left-1/2'
        }`}
        aria-hidden="true"
      />
      {[
        ['ar', 'ع'],
        ['en', 'EN'],
      ].map(([code, label]) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          lang={code}
          className={`relative z-10 inline-flex h-8 w-9 items-center justify-center rounded-full transition-colors ${
            lang === code ? 'text-cream-50' : 'text-plum-500 hover:text-plum-700'
          } ${code === 'ar' ? 'text-sm font-["El_Messiri"]' : ''}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
