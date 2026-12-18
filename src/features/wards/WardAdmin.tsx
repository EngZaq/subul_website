import { useEffect, useState, type FormEvent } from 'react'
import { SeedLoader } from '@/components/motion'
import { ErrorNote } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import {
  createWard,
  getAdminWards,
  getWardStats,
  setWardPublished,
  type Ward,
  type WardStats,
} from '@/lib/data'
import { localDay } from '@/lib/time'

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function WardAdmin() {
  const [wards, setWards] = useState<Ward[]>([])
  const [stats, setStats] = useState<Record<string, WardStats>>({})
  const [statsOpen, setStatsOpen] = useState<string | null>(null)
  const [statsLoading, setStatsLoading] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [wardDate, setWardDate] = useState(() => localDay('Asia/Amman'))
  const [videoUrl, setVideoUrl] = useState('')

  async function loadWards() {
    setLoading(true)
    setError('')
    try {
      setWards(await getAdminWards())
    } catch {
      setError('ما قدرنا نجيب الأوراد.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let alive = true
    void getAdminWards().then(
      (rows) => {
        if (alive) setWards(rows)
      },
      () => {
        if (alive) setError('ما قدرنا نجيب الأوراد.')
      },
    ).finally(() => {
      if (alive) setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanSlug = slug.trim()
    const cleanTitle = title.trim()
    const cleanDescription = description.trim()
    let parsedVideo: URL
    try {
      parsedVideo = new URL(videoUrl.trim())
    } catch {
      setError('رابط الفيديو مش صحيح.')
      return
    }
    if (!SLUG.test(cleanSlug)) return setError('الرابط المختصر لازم يكون أحرف إنجليزية صغيرة وأرقام وشرطات فقط.')
    if (cleanTitle.length < 2 || cleanTitle.length > 120) return setError('العنوان لازم يكون بين حرفين و120 حرفًا.')
    if (!cleanDescription || cleanDescription.length > 2000) return setError('الوصف مطلوب وبحد أقصى 2000 حرف.')
    if (parsedVideo.protocol !== 'https:') return setError('رابط الفيديو لازم يبدأ بـ https.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(wardDate)) return setError('اختار تاريخًا صحيحًا.')

    setSaving(true)
    setError('')
    try {
      const ward = await createWard({
        slug: cleanSlug,
        title: cleanTitle,
        description: cleanDescription,
        ward_date: wardDate,
        video_url: parsedVideo.toString(),
      })
      setWards((current) => [...current, ward].sort((a, b) => b.ward_date.localeCompare(a.ward_date)))
      setSlug('')
      setTitle('')
      setDescription('')
      setVideoUrl('')
    } catch {
      setError('ما قدرنا ننشئ الورد. تأكد إن الرابط المختصر والتاريخ مش مستخدمين.')
    } finally {
      setSaving(false)
    }
  }

  async function togglePublished(ward: Ward) {
    setError('')
    try {
      const updated = await setWardPublished(ward.slug, !ward.published)
      setWards((current) => current.map((item) => item.slug === ward.slug ? updated : item))
    } catch {
      setError('ما قدرنا نغيّر حالة النشر. تأكد ما في ورد منشور ثاني بنفس التاريخ.')
    }
  }

  async function toggleStats(ward: Ward) {
    if (statsOpen === ward.slug) {
      setStatsOpen(null)
      return
    }
    setStatsOpen(ward.slug)
    if (stats[ward.slug]) return
    setStatsLoading(ward.slug)
    setError('')
    try {
      const wardStats = await getWardStats(ward.slug)
      if (!wardStats) throw new Error('Ward stats were not returned')
      setStats((current) => ({ ...current, [ward.slug]: wardStats }))
    } catch {
      setError('ما قدرنا نجيب إحصاءات الورد.')
    } finally {
      setStatsLoading(null)
    }
  }

  return (
    <section aria-labelledby="wards-admin-title" className="flex flex-col gap-4 border-t border-line pt-6">
      <header className="flex flex-col gap-2">
        <h2 id="wards-admin-title" className="text-title text-ink">الأوراد المشتركة</h2>
        <p className="text-sm text-muted">تظل الأوراد مسودات لحد ما تنشرها. لا تنشر نصًا دينيًا قبل اعتماده من المراجع.</p>
      </header>

      {error && (
        <div className="flex flex-col gap-2">
          <ErrorNote>{error}</ErrorNote>
          <Button type="button" size="sm" variant="outline" onClick={() => void loadWards()}>حدّث القائمة</Button>
        </div>
      )}

      <form onSubmit={onCreate} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="ward-slug">الرابط المختصر</Label>
          <Input id="ward-slug" value={slug} onChange={(event) => setSlug(event.target.value)} maxLength={80} dir="ltr" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ward-title">العنوان</Label>
          <Input id="ward-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required />
          {/\p{N}/u.test(title) && (
            <p className="text-sm text-muted">الأحسن العنوان بدون أرقام، مثل &quot;مئة استغفار&quot;</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ward-description">الوصف</Label>
          <Textarea id="ward-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ward-date">تاريخ الورد (بتوقيت الأردن)</Label>
          <Input id="ward-date" type="date" value={wardDate} onChange={(event) => setWardDate(event.target.value)} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="ward-video">رابط الفيديو (HTTPS)</Label>
          <Input id="ward-video" type="url" inputMode="url" dir="ltr" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} required />
        </div>
        <Button type="submit" size="lg" variant="outline" disabled={saving}>
          {saving ? 'عم نحفظ...' : 'أنشئ مسودة الورد'}
        </Button>
      </form>

      {loading ? (
        <SeedLoader label="عم نحمّل الأوراد" className="self-center py-4" />
      ) : wards.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-4 text-sm text-muted">ما في أوراد بعد.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
          {wards.map((ward) => {
            const wardStats = stats[ward.slug]
            return <li key={ward.slug} className="flex flex-col gap-3 py-4">
              <div className="flex flex-col gap-1">
                <p className="text-base text-ink">{ward.title}</p>
                <p className="text-sm text-muted">
                  <span dir="ltr">{ward.slug}</span> · <span className="num">{ward.ward_date}</span> · {ward.published ? 'منشور' : 'مسودة'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void togglePublished(ward)}>
                  {ward.published ? 'أوقف النشر' : 'انشر'}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => void toggleStats(ward)}>
                  {statsOpen === ward.slug ? 'إخفاء الإحصاءات' : 'الإحصاءات'}
                </Button>
              </div>
              {statsOpen === ward.slug && (
                statsLoading === ward.slug ? (
                  <p role="status" className="text-sm text-muted">عم نحمّل الإحصاءات...</p>
                ) : wardStats ? (
                  <div className="flex flex-col gap-2 rounded-card bg-growth-soft p-3">
                    <p className="text-sm text-growth">الإجمالي: <span className="num">{wardStats.total}</span></p>
                    {wardStats.universities.map(({ university, count }) => (
                      <p key={university} className="flex justify-between gap-3 text-sm text-muted">
                        <span>{university}</span><span className="num">{count}</span>
                      </p>
                    ))}
                  </div>
                ) : null
              )}
            </li>
          })}
        </ul>
      )}
    </section>
  )
}
