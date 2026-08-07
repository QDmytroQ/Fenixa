import { Link } from 'react-router'

export function NotFoundPage() {
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center dark:bg-slate-950"><div><p className="text-sm font-semibold text-brand-600">404</p><h1 className="mt-2 text-3xl font-bold">Page not found</h1><Link to="/" className="mt-5 inline-block text-brand-600 hover:underline">Go to dashboard</Link></div></main>
}
