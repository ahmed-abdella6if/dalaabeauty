import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2, Eye, EyeOff, ArrowUp, ArrowDown, Images } from 'lucide-react'
import { toast } from 'sonner'
import { useLang } from '../../context/LanguageContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchAdminClientResults } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { PageHeader, uploadImage, removeStorageFile, useConfirm } from '../../components/admin/ui'
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback'

function CaptionInput({ value, onSave, label, dir }) {
  const [v, setV] = useState(value || '')
  useEffect(() => setV(value || ''), [value])
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-plum-400">{label}</span>
      <input
        className="input min-h-10 text-sm"
        dir={dir}
        maxLength={300}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => v !== (value || '') && onSave(v.trim() || null)}
      />
    </label>
  )
}

export default function Results() {
  const { t } = useLang()
  const confirm = useConfirm()
  const { data: rows, loading, error, reload } = useAsync(() => fetchAdminClientResults(), [])
  const [uploading, setUploading] = useState(0)
  const [busy, setBusy] = useState(null)
  const fileRef = useRef(null)

  async function onFiles(files) {
    const list = Array.from(files || [])
    if (!list.length) return
    setUploading(list.length)
    const top = Math.min(0, ...(rows || []).map((r) => r.sort_order)) - list.length
    let added = 0
    for (const [i, file] of list.entries()) {
      try {
        const { url, path } = await uploadImage(file, 'results')
        const { error: e } = await supabase.from('client_results').insert({ image_url: url, storage_path: path, sort_order: top + i })
        if (e) throw e
        added++
      } catch (e) {
        console.error(e)
        toast.error(e.message === 'TOO_BIG' ? t('admin.upload.tooBig') : t('admin.upload.failed'), { description: file.name })
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ''
    if (added) toast.success(t('admin.results.added'))
    reload()
  }

  async function patch(r, values, quiet = false) {
    setBusy(r.id)
    const { error: e } = await supabase.from('client_results').update(values).eq('id', r.id)
    setBusy(null)
    if (e) return toast.error(t('admin.saveError'))
    if (!quiet) toast.success(t('admin.results.saved'))
    reload()
  }

  async function move(index, dir) {
    const list = [...rows]
    const j = index + dir
    if (j < 0 || j >= list.length) return
    ;[list[index], list[j]] = [list[j], list[index]]
    setBusy(list[index].id)
    const results = await Promise.all(list.map((r, i) => supabase.from('client_results').update({ sort_order: i }).eq('id', r.id)))
    setBusy(null)
    if (results.some((x) => x.error)) toast.error(t('admin.saveError'))
    reload()
  }

  async function remove(r) {
    if (!(await confirm(t('admin.results.deleteConfirm'), { danger: true, confirmLabel: t('common.delete') }))) return
    setBusy(r.id)
    const { error: e } = await supabase.from('client_results').delete().eq('id', r.id)
    if (!e) await removeStorageFile(r.storage_path)
    setBusy(null)
    if (e) return toast.error(t('admin.saveError'))
    toast.success(t('admin.results.deleted'))
    reload()
  }

  const uploadButton = (
    <>
      <button type="button" className="btn-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading > 0}>
        {uploading ? <Spinner className="size-4" /> : <ImagePlus className="size-4" />} {uploading ? t('admin.results.uploading') : t('admin.results.upload')}
      </button>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
    </>
  )

  return (
    <>
      <PageHeader title={t('admin.results.title')} actions={uploadButton}>
        <p className="mt-1 max-w-xl text-sm text-plum-400">{t('admin.results.sub')}</p>
      </PageHeader>

      {error ? (
        <ErrorState onRetry={reload} />
      ) : loading && !rows ? (
        <div className="flex justify-center py-16 text-plum-400"><Spinner className="size-7" /></div>
      ) : !rows?.length && !uploading ? (
        <EmptyState icon={Images} title={t('admin.results.empty')} text={t('admin.results.emptySub')} action={uploadButton} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: uploading }).map((_, i) => (
            <li key={`u${i}`} className="skeleton flex aspect-[4/5] items-center justify-center text-plum-400">
              <Spinner />
            </li>
          ))}
          {rows.map((r, i) => (
            <li key={r.id} className={`overflow-hidden rounded-3xl bg-white ring-1 ring-rose-100 transition ${busy === r.id ? 'opacity-60' : ''}`}>
              <div className="relative aspect-[4/5] bg-rose-50">
                <img src={r.image_url} alt="" loading="lazy" className={`h-full w-full object-cover ${r.is_active ? '' : 'opacity-40 grayscale'}`} />
                {!r.is_active && (
                  <span className="absolute start-3 top-3 rounded-full bg-plum-800/85 px-3 py-1 text-xs text-cream-50">{t('admin.results.hidden')}</span>
                )}
              </div>
              <div className="space-y-2.5 p-3">
                <CaptionInput label={t('admin.results.captionAr')} dir="rtl" value={r.caption_ar} onSave={(v) => patch(r, { caption_ar: v })} />
                <CaptionInput label={t('admin.results.captionEn')} dir="ltr" value={r.caption_en} onSave={(v) => patch(r, { caption_en: v })} />
                <div className="flex items-center justify-between pt-1">
                  <div className="flex gap-1">
                    <button className="icon-btn size-9" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('admin.results.moveUp')} title={t('admin.results.moveUp')}>
                      <ArrowUp className="size-4" />
                    </button>
                    <button className="icon-btn size-9" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={t('admin.results.moveDown')} title={t('admin.results.moveDown')}>
                      <ArrowDown className="size-4" />
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="icon-btn size-9"
                      onClick={() => patch(r, { is_active: !r.is_active })}
                      aria-label={r.is_active ? t('admin.results.visible') : t('admin.results.hidden')}
                      title={r.is_active ? t('admin.results.visible') : t('admin.results.hidden')}
                    >
                      {r.is_active ? <Eye className="size-[18px]" /> : <EyeOff className="size-[18px] text-plum-300" />}
                    </button>
                    <button className="icon-btn size-9 text-red-500 hover:bg-red-50" onClick={() => remove(r)} aria-label={t('common.delete')} title={t('common.delete')}>
                      <Trash2 className="size-[18px]" />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
