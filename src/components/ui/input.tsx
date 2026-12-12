import * as React from 'react'
import { cn } from '@/lib/utils'

const field =
  'w-full rounded-input border border-line bg-surface px-4 text-base text-text placeholder:text-muted transition-colors duration-150 outline-none focus-visible:border-sky-strong focus-visible:ring-2 focus-visible:ring-sky-strong aria-invalid:border-danger disabled:opacity-60'

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(field, 'h-12', className)} {...props} />
}

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn(field, 'min-h-32 resize-none py-3 leading-[1.7]', className)} {...props} />
}

function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return <label className={cn('text-sm text-text', className)} {...props} />
}

export { Input, Label, Textarea }
