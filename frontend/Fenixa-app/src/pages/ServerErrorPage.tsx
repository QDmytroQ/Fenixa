import { Link } from 'react-router'

export function ServerErrorPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center dark:bg-slate-950">
      <div>
        <p className="text-sm font-semibold text-brand-600">500</p>
        <h1 className="mt-2 text-3xl font-bold">Виникла помилка сервера</h1>
        <p className="mt-3 max-w-md text-slate-600 dark:text-slate-300">Ми вже працюємо над проблемою. Спробуйте повернутися трохи пізніше.</p>
        <Link to="/" className="mt-5 inline-block text-brand-600 hover:underline">Повернутися на головну</Link>
      </div>
    </main>
  )
}
