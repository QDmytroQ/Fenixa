export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 24
export const PASSWORD_ALLOWED_SYMBOLS = '!@#$%'

export const OTP_LENGTH = 6

export function isValidOtpCode(value: string): boolean {
  const trimmed = value.trim()
  return trimmed.length === OTP_LENGTH && !/\s/.test(trimmed)
}

export const CARD_FRONT_MAX_LENGTH = 120
export const CARD_BACK_MAX_LENGTH = 120
export const CARD_CONTEXT_MAX_LENGTH = 200
export const CARD_TAG_MAX_LENGTH = 30
export const CARD_MAX_TAGS = 5

export const DECK_NAME_MAX_LENGTH = 200
const DECK_NAME_REGEX = /^[\p{L}\p{M}\p{N} \-_.,:;!?'"()/&+#]+$/u

export function isValidDeckName(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > DECK_NAME_MAX_LENGTH) return false
  if (trimmed.toLowerCase() === '!defaultdeck') return false
  return DECK_NAME_REGEX.test(trimmed)
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim())
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export interface PasswordPolicyResult {
  hasValidLength: boolean
  hasOnlyAllowedChars: boolean
  hasUppercase: boolean
  hasLowercase: boolean
  hasDigit: boolean
  hasSpecialChar: boolean
  isValid: boolean
}

export function validatePasswordPolicy(password: string): PasswordPolicyResult {
  const hasValidLength = password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH
  const hasOnlyAllowedChars = /^[A-Za-z0-9!@#$%]+$/.test(password)
  const hasUppercase = /[A-Z]/.test(password)
  const hasLowercase = /[a-z]/.test(password)
  const hasDigit = /[0-9]/.test(password)
  const hasSpecialChar = /[!@#$%]/.test(password)

  return {
    hasValidLength,
    hasOnlyAllowedChars,
    hasUppercase,
    hasLowercase,
    hasDigit,
    hasSpecialChar,
    isValid:
      hasValidLength &&
      hasOnlyAllowedChars &&
      hasUppercase &&
      hasLowercase &&
      hasDigit &&
      hasSpecialChar,
  }
}
