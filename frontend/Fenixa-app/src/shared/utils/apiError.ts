import { isAxiosError } from 'axios'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function extractValidationErrors(errors: unknown): string | null {
  if (!isRecord(errors)) return null

  const messages: string[] = []
  const seen = new Set<string>()

  for (const fieldErrors of Object.values(errors)) {
    if (!Array.isArray(fieldErrors)) continue
    for (const item of fieldErrors) {
      if (typeof item !== 'string') continue
      const trimmed = item.trim()
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed)
        messages.push(trimmed)
      }
    }
  }

  return messages.length > 0 ? messages.join(' ') : null
}

export function getApiErrorCode(error: unknown): string | null {
  if (!isAxiosError(error)) return null
  const data: unknown = error.response?.data
  if (!isRecord(data)) return null
  return typeof data.code === 'string' && data.code.trim().length > 0 ? data.code.trim() : null
}

export function extractApiErrorMessage(error: unknown, fallback?: string): string {
  const defaultFallback = fallback ?? 'Не вдалося виконати запит. Спробуйте ще раз.'
  if (!isAxiosError(error)) return defaultFallback

  const data: unknown = error.response?.data

  if (typeof data === 'string' && data.trim().length > 0) {
    return data.trim()
  }

  if (isRecord(data)) {
    if (typeof data.message === 'string' && data.message.trim().length > 0) {
      return data.message.trim()
    }

    const validationMessage = extractValidationErrors(data.errors)
    if (validationMessage) {
      return validationMessage
    }

    if (typeof data.detail === 'string' && data.detail.trim().length > 0) {
      return data.detail.trim()
    }

    if (typeof data.title === 'string' && data.title.trim().length > 0) {
      return data.title.trim()
    }
  }

  switch (error.response?.status) {
    case 400:
      return 'Некоректний запит. Перевірте введені дані.'
    case 401:
      return 'Не вдалося авторизуватися. Перевірте введені дані.'
    case 403:
      return 'У вас немає доступу до цієї дії.'
    case 404:
      return 'Запитуваний ресурс не знайдено.'
    case 409:
      return 'Не вдалося виконати дію через конфлікт даних.'
    case 422:
      return 'Перевірте правильність введених даних.'
    case 429:
      return 'Забагато запитів. Спробуйте трохи пізніше.'
    default:
      return error.response
        ? defaultFallback
        : (fallback ?? 'Не вдалося з’єднатися із сервером. Перевірте інтернет-з’єднання.')
  }
}
