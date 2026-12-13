import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { isSupportedLanguage, type SupportedLanguage } from '../constants/languages'
import { en } from './locales/en'
import { fr } from './locales/fr'
import { uk } from './locales/uk'

export const UI_LANGUAGE_STORAGE_KEY = 'fenixa.ui-language'
const APP_SETTINGS_STORAGE_KEY = 'fenixa.app-settings'

type PluralSuffix = 'one' | 'few' | 'many' | 'other'

type NormalizePluralKey<K extends string> =
  K extends `${infer Base}_${PluralSuffix}` ? `${Base}__plural` : K

type CanonicalPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends Record<string, unknown>
    ? CanonicalPaths<T[K], `${Prefix}${K}.`>
    : `${Prefix}${NormalizePluralKey<K>}`
}[keyof T & string]

type AssertNever<T extends never> = T
type AssertTrue<T extends true> = T

type EnKeys = CanonicalPaths<typeof en>
type FrKeys = CanonicalPaths<typeof fr>
type UkKeys = CanonicalPaths<typeof uk>

export type LocaleKeyParityCheck = [
  AssertNever<Exclude<EnKeys, FrKeys>>,
  AssertNever<Exclude<FrKeys, EnKeys>>,
  AssertNever<Exclude<EnKeys, UkKeys>>,
  AssertNever<Exclude<UkKeys, EnKeys>>,
  AssertTrue<[EnKeys] extends [FrKeys] ? ([FrKeys] extends [EnKeys] ? true : false) : false>,
  AssertTrue<[EnKeys] extends [UkKeys] ? ([UkKeys] extends [EnKeys] ? true : false) : false>,
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function resolveInitialLanguage(): SupportedLanguage {
  try {
    const rawSettings = localStorage.getItem(APP_SETTINGS_STORAGE_KEY)
    if (rawSettings) {
      const parsed: unknown = JSON.parse(rawSettings)
      if (isRecord(parsed) && parsed.isOnboardingCompleted === true && isSupportedLanguage(parsed.appLanguage)) {
        return parsed.appLanguage
      }
    }
  } catch {
    // Ignore malformed JSON or restricted storage access.
  }

  try {
    const storedUiLanguage = localStorage.getItem(UI_LANGUAGE_STORAGE_KEY)
    if (isSupportedLanguage(storedUiLanguage)) {
      return storedUiLanguage
    }
  } catch {
    // Ignore restricted storage access.
  }

  if (typeof navigator !== 'undefined') {
    const browserLanguages = navigator.languages?.length ? navigator.languages : [navigator.language]
    for (const tag of browserLanguages) {
      if (typeof tag !== 'string') continue
      const normalized = tag.split('-')[0]?.toLowerCase()
      if (isSupportedLanguage(normalized)) {
        return normalized
      }
    }
  }

  return 'uk'
}

const initialLanguage = resolveInitialLanguage()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fr: { translation: fr },
    uk: { translation: uk },
  },
  lng: initialLanguage,
  fallbackLng: 'uk',
  interpolation: {
    escapeValue: false,
  },
})

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLanguage
}

try {
  localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, initialLanguage)
} catch {
  // Ignore restricted storage access.
}

i18n.on('languageChanged', (lng) => {
  if (isSupportedLanguage(lng)) {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lng
    }
    try {
      localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, lng)
    } catch {
      // Ignore restricted storage access.
    }
  }
})

export { i18n }
