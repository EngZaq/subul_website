/**
 * The six "where are you today" questions (PRODUCT.md, flow step 2). APPROVED by Zaid, 12 Dec 2026:
 * keep the wording exactly as it is. One per catalog habit. The answers are that habit's own level labels
 * from the database, plus NOT_YET. A question whose habit is not approved is simply skipped.
 */

/** Shown once, above the first question. */
export const QUESTIONS_INTRO = 'قبل ما نبلش: 6 أسئلة سريعة عشان نبني رحلتك من مكانك. ما في جواب غلط.'

export const ONBOARDING_QUESTIONS: { habitId: string; question: string }[] = [
  { habitId: 'quran', question: 'القرآن هالأيام، شو أقرب وصف لعلاقتك فيه؟' },
  { habitId: 'adhkar', question: 'أذكار الصباح والمساء، قديش حاضرة بيومك؟' },
  { habitId: 'sunan', question: 'السنن الرواتب مع الصلوات، وين وصلت فيها؟' },
  { habitId: 'qiyam', question: 'قيام الليل، ولو ركعتين، شو وضعه معك؟' },
  { habitId: 'fasting', question: 'صيام التطوع، زي الاثنين والخميس؟' },
  { habitId: 'dua', question: 'الدعاء، قديش إله وقت بيومك؟' },
]

/** First person ("I haven't started yet"), so it reads the same for brothers and sisters. */
export const NOT_YET = 'لسا ما بلّشت'
