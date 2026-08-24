import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useAuth } from '../context/AuthContext'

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

  // Map raw server errors to user-friendly Persian messages
  const getServerMessage = (raw: unknown): string => {
    const msg =
      raw instanceof Error
        ? raw.message
        : typeof raw === 'string'
          ? raw
          : (raw as any)?.message || ''

    const normalized = msg.toLowerCase()

    // Handle invalid credentials (generic to avoid leaking which field is wrong)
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

    if (normalized.includes('network') || normalized.includes('fetch') || normalized.includes('failed to fetch')) {
      return 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.'
    }

    return msg || 'ورود انجام نشد. لطفاً اطلاعات را بررسی و دوباره تلاش کنید.'
  }

  // Clear server/field errors on edit so the UI is not annoying
  useEffect(() => {
    const sub = watch((_, { name }) => {
      if (name === 'email' || name === 'password') {
        if (serverError) setServerError(null)
        // Remove the field error while typing; it will be re-validated on next submit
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
    <div className="login-page">
      <h2>ورود مدیر</h2>

      <form onSubmit={handleSubmit(onSubmit, () => setServerError(null))} noValidate>
        {/* Error summary box above all inputs */}
        {showSummary && (
          <div className="login-error-summary" role="alert" aria-live="polite">
            <p className="login-error-summary-title">
              {serverError ? 'ورود ناموفق بود' : 'لطفاً موارد زیر را اصلاح کنید'}
            </p>
            <ul className="login-error-summary-list">
              {serverError && <li>{serverError}</li>}
              {!serverError &&
                summaryMessages.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              {/* Fallback when field is invalid but no message */}
              {!serverError && hasFieldErrors && summaryMessages.length === 0 && (
                <li>لطفاً تمام فیلدهای الزامی را به‌درستی پر کنید.</li>
              )}
            </ul>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="email">ایمیل</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email) || Boolean(serverError)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className={errors.email ? 'input-error' : serverError ? 'input-error' : undefined}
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
            <span id="email-error" className="field-error" role="alert">
              {errors.email.message}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="password">رمز عبور</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={Boolean(errors.password) || Boolean(serverError)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className={errors.password ? 'input-error' : serverError ? 'input-error' : undefined}
            {...register('password', {
              required: 'رمز عبور الزامی است.',
              minLength: {
                value: 4,
                message: 'رمز عبور باید حداقل ۴ کاراکتر باشد.',
              },
            })}
          />
          {errors.password && (
            <span id="password-error" className="field-error" role="alert">
              {errors.password.message}
            </span>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn btn-primary btn-block">
          {isSubmitting ? 'در حال ورود…' : 'ورود'}
        </button>
      </form>

      <p className="hint">برای ورود از admin@admin.com / admin استفاده کنید</p>
    </div>
  )
}
