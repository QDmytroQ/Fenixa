export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 24
export const PASSWORD_ALLOWED_SYMBOLS = '!@#$%'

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
