import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// RTL only: physical left/right utilities are banned. Use ms-/me-/ps-/pe-/start-/end- instead.
const PHYSICAL =
  /(^|[\s:"'`])-?(m[lr]|p[lr]|left|right|border-[lr]|rounded-[lr]|rounded-[tb][lr]|scroll-m[lr]|scroll-p[lr]|text-left|text-right|float-left|float-right)(-|$|[\s"'`])/

// Only strings that are class lists: className="…", cn(…), cva(…).
const CLASS_CONTEXTS = ["JSXAttribute[name.name='className']", 'CallExpression[callee.name=/^(cn|cva)$/]']

const rtlMessage = 'RTL only: use logical classes (ms-, me-, ps-, pe-, start-, end-, text-start, text-end).'

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'playwright-report', 'test-results', 'supabase', 'db-tests'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Never use dangerouslySetInnerHTML (CLAUDE.md security rule 7).',
        },
        ...CLASS_CONTEXTS.flatMap((ctx) => [
          { selector: `${ctx} Literal[value=${PHYSICAL}]`, message: rtlMessage },
          { selector: `${ctx} TemplateElement[value.raw=${PHYSICAL}]`, message: rtlMessage },
        ]),
      ],
    },
  },
)
