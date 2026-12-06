import { useMemo, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { SplashScreen } from '../features/auth/components/SplashScreen'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import type { ThemeMode } from '../features/profile/types'
import { useStudy } from '../features/study/StudyProvider'
import { languages } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { extractApiErrorMessage } from '../shared/utils/apiError'
import { AuthPageHeader, AuthPageLayout } from './AuthPageLayout'

const defaultTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const timezones = typeof Intl.supportedValuesOf === 'function'
  ? Intl.supportedValuesOf('timeZone')
  : ['UTC', 'Europe/Kyiv']

export function OnboardingPage() {
  const navigate = useNavigate()
  const { status } = useAuth()
  const { refreshProgressSummary } = useStudy()
  const { appSettings, completeOnboarding } = useAppSettings()
  const [targetLanguage, setTargetLanguage] = useState('en')
  const [translationLanguage, setTranslationLanguage] = useState('uk')
  const [appLanguage, setAppLanguage] = useState('en')
  const [theme, setTheme] = useState<ThemeMode>('system')
  const [timezone, setTimezone] = useState(defaultTimezone)
  const [dailyReminderTime, setDailyReminderTime] = useState('09:00')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const translationLanguageOptions = useMemo(
    () => languages.filter(({ code }) => code !== targetLanguage),
    [targetLanguage],
  )

  const appLanguageOptions = useMemo(
    () => [targetLanguage, translationLanguage].filter((language, index, values) => values.indexOf(language) === index),
    [targetLanguage, translationLanguage],
  )

  if (status === 'loading' || !appSettings) return <SplashScreen />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (status === 'requires_verification') return <Navigate to="/confirm-email" replace />
  if (status === 'requires_2fa') return <Navigate to="/two-factor" replace />
  if (appSettings.isOnboardingCompleted) return <Navigate to="/" replace />

  const changeTargetLanguage = (language: string) => {
    setErrorMessage(null)
    setTargetLanguage(language)
    let nextTranslation = translationLanguage
    if (language === translationLanguage) {
      nextTranslation = languages.find((item) => item.code !== language)?.code ?? ''
      setTranslationLanguage(nextTranslation)
    }
    if (appLanguage !== language && appLanguage !== nextTranslation) {
      setAppLanguage(language)
    }
  }

  const changeTranslationLanguage = (language: string) => {
    setErrorMessage(null)
    setTranslationLanguage(language)
    if (appLanguage !== language && appLanguage !== targetLanguage) {
      setAppLanguage(targetLanguage)
    }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    setErrorMessage(null)
    if (targetLanguage === translationLanguage) {
      setErrorMessage('Learning language and translation language must be different.')
      return
    }

    setSubmitting(true)
    const activeLanguagePair = `${targetLanguage}_${translationLanguage}`
    try {
      await completeOnboarding({ activeLanguagePair, appLanguage, theme, timezone, dailyReminderTime })
      void refreshProgressSummary(activeLanguagePair)
      navigate('/', { replace: true })
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageLayout>
      <AuthPageHeader title="Set up your learning space" description="These choices can be changed later in your profile." />
      <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)} noValidate>
        <SelectField
          label="Language you want to learn"
          value={targetLanguage}
          disabled={submitting}
          onChange={changeTargetLanguage}
          options={languages.map(({ code, label }) => ({ value: code, label }))}
        />
        <SelectField
          label="Native language / translation language"
          value={translationLanguage}
          disabled={submitting}
          onChange={changeTranslationLanguage}
          options={translationLanguageOptions.map(({ code, label }) => ({ value: code, label }))}
        />
        <SelectField
          label="App language"
          value={appLanguage}
          disabled={submitting}
          onChange={setAppLanguage}
          options={appLanguageOptions.map((code) => ({
            value: code,
            label: languages.find((language) => language.code === code)?.label ?? code,
          }))}
        />
        <SelectField
          label="Theme"
          value={theme}
          disabled={submitting}
          onChange={(value) => setTheme(value as ThemeMode)}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
        <SelectField
          label="Time zone"
          value={timezone}
          disabled={submitting}
          onChange={setTimezone}
          options={timezones.map((value) => ({ value, label: value }))}
        />
        <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
          Daily reminder time
          <input
            value={dailyReminderTime}
            disabled={submitting}
            onChange={(event) => setDailyReminderTime(event.target.value)}
            type="time"
            required
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100"
          />
        </label>
        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}
        <Button className="w-full" disabled={submitting} type="submit">
          {submitting ? 'Saving…' : 'Continue'}
        </Button>
      </form>
    </AuthPageLayout>
  )
}

interface SelectFieldProps {
  label: string
  value: string
  disabled?: boolean
  onChange: (value: string) => void
  options: Array<{ value: string; label: string }>
}

function SelectField({ label, value, disabled = false, onChange, options }: SelectFieldProps) {
  return (
    <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
