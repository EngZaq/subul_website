import { createCn } from 'cn/config'

/**
 * Class merging that knows DESIGN.md's own scale names. Without this, `text-display` looks like a
 * colour and `text-ink` silently removes it.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [{ text: ['title', 'heading', 'display', 'day'] }],
      rounded: [{ rounded: ['input', 'card', 'pill'] }],
      ease: [{ ease: ['calm'] }],
    },
  },
})
