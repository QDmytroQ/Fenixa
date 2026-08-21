import { RouterProvider } from 'react-router'
import { router } from './router'

export function AppBootstrap() {
  return <RouterProvider router={router} />
}
