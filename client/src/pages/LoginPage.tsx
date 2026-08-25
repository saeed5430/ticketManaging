import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../context/AuthContext'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type LoginFormValues = {
  email: string
  password: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
    defaultValues: { email: '', password: '' },
  })

  const getServerMessage = (raw: unknown): string => {
    const msg =
      raw instanceof Error
        ? raw.message
        : typeof raw === 'string'
          ? raw
          : ((raw as any)?.message || '')

    const normalized = msg.toLowerCase()

    if (
      normalized.includes('invalid') ||
      normalized.includes('incorrect') ||
      normalized.includes('unauthorized') ||
      normalized.includes('not found') ||
      normalized.includes('401') ||
      normalized.includes('credentials')
    ) {
      return 'ایمیل یا رمز عبور اشتباه است. لطفاً دوباره بررسی کنید.'
    }

    if (normalized.includes('too many') || normalized.includes('rate limit')) {
      return 'تعداد تلاش‌ها بیش از حد مجاز است. لطفاً کمی صبر کنید و دوباره تلاش کنید.'
    }

    if (
      normalized.includes('network') ||
      normalized.includes('fetch') ||
      normalized.includes('failed to fetch')
    ) {
      return 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.'
    }

    return msg || 'ورود انجام نشد. لطفاً اطلاعات را بررسی و دوباره تلاش کنید.'
  }

  useEffect(() => {
    const sub = watch((_, { name }) => {
      if (name === 'email' || name === 'password') {
        if (serverError) setServerError(null)
        if (name) clearErrors(name as keyof LoginFormValues)
      }
    })
    return () => sub.unsubscribe()
  }, [watch, serverError, clearErrors])

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null)
    try {
      await signIn(values.email.trim(), values.password)
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      setServerError(getServerMessage(err))
    }
  }

  const hasFieldErrors = Boolean(errors.email || errors.password)
  const showSummary = Boolean(serverError || hasFieldErrors)

  const summaryMessages: string[] = []
  if (errors.email?.message) summaryMessages.push(errors.email.message)
  if (errors.password?.message) summaryMessages.push(errors.password.message)

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <Card className="w-full max-w-[400px]">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">ورود مدیر</CardTitle>
          <CardDescription>
            برای مدیریت تیکت‌ها وارد حساب کاربری خود شوید.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={handleSubmit(onSubmit, () => setServerError(null))}
            noValidate
            className="flex flex-col gap-4"
          >
            {showSummary && (
              <Alert
                variant="destructive"
                className="animate-shake text-right"
                aria-live="polite"
              >
                <AlertTitle>
                  {serverError ? 'ورود ناموفق بود' : 'لطفاً موارد زیر را اصلاح کنید'}
                </AlertTitle>
                <AlertDescription>
                  <ul className="m-0 list-disc space-y-0.5 ps-[1.15rem]">
                    {serverError && <li>{serverError}</li>}
                    {!serverError &&
                      summaryMessages.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    {!serverError && hasFieldErrors && summaryMessages.length === 0 && (
                      <li>لطفاً تمام فیلدهای الزامی را به‌درستی پر کنید.</li>
                    )}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-2">
              <Label htmlFor="email">ایمیل</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="you@example.com"
                dir="ltr"
                className="h-10"
                aria-invalid={Boolean(errors.email) || Boolean(serverError)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email', {
                  required: 'ایمیل الزامی است.',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'لطفاً یک ایمیل معتبر وارد کنید.',
                  },
                  validate: (v) => v.trim().length > 0 || 'ایمیل الزامی است.',
                })}
              />
              {errors.email && (
                <span
                  id="email-error"
                  role="alert"
                  className="text-[13px] leading-tight text-destructive"
                >
                  {errors.email.message}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="password">رمز عبور</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="h-10"
                aria-invalid={Boolean(errors.password) || Boolean(serverError)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                {...register('password', {
                  required: 'رمز عبور الزامی است.',
                  minLength: {
                    value: 4,
                    message: 'رمز عبور باید حداقل ۴ کاراکتر باشد.',
                  },
                })}
              />
              {errors.password && (
                <span
                  id="password-error"
                  role="alert"
                  className="text-[13px] leading-tight text-destructive"
                >
                  {errors.password.message}
                </span>
              )}
            </div>

            <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
              {isSubmitting ? 'در حال ورود…' : 'ورود'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        برای ورود از admin@admin.com / admin استفاده کنید
      </p>
    </main>
  )
}
