import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Pencil, UserPlus, XIcon } from 'lucide-react'
import type { User } from '../types/user'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Shared field rules (mirrored by the server-side zod schemas for
// POST /api/users and PATCH /api/users/:id).
const nameField = z
  .string()
  .trim()
  .min(1, 'نام الزامی است.')
  .min(3, 'نام باید حداقل ۳ کاراکتر باشد.')
  .max(100, 'نام نمی‌تواند بیش از ۱۰۰ کاراکتر باشد.')

const emailField = z
  .string()
  .trim()
  .min(1, 'ایمیل الزامی است.')
  .max(255, 'ایمیل نمی‌تواند بیش از ۲۵۵ کاراکتر باشد.')
  .regex(EMAIL_PATTERN, 'لطفاً یک ایمیل معتبر وارد کنید.')

// Create: password required.
const createUserSchema = z.object({
  name: nameField,
  email: emailField,
  password: z
    .string()
    .min(1, 'رمز عبور الزامی است.')
    .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد.')
    .max(128, 'رمز عبور نمی‌تواند بیش از ۱۲۸ کاراکتر باشد.'),
})

// Edit: empty password keeps the current one.
const editUserSchema = z.object({
  name: nameField,
  email: emailField,
  password: z
    .string()
    .max(128, 'رمز عبور نمی‌تواند بیش از ۱۲۸ کاراکتر باشد.')
    .refine((v) => v.length === 0 || v.length >= 8, 'رمز عبور باید حداقل ۸ کاراکتر باشد.'),
})

type CreateFormValues = z.infer<typeof createUserSchema>
type EditFormValues = z.infer<typeof editUserSchema>

export interface UserDialogSubmitValues {
  name: string
  email: string
  // Edit mode only: undefined means "keep the current password".
  password?: string
}

interface UserDialogProps {
  mode: 'create' | 'edit'
  // Required in edit mode; provides the prefilled values.
  user?: User
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: UserDialogSubmitValues) => Promise<unknown>
  submitting?: boolean
}

const COPY = {
  create: {
    title: 'افزودن کارشناس جدید',
    description: 'اطلاعات کارشناس جدید را وارد کنید. کاربر با نقش «کارشناس» ساخته می‌شود.',
    passwordLabel: 'رمز عبور',
    passwordPlaceholder: '••••••••',
    submit: 'ایجاد کاربر',
    pending: 'در حال ایجاد…',
  },
  edit: {
    title: 'ویرایش کاربر',
    description: 'اطلاعات کاربر را ویرایش کنید. برای حفظ رمز عبور فعلی، فیلد رمز را خالی بگذارید.',
    passwordLabel: 'رمز عبور جدید',
    passwordPlaceholder: 'برای حفظ رمز فعلی خالی بگذارید',
    submit: 'ذخیره تغییرات',
    pending: 'در حال ذخیره…',
  },
} as const

export function UserDialog({
  mode,
  user,
  open,
  onOpenChange,
  onSubmit,
  submitting,
}: UserDialogProps) {
  const isEdit = mode === 'edit'
  const copy = COPY[mode]

  const {
    register,
    handleSubmit,
    reset,
    watch,
    clearErrors,
    setError,
    formState: { errors },
  } = useForm<CreateFormValues | EditFormValues>({
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
    resolver: zodResolver(isEdit ? editUserSchema : createUserSchema),
    defaultValues: isEdit
      ? { name: user?.name ?? '', email: user?.email ?? '', password: '' }
      : { name: '', email: '', password: '' },
  })

  // Fresh form (prefilled with current data in edit mode) each time it opens.
  useEffect(() => {
    if (open) {
      reset(
        isEdit
          ? { name: user?.name ?? '', email: user?.email ?? '', password: '' }
          : { name: '', email: '', password: '' }
      )
    }
  }, [open, reset, isEdit, user])

  // Clear server-side errors as the user edits the offending field.
  useEffect(() => {
    const sub = watch((_, { name }) => {
      if (name === 'email' || name === 'password' || name === 'name') {
        if (name) clearErrors(name as keyof (CreateFormValues & EditFormValues))
      }
    })
    return () => sub.unsubscribe()
  }, [watch, clearErrors])

  const submit = handleSubmit(async (values) => {
    try {
      // Values are trimmed by the zod schema; empty password = keep current (edit mode).
      await onSubmit({
        name: values.name,
        email: values.email,
        password: values.password !== '' ? values.password : undefined,
      })
      onOpenChange(false)
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'ثبت اطلاعات انجام نشد. لطفاً دوباره تلاش کنید.'
      if (message.includes('already exists') || message.includes('409')) {
        setError('email', { type: 'manual', message: 'این ایمیل قبلاً ثبت شده است.' })
      } else {
        setError('root', { type: 'manual', message })
      }
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px]" showCloseButton={false}>
        {/* Default close button sits at the top-right, overlapping the RTL title —
            place it at the top-left instead. */}
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-2 left-2 cursor-pointer"
          >
            <XIcon />
            <span className="sr-only">بستن</span>
          </Button>
        </DialogClose>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {errors.root?.message && (
            <p role="alert" className="text-[13px] leading-tight text-destructive">
              {errors.root.message}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="user-dialog-name">نام</Label>
            <Input
              id="user-dialog-name"
              type="text"
              autoComplete="off"
              placeholder="نام کاربر"
              className="h-10"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'user-dialog-name-error' : undefined}
              {...register('name')}
            />
            {errors.name && (
              <span
                id="user-dialog-name-error"
                role="alert"
                className="text-[13px] leading-tight text-destructive"
              >
                {errors.name.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="user-dialog-email">ایمیل</Label>
            <Input
              id="user-dialog-email"
              type="email"
              autoComplete="off"
              placeholder="you@example.com"
              dir="ltr"
              className="h-10"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'user-dialog-email-error' : undefined}
              {...register('email')}
            />
            {errors.email && (
              <span
                id="user-dialog-email-error"
                role="alert"
                className="text-[13px] leading-tight text-destructive"
              >
                {errors.email.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="user-dialog-password">{copy.passwordLabel}</Label>
            <Input
              id="user-dialog-password"
              type="password"
              autoComplete="new-password"
              placeholder={copy.passwordPlaceholder}
              className="h-10"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'user-dialog-password-error' : undefined}
              {...register('password')}
            />
            {errors.password && (
              <span
                id="user-dialog-password-error"
                role="alert"
                className="text-[13px] leading-tight text-destructive"
              >
                {errors.password.message}
              </span>
            )}
          </div>

          <DialogFooter className="mt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="cursor-pointer"
            >
              انصراف
            </Button>
            <Button type="submit" disabled={submitting} className="cursor-pointer">
              {submitting ? (
                <>
                  <Loader2 data-icon="inline-start" className="animate-spin" />
                  {copy.pending}
                </>
              ) : isEdit ? (
                <>
                  <Pencil data-icon="inline-start" />
                  {copy.submit}
                </>
              ) : (
                <>
                  <UserPlus data-icon="inline-start" />
                  {copy.submit}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
