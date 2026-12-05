import { useState } from 'react'
import { useAuth } from '../features/auth/AuthProvider'
import { ChangePasswordModal } from '../features/auth/components/ChangePasswordModal'
import { useAppSettings } from '../features/profile/AppSettingsProvider'

export function AccountPage() {
  const { signOut } = useAuth()
  const { appSettings } = useAppSettings()
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)

  return <div className="mx-auto max-w-3xl space-y-6">
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#192333]"><div className="flex items-center gap-4"><div className="grid size-14 place-items-center rounded-2xl bg-brand-100 text-xl dark:bg-slate-800">◉</div><div><h2 className="font-bold">Мій акаунт</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Персональні дані та безпека будуть доступні тут.</p></div></div><button type="button" onClick={() => setIsChangePasswordOpen(true)} className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Змінити пароль</button></section>
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#192333]"><h2 className="font-bold">Налаштування застосунку</h2><dl className="mt-4 divide-y divide-slate-100 text-sm dark:divide-slate-800"><Setting label="Тема" value={appSettings?.theme === 'dark' ? 'Темна' : 'Системна'} /><Setting label="Часовий пояс" value={appSettings?.timezone ?? '—'} /><Setting label="Час нагадування" value={appSettings?.dailyReminderTime ?? '—'} /></dl></section>
    <button onClick={() => void signOut()} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" type="button">Вийти з акаунта</button>
    {isChangePasswordOpen && <ChangePasswordModal onClose={() => setIsChangePasswordOpen(false)} />}
  </div>
}

function Setting({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 py-3"><dt className="text-slate-500 dark:text-slate-400">{label}</dt><dd className="font-semibold">{value}</dd></div>
}
