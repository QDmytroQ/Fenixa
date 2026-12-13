import { isAxiosError } from 'axios'
import { i18n } from '../i18n'

const STRUCTURED_ERROR_CODE_KEYS = {
  InvalidCredentials: 'apiErrors.codes.InvalidCredentials',
  InvalidOtpCode: 'apiErrors.codes.InvalidOtpCode',
  InvalidCurrentPassword: 'apiErrors.codes.InvalidCurrentPassword',
  EmailAlreadyInUse: 'apiErrors.codes.EmailAlreadyInUse',
} as const

type StructuredErrorCode = keyof typeof STRUCTURED_ERROR_CODE_KEYS

function isStructuredErrorCode(code: string): code is StructuredErrorCode {
  return Object.prototype.hasOwnProperty.call(STRUCTURED_ERROR_CODE_KEYS, code)
}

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
  const defaultFallback = fallback ?? i18n.t('apiErrors.default')
  if (!isAxiosError(error)) return defaultFallback

  const data: unknown = error.response?.data

  if (typeof data === 'string' && data.trim().length > 0) {
    return data.trim()
  }

  if (isRecord(data)) {
    if (typeof data.code === 'string') {
      const trimmedCode = data.code.trim()
      if (isStructuredErrorCode(trimmedCode)) {
        return i18n.t(STRUCTURED_ERROR_CODE_KEYS[trimmedCode])
      }
    }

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
      return i18n.t('apiErrors.status.400')
    case 401:
      return i18n.t('apiErrors.status.401')
    case 403:
      return i18n.t('apiErrors.status.403')
    case 404:
      return i18n.t('apiErrors.status.404')
    case 409:
      return i18n.t('apiErrors.status.409')
    case 422:
      return i18n.t('apiErrors.status.422')
    case 429:
      return i18n.t('apiErrors.status.429')
    default:
      return error.response
        ? defaultFallback
        : (fallback ?? i18n.t('apiErrors.network'))
  }
}
