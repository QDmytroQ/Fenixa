import { useMemo, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { useStudy } from '../features/study/StudyProvider'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import { languages } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { SplashScreen } from '../features/auth/components/SplashScreen'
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
  const [theme, setTheme] = useState<'system' | 'dark'>('system')
  const [timezone, setTimezone] = useState(defaultTimezone)
  const [dailyReminderTime, setDailyReminderTime] = useState('09:00')
  const [submitting, setSubmitting] = useState(false)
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
    setTargetLanguage(language)
    if (appLanguage !== language && appLanguage !== translationLanguage) setAppLanguage(language)
  }

  const changeTranslationLanguage = (language: string) => {
    setTranslationLanguage(language)
    if (appLanguage !== language && appLanguage !== targetLanguage) setAppLanguage(targetLanguage)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    const activeLanguagePair = `${targetLanguage}_${translationLanguage}`
    try {
      await completeOnboarding({ activeLanguagePair, appLanguage, theme, timezone, dailyReminderTime })
      void refreshProgressSummary(activeLanguagePair)
      navigate('/', { replace: true })
    } catch {
      // The HTTP interceptor has already presented the error to the user.
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthPageLayout>
      <AuthPageHeader title="Set up your learning space" description="These choices can be changed later in your profile." />
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <SelectField label="Language you want to learn" value={targetLanguage} onChange={changeTargetLanguage} options={languages.map(({ code, label }) => ({ value: code, label }))} />
        <SelectField label="Native language / translation language" value={translationLanguage} onChange={changeTranslationLanguage} options={languages.map(({ code, label }) => ({ value: code, label }))} />
        <SelectField label="App language" value={appLanguage} onChange={setAppLanguage} options={appLanguageOptions.map((code) => ({ value: code, label: languages.find((language) => language.code === code)?.label ?? code }))} />
        <SelectField label="Theme" value={theme} onChange={(value) => setTheme(value as 'system' | 'dark')} options={[{ value: 'system', label: 'System' }, { value: 'dark', label: 'Dark' }]} />
        <SelectField label="Time zone" value={timezone} onChange={setTimezone} options={timezones.map((value) => ({ value, label: value }))} />
        <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">Daily reminder time<input value={dailyReminderTime} onChange={(event) => setDailyReminderTime(event.target.value)} type="time" required className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100" /></label>
        <Button className="w-full" disabled={submitting} type="submit">{submitting ? 'Saving…' : 'Continue'}</Button>
      </form>
    </AuthPageLayout>
  )
}

interface SelectFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  options: Array<{ value: string; label: string }>
}

function SelectField({ label, value, onChange, options }: SelectFieldProps) {
  return <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100">{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
}
