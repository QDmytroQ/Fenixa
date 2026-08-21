export const languages = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'uk', label: 'Українська', flag: '🇺🇦' },
] as const

export function getLanguageLabel(code: string) {
  return languages.find((language) => language.code === code)?.label ?? code.toUpperCase()
}
