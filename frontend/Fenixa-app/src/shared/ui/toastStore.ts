export type ToastKind = 'error' | 'success'

export interface Toast {
  id: number
  kind: ToastKind
  message: string
}

let nextToastId = 0
let toasts: Toast[] = []
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function subscribeToToasts(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getToasts() {
  return toasts
}

export function dismissToast(id: number) {
  toasts = toasts.filter((toast) => toast.id !== id)
  emit()
}

export function showToast(message: string, kind: ToastKind = 'error') {
  const id = ++nextToastId
  toasts = [...toasts, { id, kind, message }]
  emit()
  window.setTimeout(() => dismissToast(id), 5_000)
}
