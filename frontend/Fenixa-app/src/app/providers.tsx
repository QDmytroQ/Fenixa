import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { AuthProvider } from '../features/auth/AuthProvider'
import { AppSettingsProvider } from '../features/profile/AppSettingsProvider'
import { StudyProvider } from '../features/study/StudyProvider'
import { ToastViewport } from '../shared/ui/toast'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

export function AppProviders({ children }: PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>
    <AppSettingsProvider>
      <AuthProvider>
        <StudyProvider>
          {children}
          <ToastViewport />
        </StudyProvider>
      </AuthProvider>
    </AppSettingsProvider>
  </QueryClientProvider>
}
