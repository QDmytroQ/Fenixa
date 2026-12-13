import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { SplashScreen } from '../features/auth/components/SplashScreen'
import { useAppSettings } from '../features/profile/AppSettingsProvider'
import type { ThemeMode } from '../features/profile/types'
import { useStudy } from '../features/study/StudyProvider'
import { getLanguageLabel, isSupportedLanguage, languages, type SupportedLanguage } from '../shared/constants/languages'
import { Button } from '../shared/ui/Button'
import { Input, Select } from '../shared/ui/Input'
import { extractApiErrorMessage } from '../shared/utils/apiError'
import { AuthPageHeader, AuthPageLayout } from './AuthPageLayout'

const defaultTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const timezones =
  typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : ['UTC', 'Europe/Kyiv']

export function OnboardingPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { status } = useAuth()
  const { refreshProgressSummary } = useStudy()
  const { appSettings, completeOnboarding } = useAppSettings()

  const [targetLanguage, setTargetLanguage] = useState<SupportedLanguage>(() => {
    const rawLang = i18n.resolvedLanguage ?? i18n.language
    const initialLang: SupportedLanguage = isSupportedLanguage(rawLang) ? rawLang : 'uk'
    return languages.find((item) => item.code !== initialLang)?.code ?? 'en'
  })
  const [translationLanguage, setTranslationLanguage] = useState<SupportedLanguage>(() => {
    const rawLang = i18n.resolvedLanguage ?? i18n.language
    return isSupportedLanguage(rawLang) ? rawLang : 'uk'
  })
  const [appLanguage, setAppLanguage] = useState<SupportedLanguage>(() => {
    const rawLang = i18n.resolvedLanguage ?? i18n.language
    return isSupportedLanguage(rawLang) ? rawLang : 'uk'
  })
  const [theme, setTheme] = useState<ThemeMode>('system')
  const [timezone, setTimezone] = useState(defaultTimezone)
  const [dailyReminderTime, setDailyReminderTime] = useState('09:00')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const translationLanguageOptions = useMemo(
    () => languages.filter(({ code }) => code !== targetLanguage),
    [targetLanguage],
  )

  const appLanguageOptions = useMemo<SupportedLanguage[]>(
    () =>
      [targetLanguage, translationLanguage].filter(
        (language, index, values) => values.indexOf(language) === index,
      ),
    [targetLanguage, translationLanguage],
  )

  if (status === 'loading' || !appSettings) return <SplashScreen />
  if (status === 'unauthenticated') return <Navigate to="/login" replace />
  if (status === 'requires_verification') return <Navigate to="/confirm-email" replace />
  if (status === 'requires_2fa') return <Navigate to="/two-factor" replace />
  if (appSettings.isOnboardingCompleted) return <Navigate to="/" replace />

  const changeTargetLanguage = (language: string) => {
    if (!isSupportedLanguage(language)) return
    setErrorMessage(null)
    setTargetLanguage(language)
    let nextTranslation: SupportedLanguage = translationLanguage
    if (language === translationLanguage) {
      nextTranslation = languages.find((item) => item.code !== language)?.code ?? 'en'
      setTranslationLanguage(nextTranslation)
    }
    if (appLanguage !== language && appLanguage !== nextTranslation) {
      setAppLanguage(nextTranslation)
      void i18n.changeLanguage(nextTranslation)
    }
  }

  const changeTranslationLanguage = (language: string) => {
    if (!isSupportedLanguage(language)) return
    setErrorMessage(null)
    setTranslationLanguage(language)
    if (appLanguage !== language && appLanguage !== targetLanguage) {
      setAppLanguage(language)
      void i18n.changeLanguage(language)
    }
  }

  const changeAppLanguage = (language: string) => {
    if (!isSupportedLanguage(language)) return
    setErrorMessage(null)
    setAppLanguage(language)
    void i18n.changeLanguage(language)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    setErrorMessage(null)
    if (targetLanguage === translationLanguage) {
      setErrorMessage(t('onboarding.distinctLanguagesError'))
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
    <AuthPageLayout showLanguageSwitcher={false}>
      <AuthPageHeader
        title={t('onboarding.title')}
        description={t('onboarding.description')}
      />
      <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)} noValidate>
        <Select
          label={t('onboarding.learningLanguage')}
          value={targetLanguage}
          disabled={submitting}
          onChange={(event) => changeTargetLanguage(event.target.value)}
        >
          {languages.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </Select>

        <Select
          label={t('onboarding.translationLanguage')}
          value={translationLanguage}
          disabled={submitting}
          onChange={(event) => changeTranslationLanguage(event.target.value)}
        >
          {translationLanguageOptions.map(({ code, label }) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </Select>

        <Select
          label={t('onboarding.interfaceLanguage')}
          value={appLanguage}
          disabled={submitting}
          onChange={(event) => changeAppLanguage(event.target.value)}
        >
          {appLanguageOptions.map((code) => (
            <option key={code} value={code}>
              {getLanguageLabel(code)}
            </option>
          ))}
        </Select>

        <Select
          label={t('onboarding.theme')}
          value={theme}
          disabled={submitting}
          onChange={(event) => setTheme(event.target.value as ThemeMode)}
        >
          <option value="system">{t('theme.system')}</option>
          <option value="light">{t('theme.light')}</option>
          <option value="dark">{t('theme.dark')}</option>
        </Select>

        <Select
          label={t('onboarding.timezone')}
          value={timezone}
          disabled={submitting}
          onChange={(event) => setTimezone(event.target.value)}
        >
          {timezones.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>

        <Input
          label={t('onboarding.dailyReminderTime')}
          value={dailyReminderTime}
          disabled={submitting}
          onChange={(event) => setDailyReminderTime(event.target.value)}
          type="time"
          required
        />

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <Button className="w-full" disabled={submitting} type="submit">
          {submitting ? t('common.saving') : t('common.continue')}
        </Button>
      </form>
    </AuthPageLayout>
  )
}
