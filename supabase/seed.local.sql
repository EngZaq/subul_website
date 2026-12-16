-- LOCAL DEVELOPMENT ONLY. Loaded by `supabase db reset` on your machine and in CI; never pushed
-- (do not run `db push --include-seed`). It marks the DRAFT habit catalog approved so onboarding
-- and Today can be tried locally. In production only the sharia reviewer approves habits.
-- Exception: qiyam stays unapproved so the RLS test "add a habit the reviewer has not approved" keeps its meaning.
update public.habits set approved = true where id <> 'qiyam';

-- The welcome page's principle and the letter from Subul show locally; in production only after review.
update public.public_texts set approved = true where key in ('welcome_principle', 'subul_letter');

-- The curriculum and Al-Kahf show locally; in production only after review.
update public.curriculum_weeks set approved = true;
update public.kahf_verses set approved = true;

-- The «إذا تعثّرت» messages show locally; in production only after review.
update public.stumble_messages set approved = true;
