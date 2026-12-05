import type { PropsWithChildren } from 'react'

export function Modal({ children }: PropsWithChildren) {
  return <div role="dialog" aria-modal="true" className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/50 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">{children}</div></div>
}
