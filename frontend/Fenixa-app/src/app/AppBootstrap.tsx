import { RouterProvider } from 'react-router'
import { useAuth } from '../features/auth/AuthProvider'
import { SplashScreen } from '../features/auth/components/SplashScreen'
import { router } from './router'

export function AppBootstrap() {
  const { status } = useAuth()
  if (status === 'checking') return <SplashScreen />
  return <RouterProvider router={router} />
}
