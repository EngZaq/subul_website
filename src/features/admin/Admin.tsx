import { Plus, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { ErrorNote, Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import {
  createAdminGroup,
  getAdminWorkspace,
  setAdminMember,
  type AdminGroup,
  type AdminMember,
  type Gender,
} from '@/lib/data'

export function Admin() {
  const [members, setMembers] = useState<AdminMember[]>([])
  const [groups, setGroups] = useState<AdminGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [groupName, setGroupName] = useState('')
  const [groupGender, setGroupGender] = useState<Gender>('male')
  const [selected, setSelected] = useState<Record<string, string>>({})

  async function load() {
    setLoading(true)
    setError('')
    try {
      const workspace = await getAdminWorkspace()
      setMembers(workspace.members)
      setGroups(workspace.groups)
    } catch {
      setError('ما قدرنا نجيب بيانات الإدارة.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let alive = true
    void getAdminWorkspace().then(
      (workspace) => {
        if (alive) {
          setMembers(workspace.members)
          setGroups(workspace.groups)
          setLoading(false)
        }
      },
      () => {
        if (alive) {
          setError('ما قدرنا نجيب بيانات الإدارة.')
          setLoading(false)
        }
      },
    )
    return () => {
      alive = false
    }
  }, [])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    if (groupName.trim().length < 2) return setError('اسم المجموعة لازم يكون 2 أحرف على الأقل.')
    setError('')
    try {
      const group = await createAdminGroup(groupName.trim(), groupGender)
      setGroups((current) => [...current, group].sort((a, b) => a.name.localeCompare(b.name, 'ar')))
      setGroupName('')
    } catch {
      setError('ما قدرنا ننشئ المجموعة.')
    }
  }

  async function assign(member: AdminMember, value: string) {
    setError('')
    try {
      if (value === 'participant' || value.startsWith('mentor:')) {
        const role = value === 'participant' ? 'participant' : 'mentor'
        const groupId = value === 'participant' ? member.groupId : value.slice('mentor:'.length)
        if (!groupId) throw new Error('group required')
        await setAdminMember(member.id, groupId, role)
      } else {
        await setAdminMember(member.id, value, 'participant')
      }
      await load()
    } catch {
      setError('التعيين ما تمّ. تأكد إن جنس العضو والمجموعة متطابقين.')
    }
  }

  return (
    <Screen>
      <div className="flex flex-col gap-8 pt-4 pb-8">
        <header className="flex flex-col gap-2">
          <Title>الإدارة</Title>
          <Lede>المجموعات والأدوار حسب نظام الفريق، مجموعات الشباب والبنات منفصلة.</Lede>
        </header>

        {error && (
          <div className="flex flex-col gap-3">
            <ErrorNote>{error}</ErrorNote>
            <Button variant="outline" size="lg" onClick={() => void load()}>
              <RefreshCw aria-hidden />
              جرّب كمان مرة
            </Button>
          </div>
        )}

        {loading ? (
          <div aria-busy="true" aria-label="عم نحمّل بيانات الإدارة" className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-card bg-surface" />)}
          </div>
        ) : (
          <>
            <section aria-labelledby="create-group" className="flex flex-col gap-3">
              <h2 id="create-group" className="text-title text-ink">مجموعة جديدة</h2>
              <form onSubmit={onCreate} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="group-name">اسم المجموعة</Label>
                  <Input id="group-name" value={groupName} onChange={(e) => setGroupName(e.target.value)} maxLength={60} />
                </div>
                <fieldset className="flex flex-col gap-2">
                  <legend className="text-sm text-muted">الجنس</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(['male', 'female'] as const).map((gender) => (
                      <Button
                        key={gender}
                        type="button"
                        variant={groupGender === gender ? 'default' : 'outline'}
                        size="lg"
                        aria-pressed={groupGender === gender}
                        onClick={() => setGroupGender(gender)}
                      >
                        {gender === 'male' ? 'شباب' : 'بنات'}
                      </Button>
                    ))}
                  </div>
                </fieldset>
                <Button type="submit" size="lg">
                  <Plus aria-hidden />
                  أنشئ المجموعة
                </Button>
              </form>
            </section>

            <section aria-labelledby="groups-title" className="flex flex-col gap-3">
              <h2 id="groups-title" className="text-title text-ink">المجموعات</h2>
              {groups.length === 0 ? (
                <p className="rounded-card border border-dashed border-line p-4 text-sm text-muted">ما في مجموعات بعد.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
                  {groups.map((group) => (
                    <li key={group.id} className="flex min-h-16 items-center gap-3 py-3">
                      <Users aria-hidden className="size-5 shrink-0 text-ink" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="text-base text-text">{group.name}</p>
                        <p className="text-sm text-muted">{group.gender === 'male' ? 'شباب' : 'بنات'}</p>
                      </div>
                      {group.mentorId && <ShieldCheck aria-label="إله موجّه" className="size-5 shrink-0 text-growth" />}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="members-title" className="flex flex-col gap-3">
              <h2 id="members-title" className="text-title text-ink">الأعضاء والأدوار</h2>
              {members.length === 0 ? (
                <p className="rounded-card border border-dashed border-line p-4 text-sm text-muted">ما في أعضاء بعد.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface px-4">
                  {members.map((member) => (
                    <li key={member.id} className="flex flex-col gap-3 py-4">
                      <div className="flex flex-col">
                        <p className="text-base text-text">{member.displayName}</p>
                        <p className="text-sm text-muted">
                          {member.gender === 'male' ? 'شاب' : 'بنت'} ·
                          {' '}
                          {member.role === 'admin' ? 'مسؤول' : member.role === 'mentor' ? 'موجّه' : 'مشارك'}
                        </p>
                      </div>
                      <label className="flex flex-col gap-2 text-sm text-muted">
                        التعيين
                        <select
                          value={selected[member.id] ?? ''}
                          onChange={(e) => {
                            const value = e.target.value
                            setSelected((current) => ({ ...current, [member.id]: value }))
                            if (value) void assign(member, value)
                          }}
                          className="min-h-12 rounded-input border border-line bg-surface px-3 text-base text-text outline-none focus-visible:ring-2 focus-visible:ring-sky-strong"
                        >
                          <option value="">اختيار</option>
                          {groups
                            .filter((group) => group.gender === member.gender)
                            .map((group) => (
                              <option key={`${member.id}-participant-${group.id}`} value={group.id}>
                                مشارك — {group.name}
                              </option>
                            ))}
                          {groups
                            .filter((group) => group.gender === member.gender)
                            .map((group) => (
                              <option key={`${member.id}-mentor-${group.id}`} value={`mentor:${group.id}`}>
                                موجّه — {group.name}
                              </option>
                            ))}
                        </select>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </Screen>
  )
}
