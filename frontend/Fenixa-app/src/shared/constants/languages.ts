export const languages = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'uk', label: 'Українська', flag: '🇺🇦' },
] as const

export type SupportedLanguage = (typeof languages)[number]['code']

export function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === 'en' || value === 'fr' || value === 'uk'
}

export function getLanguageLabel(code: string) {
  return languages.find((language) => language.code === code)?.label ?? code.toUpperCase()
}
