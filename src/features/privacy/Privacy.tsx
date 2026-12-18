import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Lede, Screen, Title } from '@/components/screen'
import { Button } from '@/components/ui/button'
import { DeleteAccount } from './delete-account'

/**
 * What we collect and why, in plain words (docs/PRODUCT.md, "Privacy"). Readable signed in or out,
 * so the wording is gender-neutral (it can show before the profile exists).
 */
function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 border-b border-line py-4 last:border-b-0">
      <h3 className="text-sm text-muted">{title}</h3>
      <p className="text-base text-pretty text-text">{children}</p>
    </li>
  )
}

export function Privacy({ onBack, signedIn = false }: { onBack: () => void; signedIn?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (window.location.hash === '#delete') document.getElementById('delete')?.scrollIntoView()
    else heading.current?.focus()
  }, [])

  return (
    <Screen
      top={
        <div className="flex h-12 items-center">
          <Button variant="ghost" size="sm" onClick={onBack} className="-ms-3 text-sky-strong">
            <ArrowRight aria-hidden />
            رجوع
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-8 pt-4 pb-8">
        <div className="flex flex-col gap-2">
          <Title>
            <span ref={heading} tabIndex={-1} className="outline-none">
              الخصوصية
            </span>
          </Title>
          <Lede>بنطلب أقل اشي بنحتاجه. هون شو بنطلب، وليش، ومين بيشوفه.</Lede>
        </div>

        <section aria-labelledby="collect" className="flex flex-col gap-2">
          <h2 id="collect" className="text-title text-ink">شو بنطلب، وليش</h2>
          <ul className="rounded-card border border-line bg-surface px-4">
            <Item title="الاسم">الاسم اللي بنناديك فيه جوّا التطبيق. مش لازم يكون الاسم الكامل.</Item>
            <Item title="شب أو بنت">لأن مجموعات الشباب والبنات منفصلة بالكامل.</Item>
            <Item title="رقم الهاتف (واتساب)">
              حدا من فريق سُبُل بيقدر يشوف رقمك وملخص قصير عن رحلتك: كم يوم سجّلت، ومستوى عاداتك. ممكن يبعتلك
              رسالة على واتساب إذا غبت فترة.
            </Item>
            <Item title="الإيميل">للدخول على حسابك بس.</Item>
          </ul>
        </section>

        <section aria-labelledby="private" className="flex flex-col gap-2">
          <h2 id="private" className="text-title text-ink">شو ما حدا بيشوفه</h2>
          <p className="text-base text-pretty text-text">
            تفاصيل صلواتك، ويومياتك، ورسالتك لنفسك، والعادة اللي بدك تتركها: هاي إلك وحدك، وما بتظهر بأي ملخص.
          </p>
          <p className="text-base text-pretty text-muted">
            بصراحة: اليوميات محفوظة على خوادمنا ومقفلة لصاحبها، بس المسؤولين اللي معهم صلاحية على قاعدة البيانات بيقدروا
            تقنيًا يوصلوا إلها.
          </p>
        </section>

        <section aria-labelledby="where" className="flex flex-col gap-2">
          <h2 id="where" className="text-title text-ink">وين بتنحفظ</h2>
          <p className="text-base text-pretty text-text">
            البيانات محفوظة عند <bdi>Supabase</bdi>، والإيميلات بتطلع عن طريق <bdi>Brevo</bdi>. ما في إعلانات، وما
            بنبيع أي بيانات لحدا.
          </p>
        </section>

        <section aria-labelledby="shared-ward" className="flex flex-col gap-2">
          <h2 id="shared-ward" className="text-title text-ink">الورد المشترك</h2>
          <p className="text-base text-pretty text-text">
            لما تكبس &quot;أتممت الورد&quot; بنحفظ إنك أتممته، وجامعتك إذا اخترتها (اختياري). ما حدا بيشوف اسمك.
            بيطلع بس العدد الكلي، وعدد كل جامعة فيها 10 أو أكثر. حذف الحساب بيمسح هاد كله.
          </p>
        </section>

        <section aria-labelledby="delete" className="flex flex-col gap-2">
          <h2 id="delete" className="text-title text-ink">حذف الحساب</h2>
          <p className="text-base text-pretty text-text">حذف الحساب بيمسح كل بياناته من عنا مرة وحدة، وما بيضل منها اشي.</p>
          {signedIn && <DeleteAccount />}
        </section>
      </div>
    </Screen>
  )
}
